from fastapi import FastAPI, APIRouter, Header, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import sqlite3
import json
import os
import httpx
import logging
import uuid
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Union
from datetime import datetime, timezone, timedelta
import requests

from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
from apscheduler.schedulers.background import BackgroundScheduler

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

DB_PATH = Path(os.environ.get('SQLITE_DB_PATH', str(ROOT_DIR / 'pingu.db')))
ADMIN_PASSCODE = os.environ.get('ADMIN_PASSCODE', '123456')
WHATSAPP_NUMBER = os.environ.get('WHATSAPP_NUMBER', '9674077720')

TURSO_URL = os.environ.get(
    "TURSO_URL",
    "https://companydata-meecode.aws-ap-south-1.turso.io",
).rstrip("/")
TURSO_TOKEN = os.environ.get(
    "TURSO_TOKEN",
    "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3OTE0MTIwMDUsImlkIjoiMDFhMTE1MTAtNmMwMS03YTRiLTllNjgtOGE1MzNmMGUyOWZhIiwia2lkIjoiMTk5OHZZSVBXUjZWdV9qUEhQdER5dTNuVDhvS0xha2R1aTdWdG5jXzk0YyIsInJpZCI6Ijk3MTFlZTE2LTNhODctNDZlYS04OTZlLTVhODJmNjU1NDI4MCJ9.T4qf-p9sguSjiovCxxgqFE8Mc0kydCEw9xmw9rdCI0HmKXrWMVaM41G-ZGqvSi_LhN5aOwxq1NKDO79NSSLnCw",
)
TURSO_PIPELINE_URL = f"{TURSO_URL}/v2/pipeline"

logger = logging.getLogger("pingu")

