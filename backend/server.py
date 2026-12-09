from fastapi import FastAPI, APIRouter, Header, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import asyncio
import httpx
from html import escape
import logging
import uuid
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]
ADMIN_PASSCODE = os.environ['ADMIN_PASSCODE']
WHATSAPP_NUMBER = os.environ['WHATSAPP_NUMBER']
EMAIL_BASE_URL = "https://integrations.emergentagent.com"
EMAIL_KEY = os.environ['EMERGENT_EMAIL_KEY']
EMAIL_FROM_NAME = os.environ['EMAIL_FROM_NAME']
OWNER_EMAIL = os.environ['OWNER_EMAIL']
logger = logging.getLogger("bearcat")

app = FastAPI()
api = APIRouter(prefix="/api")
NO_ID = {"_id": 0}


def new_id():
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
    name: str
    price: float
    quantity: int = Field(ge=1)
    options: dict = {}


class OrderIn(BaseModel):
    name: str = ""
    phone: str = Field(min_length=6)
    email: str = ""
    address: str = Field(min_length=3)
    items: List[OrderLine] = Field(min_length=1)


class Order(OrderIn):
    id: str = Field(default_factory=new_id)
    total: float = 0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


def require_admin(passcode: Optional[str]):
    if passcode != ADMIN_PASSCODE:
        raise HTTPException(status_code=401, detail="Invalid admin passcode")


def _assert_safe_email(subject: str, html: str) -> None:
    low = f"{subject}\n{html}".lower()
    if any(t in low for t in ("<form", "<input", "<textarea", "<select", "href=", "src=")):
        raise ValueError("Unsafe email content")


async def notify_owner(order: "Order"):
    rows = "".join(
        f"<tr><td style='padding:4px 8px'>{escape(l.name)} ({escape(', '.join(map(str, l.options.values())))})</td>"
        f"<td style='padding:4px 8px'>x{l.quantity}</td><td style='padding:4px 8px'>Rs {l.price * l.quantity:,.0f}</td></tr>"
        for l in order.items)
    subject = f"New {EMAIL_FROM_NAME} order #{order.id[:8]} - Rs {order.total:,.0f}"
    html = (f"<table role='presentation' width='100%'><tr><td style='padding:24px;font-family:Arial,sans-serif'>"
            f"<h2 style='margin:0 0 12px'>New order #{escape(order.id[:8])}</h2>"
            f"<p><b>Name:</b> {escape(order.name or '-')}<br><b>Phone:</b> {escape(order.phone)}<br>"
            f"<b>Email:</b> {escape(order.email or '-')}<br><b>Address:</b> {escape(order.address)}</p>"
            f"<table style='border-collapse:collapse'>{rows}</table>"
            f"<p><b>Total: Rs {order.total:,.0f}</b></p>"
            f"<p style='font-size:12px;color:#888'>Sent by {escape(EMAIL_FROM_NAME)} order system.</p></td></tr></table>")
    _assert_safe_email(subject, html)
    try:
        async with httpx.AsyncClient(timeout=30) as c:
            r = await c.post(f"{EMAIL_BASE_URL}/api/v1/email/send", headers={"X-Email-Key": EMAIL_KEY},
                             json={"to": [OWNER_EMAIL], "subject": subject, "html": html, "from_name": EMAIL_FROM_NAME})
        r.raise_for_status()
        logger.info(f"Order email sent: {r.json().get('id')}")
    except Exception as e:
        logger.error(f"Order email failed: {e}")


@api.get("/")
async def root():
    return {"message": "Bearcat API"}


@api.get("/categories", response_model=List[Category])
async def list_categories():
    return await db.categories.find({}, NO_ID).to_list(500)


@api.get("/categories/{cid}", response_model=Category)
async def get_category(cid: str):
    doc = await db.categories.find_one({"id": cid}, NO_ID)
    if not doc:
        raise HTTPException(404, "Category not found")
    return doc


@api.get("/items", response_model=List[Item])
async def list_items(category_id: Optional[str] = None, featured: Optional[bool] = None):
    q = {}
    if category_id:
        q["category_id"] = category_id
    if featured is not None:
        q["featured"] = featured
    return await db.items.find(q, NO_ID).to_list(1000)


@api.get("/items/{iid}", response_model=Item)
async def get_item(iid: str):
    doc = await db.items.find_one({"id": iid}, NO_ID)
    if not doc:
        raise HTTPException(404, "Item not found")
    return doc


@api.post("/orders")
async def create_order(body: OrderIn):
    for line in body.items:
        doc = await db.items.find_one({"id": line.item_id}, NO_ID)
        if not doc:
            raise HTTPException(400, f"Item {line.item_id} not found")
        line.name = doc["name"]
        line.price = doc["discount_price"] if doc.get("discount_price") is not None else doc["price"]
    order = Order(**body.model_dump(), total=sum(l.price * l.quantity for l in body.items))
    await db.orders.insert_one(order.model_dump())
    asyncio.create_task(notify_owner(order))
    return {"order": order.model_dump()}