app = FastAPI()
api = APIRouter(prefix="/api")


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS categories (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                image TEXT NOT NULL DEFAULT '',
                description TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS items (
                id TEXT PRIMARY KEY,
                category_id TEXT NOT NULL,
                name TEXT NOT NULL,
                brand TEXT NOT NULL DEFAULT '',
                unit TEXT NOT NULL DEFAULT 'piece',
                description TEXT NOT NULL DEFAULT '',
                images TEXT NOT NULL DEFAULT '[]',
                price REAL NOT NULL,
                discount_price REAL,
                attributes TEXT NOT NULL DEFAULT '[]',
                featured INTEGER NOT NULL DEFAULT 0,
                FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL DEFAULT '',
                phone TEXT NOT NULL,
                email TEXT NOT NULL DEFAULT '',
                address TEXT NOT NULL,
                items TEXT NOT NULL DEFAULT '[]',
                total REAL NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_items_category_id ON items(category_id);
            CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
            """
        )


def new_id() -> str:
    return str(uuid.uuid4())


class Attribute(BaseModel):
    name: str
    options: List[str]


class CategoryIn(BaseModel):
    name: str
    image: str = ""
    description: str = ""


class Category(CategoryIn):
    id: str = Field(default_factory=new_id)


class ItemIn(BaseModel):
    category_id: str
    name: str
    brand: str = ""
    unit: str = "piece"
    description: str = ""
    images: List[str] = []
    price: float
    discount_price: Optional[float] = None
    attributes: List[Attribute] = []
    featured: bool = False


class Item(ItemIn):
    id: str = Field(default_factory=new_id)


class OrderLine(BaseModel):
    item_id: str
    name: str = ""
    price: float = 0
    quantity: int = Field(ge=1)
    options: dict = {}


class OrderIn(BaseModel):
    name: str = ""
    phone: str = Field(min_length=6)
    email: str = ""
    address: str = ""
    items: List[OrderLine] = Field(min_length=1)


class Order(OrderIn):
    id: str = Field(default_factory=new_id)
    total: float = 0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone(timedelta(hours=5, minutes=30))).isoformat())


class FormEntryIn(BaseModel):
    name: str = ""
    email: str = ""
    phone: str = Field(min_length=6)
    items: List[dict] = Field(min_length=1)
    time: Optional[str] = None


class WaitlistEntryIn(BaseModel):
    name: str = Field(min_length=2)
    email: str = ""
    contact: str = Field(min_length=6)
    street: str = Field(min_length=1)
    building_number: str = Field(min_length=1)
    district: str = Field(min_length=1)
    pincode: str = Field(pattern=r"^[0-9]{6}$")


def _to_turso_arg(val: Union[str, int, float, None]) -> dict:
    if val is None:
        return {"type": "null"}
    if isinstance(val, bool):
        return {"type": "integer", "value": str(int(val))}
    if isinstance(val, int):
        return {"type": "integer", "value": str(val)}
    if isinstance(val, float):
        return {"type": "float", "value": val}
    return {"type": "text", "value": str(val)}


async def turso_execute(sql: str, args: Optional[List[Union[str, int, float, None]]] = None) -> dict:
    if not TURSO_URL or not TURSO_TOKEN:
        raise RuntimeError("TURSO_URL or TURSO_TOKEN is not configured")

    stmt: dict = {"sql": sql}
    if args is not None:
        stmt["args"] = [_to_turso_arg(a) for a in args]

    payload = {
        "requests": [
            {"type": "execute", "stmt": stmt},
            {"type": "close"},
        ]
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            TURSO_PIPELINE_URL,
            headers={
                "Authorization": f"Bearer {TURSO_TOKEN}",
                "Content-Type": "application/json",
            },
            json=payload,
        )
    resp.raise_for_status()
    data = resp.json()
    first = (data.get("results") or [{}])[0]
    if first.get("type") == "error":
        err_msg = (first.get("error") or {}).get("message", "Unknown Turso SQL error")
        raise RuntimeError(err_msg)
    return data


async def init_turso_table() -> None:
    if not TURSO_TOKEN:
        logger.warning("TURSO_TOKEN not set; skipping Turso table initialization")
        return
    await turso_execute(
        """
        CREATE TABLE IF NOT EXISTS form_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL DEFAULT '',
            email TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL,
            items TEXT NOT NULL DEFAULT '[]',
            time TEXT NOT NULL
        );
        """
    )
    await turso_execute(
        """
        CREATE TABLE IF NOT EXISTS waitlist_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL DEFAULT '',
            contact TEXT NOT NULL,
            street TEXT NOT NULL,
            building_number TEXT NOT NULL,
            district TEXT NOT NULL,
            pincode TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        """
    )


async def insert_form_entry(
    name: str,
    email: str,
    phone: str,
    items_list: List[dict],
    timestamp: Optional[str] = None,
) -> dict:
    entry_time = timestamp or datetime.now(timezone.utc).isoformat()
    items_json = json.dumps(items_list)
    await turso_execute(
        """
        INSERT INTO form_entries (name, email, phone, items, time)
        VALUES (?, ?, ?, ?, ?);
        """,
        [name, email, phone, items_json, entry_time],
    )
    return {
        "name": name,
        "email": email,
        "phone": phone,
        "items": items_list,
        "time": entry_time,
    }


def _row_to_category(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "image": row["image"],
        "description": row["description"],
    }


def _row_to_item(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "category_id": row["category_id"],
        "name": row["name"],
        "brand": row["brand"],
        "unit": row["unit"],
        "description": row["description"],
        "images": json.loads(row["images"]),
        "price": row["price"],
        "discount_price": row["discount_price"],
        "attributes": json.loads(row["attributes"]),
        "featured": bool(row["featured"]),
    }


def _row_to_order(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "phone": row["phone"],
        "email": row["email"],
        "address": row["address"],
        "items": json.loads(row["items"]),
        "total": row["total"],
        "created_at": row["created_at"],
    }


def require_admin(passcode: Optional[str]):
    if passcode != ADMIN_PASSCODE:
        raise HTTPException(status_code=401, detail="Invalid admin passcode")


@api.get("/")
def root():
    return {"message": "Pingu API"}


@api.get("/categories", response_model=List[Category])
def list_categories():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM categories").fetchall()
    return [_row_to_category(r) for r in rows]


@api.get("/categories/{cid}", response_model=Category)
def get_category(cid: str):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM categories WHERE id = ?", (cid,)).fetchone()
    if not row:
        raise HTTPException(404, "Category not found")
    return _row_to_category(row)


@api.get("/items", response_model=List[Item])
def list_items(category_id: Optional[str] = None, featured: Optional[bool] = None):
    clauses = []
    params = []
    if category_id:
        clauses.append("category_id = ?")
        params.append(category_id)
    if featured is not None:
        clauses.append("featured = ?")
        params.append(int(featured))
    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    with get_db() as conn:
        rows = conn.execute(f"SELECT * FROM items {where}", params).fetchall()
    return [_row_to_item(r) for r in rows]


@api.get("/items/{iid}", response_model=Item)
def get_item(iid: str):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM items WHERE id = ?", (iid,)).fetchone()
    if not row:
        raise HTTPException(404, "Item not found")
    return _row_to_item(row)


@api.post("/orders")
async def create_order(body: OrderIn):
    computed_total = 0.0
    compact_items: List[dict] = []

    with get_db() as conn:
        for line in body.items:
            row = conn.execute("SELECT * FROM items WHERE id = ?", (line.item_id,)).fetchone()
            if row:
                line.name = row["name"]
                unit_price = row["discount_price"] if row["discount_price"] is not None else row["price"]
                line.price = unit_price
            else:
                if not line.name:
                    line.name = line.item_id
                unit_price = line.price

            computed_total += unit_price * line.quantity
            label = f"{line.name}" + (f" ({', '.join(map(str, line.options.values()))})" if line.options else "")
            compact_items.append({label: line.quantity})

        order = Order(**body.model_dump(), total=computed_total)
        conn.execute(
            """
            INSERT INTO orders (id, name, phone, email, address, items, total, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                order.id,
                order.name,
                order.phone,
                order.email,
                order.address,
                json.dumps([l.model_dump() for l in order.items]),
                order.total,
                order.created_at,
            ),
        )

    try:
        turso_entry = await insert_form_entry(
            name=order.name,
            email=order.email,
            phone=order.phone,
            items_list=compact_items,
            timestamp=order.created_at,
        )
    except Exception as e:
        logger.error(f"Failed to insert order into Turso form_entries: {e}")
        raise HTTPException(status_code=502, detail="Failed to record entry in Turso")

    return {"order": order.model_dump(), "turso_entry": turso_entry}


@api.post("/form-entries")
async def create_form_entry(body: FormEntryIn):
    try:
        entry = await insert_form_entry(
            name=body.name,
            email=body.email,
            phone=body.phone,
            items_list=body.items,
            timestamp=body.time,
        )
    except Exception as e:
        logger.error(f"Failed to insert form entry into Turso: {e}")
        raise HTTPException(status_code=502, detail="Failed to write to Turso")
    return {"entry": entry}


@api.post("/waitlist")
async def create_waitlist_entry(body: WaitlistEntryIn):
    created_at = datetime.now(timezone(timedelta(hours=5, minutes=30))).isoformat()
    try:
        await turso_execute(
            """
            INSERT INTO waitlist_entries
                (name, email, contact, street, building_number, district, pincode, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?);
            """,
            [
                body.name.strip(),
                body.email.strip(),
                body.contact.strip(),
                body.street.strip(),
                body.building_number.strip(),
                body.district.strip(),
                body.pincode.strip(),
                created_at,
            ],
        )
    except Exception as e:
        logger.error(f"Failed to insert waitlist entry into Turso: {e}")
        raise HTTPException(status_code=502, detail="Failed to save your waitlist entry")
    return {"ok": True, "message": "Your signup is successfully! Stay tuned for more soon!"}


@api.post("/admin/login")
def admin_login(x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    return {"ok": True}


@api.post("/admin/categories", response_model=Category)
def create_category(body: CategoryIn, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    cat = Category(**body.model_dump())
    with get_db() as conn:
        conn.execute(
            "INSERT INTO categories (id, name, image, description) VALUES (?, ?, ?, ?)",
            (cat.id, cat.name, cat.image, cat.description),
        )
    return cat


@api.put("/admin/categories/{cid}", response_model=Category)
def update_category(cid: str, body: CategoryIn, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    with get_db() as conn:
        cur = conn.execute(
            "UPDATE categories SET name = ?, image = ?, description = ? WHERE id = ?",
            (body.name, body.image, body.description, cid),
        )
        if cur.rowcount == 0:
            raise HTTPException(404, "Category not found")
    return Category(id=cid, **body.model_dump())


@api.delete("/admin/categories/{cid}")
def delete_category(cid: str, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    with get_db() as conn:
        conn.execute("DELETE FROM items WHERE category_id = ?", (cid,))
        conn.execute("DELETE FROM categories WHERE id = ?", (cid,))
    return {"ok": True}


@api.post("/admin/items", response_model=Item)
def create_item(body: ItemIn, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    item = Item(**body.model_dump())
    with get_db() as conn:
        cat_exists = conn.execute("SELECT 1 FROM categories WHERE id = ?", (item.category_id,)).fetchone()
        if not cat_exists:
            raise HTTPException(400, f"Category {item.category_id} not found")
        conn.execute(
            """
            INSERT INTO items (
                id, category_id, name, brand, unit, description,
                images, price, discount_price, attributes, featured
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                item.id,
                item.category_id,
                item.name,
                item.brand,
                item.unit,
                item.description,
                json.dumps(item.images),
                item.price,
                item.discount_price,
                json.dumps([a.model_dump() for a in item.attributes]),
                int(item.featured),
            ),
        )
    return item


@api.put("/admin/items/{iid}", response_model=Item)
def update_item(iid: str, body: ItemIn, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    with get_db() as conn:
        cur = conn.execute(
            """
            UPDATE items
            SET category_id = ?, name = ?, brand = ?, unit = ?, description = ?,
                images = ?, price = ?, discount_price = ?, attributes = ?, featured = ?
            WHERE id = ?
            """,
            (
                body.category_id,
                body.name,
                body.brand,
                body.unit,
                body.description,
                json.dumps(body.images),
                body.price,
                body.discount_price,
                json.dumps([a.model_dump() for a in body.attributes]),
                int(body.featured),
                iid,
            ),
        )
        if cur.rowcount == 0:
            raise HTTPException(404, "Item not found")
    return Item(id=iid, **body.model_dump())


@api.delete("/admin/items/{iid}")
def delete_item(iid: str, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    with get_db() as conn:
        conn.execute("DELETE FROM items WHERE id = ?", (iid,))
    return {"ok": True}


@api.get("/admin/orders", response_model=List[Order])
def list_orders(x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM orders ORDER BY created_at DESC LIMIT 500").fetchall()
    return [_row_to_order(r) for r in rows]


U = "https://images.unsplash.com/"
Q = "?crop=entropy&cs=srgb&fm=jpg&q=80&w=900"
SEED = [
    ("Cement", "/cement.webp", "OPC & PPC cement from top brands", [
        ("UltraTech OPC 53 Grade Cement", "UltraTech", "bag (50kg)", 450, 415, [("Grade", ["53", "43"])], True),
        ("ACC PPC Cement", "ACC", "bag (50kg)", 420, None, [("Type", ["PPC", "Concrete+"])], False),
        ("Dalmia DSP Cement", "Dalmia", "bag (50kg)", 440, 405, [("Grade", ["53"])], False),
    ]),
    ("Steel", "/rod.webp", "TMT bars and binding wire", [
        ("JSW Neosteel TMT Bar", "JSW", "rod", 780, 720, [("Diameter", ["8mm", "10mm", "12mm", "16mm"]), ("Grade", ["Fe 500D", "Fe 550D"]), ("Length", ["12m"])], True),
        ("Tata Tiscon TMT Bar", "Tata", "rod", 820, None, [("Diameter", ["8mm", "12mm"]), ("Grade", ["Fe 500D"])], False),
    ]),
    ("Electrical", "/wire.webp", "Wires, switches & fittings", [
        ("Havells Lifeline FR Wire", "Havells", "coil (90m)", 1850, 1599, [("Colour", ["Red", "Black", "Blue", "Green", "Yellow"]), ("Size", ["1 sq mm", "1.5 sq mm", "2.5 sq mm"]), ("Length", ["90m", "180m"])], True),
        ("Polycab Optima Wire", "Polycab", "coil (90m)", 1650, None, [("Colour", ["Red", "Black"]), ("Size", ["1.5 sq mm", "4 sq mm"])], False),
        ("Anchor Roma Switch 6A", "Anchor", "piece", 65, 52, [("Colour", ["White", "Black"])], False),
    ]),
    ("Bathware", "/bath.webp", "Taps, showers & sanitaryware", [
        ("Jaquar Pillar Cock", "Jaquar", "piece", 2400, 1950, [("Finish", ["Chrome", "Matt Black"])], True),
        ("Hindware Wall Mixer", "Hindware", "piece", 3200, None, [("Finish", ["Chrome"])], False),
    ]),
    ("Plumbing", "/plumbing.webp", "CPVC, UPVC & PVC pipes", [
        ("Astral CPVC Pipe SDR 11", "Astral", "pipe (3m)", 380, 340, [("Diameter", ["1/2 inch", "3/4 inch", "1 inch"]), ("Length", ["3m"])], True),
        ("Supreme PVC Pipe", "Supreme", "pipe (6m)", 520, None, [("Diameter", ["1 inch", "2 inch", "4 inch"]), ("Pressure", ["4kg", "6kg"])], False),
    ]),
    ("Paints", "/paints.webp", "Interior & exterior paints", [
        ("Asian Paints Tractor Emulsion", "Asian Paints", "bucket (20L)", 3800, 3450, [("Colour", ["White", "Ivory", "Sky Blue"]), ("Size", ["10L", "20L"])], True),
        ("Berger Walmasta", "Berger", "bucket (20L)", 3100, None, [("Colour", ["White", "Off White"])], False),
    ]),
]


@app.on_event("startup")
async def seed():
    init_db()
    await init_turso_table()
    with get_db() as conn:
        count = conn.execute("SELECT COUNT(*) FROM categories").fetchone()[0]
        if count > 0:
            return
        for name, img, desc, items in SEED:
            cat = Category(name=name, image=img, description=desc)
            conn.execute(
                "INSERT INTO categories (id, name, image, description) VALUES (?, ?, ?, ?)",
                (cat.id, cat.name, cat.image, cat.description),
            )
            for n, brand, unit, price, disc, attrs, feat in items:
                item = Item(
                    category_id=cat.id,
                    name=n,
                    brand=brand,
                    unit=unit,
                    price=price,
                    discount_price=disc,
                    images=[img],
                    description=f"Genuine {brand} {n.lower()}, delivered to you within 3 days.",
                    attributes=[Attribute(name=a, options=o) for a, o in attrs],
                    featured=feat,
                )
                conn.execute(
                    """
                    INSERT INTO items (
                        id, category_id, name, brand, unit, description,
                        images, price, discount_price, attributes, featured
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item.id,
                        item.category_id,
                        item.name,
                        item.brand,
                        item.unit,
                        item.description,
                        json.dumps(item.images),
                        item.price,
                        item.discount_price,
                        json.dumps([a.model_dump() for a in item.attributes]),
                        int(item.featured),
                    ),
                )


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
logging.basicConfig(level=logging.INFO)

def self_ping():
    try:
        logger.info("Pinging self...")
        requests.get("https://pingu-india.onrender.com/")
    except Exception:
        logger.exception("Self-ping failed")


scheduler = BackgroundScheduler()
scheduler.add_job(func=self_ping, trigger="interval", minutes=12)
scheduler.start()

# Serve React frontend (Vite build)
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"


class SPAStaticFiles(StaticFiles):
    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as exc:
            # Never redirect unknown API URLs to the React app
            if scope["path"].startswith("/api"):
                raise

            # React Router fallback
            if exc.status_code == 404:
                return await super().get_response("index.html", scope)

            raise


app.mount(
    "/",
    SPAStaticFiles(directory=str(FRONTEND_DIST), html=True),
    name="frontend",
)