@api.post("/admin/login")
async def admin_login(x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    return {"ok": True}


@api.post("/admin/categories", response_model=Category)
async def create_category(body: CategoryIn, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    cat = Category(**body.model_dump())
    await db.categories.insert_one(cat.model_dump())
    return cat


@api.put("/admin/categories/{cid}", response_model=Category)
async def update_category(cid: str, body: CategoryIn, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    await db.categories.update_one({"id": cid}, {"$set": body.model_dump()})
    return Category(id=cid, **body.model_dump())


@api.delete("/admin/categories/{cid}")
async def delete_category(cid: str, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    await db.categories.delete_one({"id": cid})
    await db.items.delete_many({"category_id": cid})
    return {"ok": True}


@api.post("/admin/items", response_model=Item)
async def create_item(body: ItemIn, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    item = Item(**body.model_dump())
    await db.items.insert_one(item.model_dump())
    return item


@api.put("/admin/items/{iid}", response_model=Item)
async def update_item(iid: str, body: ItemIn, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    await db.items.update_one({"id": iid}, {"$set": body.model_dump()})
    return Item(id=iid, **body.model_dump())


@api.delete("/admin/items/{iid}")
async def delete_item(iid: str, x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    await db.items.delete_one({"id": iid})
    return {"ok": True}


@api.get("/admin/orders", response_model=List[Order])
async def list_orders(x_admin_passcode: Optional[str] = Header(None)):
    require_admin(x_admin_passcode)
    return await db.orders.find({}, NO_ID).sort("created_at", -1).to_list(500)


U = "https://images.unsplash.com/"
Q = "?crop=entropy&cs=srgb&fm=jpg&q=80&w=900"
SEED = [
    ("Cement", U + "photo-1575493438282-4e0fb32d1bdd" + Q, "OPC & PPC cement from top brands", [
        ("UltraTech OPC 53 Grade Cement", "UltraTech", "bag (50kg)", 450, 415, [("Grade", ["53", "43"])], True),
        ("ACC PPC Cement", "ACC", "bag (50kg)", 420, None, [("Type", ["PPC", "Concrete+"])], False),
        ("Dalmia DSP Cement", "Dalmia", "bag (50kg)", 440, 405, [("Grade", ["53"])], False),
    ]),
    ("Steel", U + "photo-1761479867761-7a8b11f54449" + Q, "TMT bars and binding wire", [
        ("JSW Neosteel TMT Bar", "JSW", "rod", 780, 720, [("Diameter", ["8mm", "10mm", "12mm", "16mm"]), ("Grade", ["Fe 500D", "Fe 550D"]), ("Length", ["12m"])], True),
        ("Tata Tiscon TMT Bar", "Tata", "rod", 820, None, [("Diameter", ["8mm", "12mm"]), ("Grade", ["Fe 500D"])], False),
    ]),
    ("Electrical", U + "photo-1518181835702-6eef8b4b2113" + Q, "Wires, switches & fittings", [
        ("Havells Lifeline FR Wire", "Havells", "coil (90m)", 1850, 1599, [("Colour", ["Red", "Black", "Blue", "Green", "Yellow"]), ("Size", ["1 sq mm", "1.5 sq mm", "2.5 sq mm"]), ("Length", ["90m", "180m"])], True),
        ("Polycab Optima Wire", "Polycab", "coil (90m)", 1650, None, [("Colour", ["Red", "Black"]), ("Size", ["1.5 sq mm", "4 sq mm"])], False),
        ("Anchor Roma Switch 6A", "Anchor", "piece", 65, 52, [("Colour", ["White", "Black"])], False),
    ]),
    ("Bathware", U + "photo-1542855368-ca6ea825bca2" + Q, "Taps, showers & sanitaryware", [
        ("Jaquar Pillar Cock", "Jaquar", "piece", 2400, 1950, [("Finish", ["Chrome", "Matt Black"])], True),
        ("Hindware Wall Mixer", "Hindware", "piece", 3200, None, [("Finish", ["Chrome"])], False),
    ]),
    ("Plumbing", U + "photo-1646009445351-b8192e095f3a" + Q, "CPVC, UPVC & PVC pipes", [
        ("Astral CPVC Pipe SDR 11", "Astral", "pipe (3m)", 380, 340, [("Diameter", ["1/2 inch", "3/4 inch", "1 inch"]), ("Length", ["3m"])], True),
        ("Supreme PVC Pipe", "Supreme", "pipe (6m)", 520, None, [("Diameter", ["1 inch", "2 inch", "4 inch"]), ("Pressure", ["4kg", "6kg"])], False),
    ]),
    ("Paints", U + "photo-1525909002-1b05e0c869d8" + Q, "Interior & exterior paints", [
        ("Asian Paints Tractor Emulsion", "Asian Paints", "bucket (20L)", 3800, 3450, [("Colour", ["White", "Ivory", "Sky Blue"]), ("Size", ["10L", "20L"])], True),
        ("Berger Walmasta", "Berger", "bucket (20L)", 3100, None, [("Colour", ["White", "Off White"])], False),
    ]),
]


@app.on_event("startup")
async def seed():
    await db.categories.create_index("id", unique=True)
    await db.items.create_index("id", unique=True)
    await db.items.create_index("category_id")
    await db.orders.create_index("created_at")
    if await db.categories.count_documents({}) > 0:
        return
    for name, img, desc, items in SEED:
        cat = Category(name=name, image=img, description=desc)
        await db.categories.insert_one(cat.model_dump())
        for n, brand, unit, price, disc, attrs, feat in items:
            item = Item(category_id=cat.id, name=n, brand=brand, unit=unit, price=price, discount_price=disc,
                        images=[img], description=f"Genuine {brand} {n.lower()}, delivered to your site within 1 day.",
                        attributes=[Attribute(name=a, options=o) for a, o in attrs], featured=feat)
            await db.items.insert_one(item.model_dump())


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
logging.basicConfig(level=logging.INFO)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
