# Bearcat API regression: public catalog, orders, admin auth + CRUD
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api"
PASS = "bearcat2026"
H = {"X-Admin-Passcode": PASS}


@pytest.fixture(scope="module")
def created():
    ids = {"cats": [], "items": []}
    yield ids
    for i in ids["items"]:
        requests.delete(f"{API}/admin/items/{i}", headers=H)
    for c in ids["cats"]:
        requests.delete(f"{API}/admin/categories/{c}", headers=H)


# Catalog
def test_categories_seeded():
    r = requests.get(f"{API}/categories")
    assert r.status_code == 200
    names = {c["name"] for c in r.json()}
    for n in ["Cement", "Steel", "Electrical", "Bathware", "Plumbing", "Paints"]:
        assert n in names
    assert all("_id" not in c for c in r.json())


def test_featured_items_and_category_filter():
    feats = requests.get(f"{API}/items", params={"featured": True}).json()
    assert len(feats) >= 6 and all(i["featured"] for i in feats)
    assert any(i["discount_price"] and i["discount_price"] < i["price"] for i in feats)
    cat = requests.get(f"{API}/categories").json()[0]
    items = requests.get(f"{API}/items", params={"category_id": cat["id"]}).json()
    assert items and all(i["category_id"] == cat["id"] for i in items)
    one = requests.get(f"{API}/items/{items[0]['id']}")
    assert one.status_code == 200 and one.json()["id"] == items[0]["id"]


def test_item_and_category_404():
    assert requests.get(f"{API}/items/nope").status_code == 404
    assert requests.get(f"{API}/categories/nope").status_code == 404


# Orders
def test_order_validation():
    item = requests.get(f"{API}/items").json()[0]
    line = {"item_id": item["id"], "name": item["name"], "price": 100, "quantity": 1, "options": {}}
    assert requests.post(f"{API}/orders", json={"phone": "", "address": "abc addr", "items": [line]}).status_code == 422
    assert requests.post(f"{API}/orders", json={"phone": "9999999999", "address": "", "items": [line]}).status_code == 422
    assert requests.post(f"{API}/orders", json={"phone": "9999999999", "address": "abc addr", "items": []}).status_code == 422


def test_order_create_and_listed():
    item = requests.get(f"{API}/items").json()[0]
    line = {"item_id": item["id"], "name": item["name"], "price": 200, "quantity": 3, "options": {"Grade": "53"}}
    r = requests.post(f"{API}/orders", json={"name": "TEST_Buyer", "phone": "9000000001", "email": "t@example.com",
                                             "address": "12, MG Road, Ashok Nagar, Bengaluru 560001", "items": [line]})
    assert r.status_code == 200
    d = r.json()
    assert d["whatsapp_number"] == "919674077720"
    assert d["order"]["total"] == 600
    oid = d["order"]["id"]
    orders = requests.get(f"{API}/admin/orders", headers=H).json()
    assert any(o["id"] == oid for o in orders)


# Admin auth
@pytest.mark.parametrize("method,path", [
    ("post", "/admin/login"), ("post", "/admin/categories"), ("put", "/admin/categories/x"),
    ("delete", "/admin/categories/x"), ("post", "/admin/items"), ("put", "/admin/items/x"),
    ("delete", "/admin/items/x"), ("get", "/admin/orders"),
])
def test_admin_requires_passcode(method, path):
    body = {"name": "TEST_x", "category_id": "x", "price": 1}
    r = getattr(requests, method)(f"{API}{path}", json=body)
    assert r.status_code in (401, 422), r.text
    r2 = getattr(requests, method)(f"{API}{path}", json=body, headers={"X-Admin-Passcode": "wrong"})
    assert r2.status_code in (401, 422)


def test_admin_login_ok():
    r = requests.post(f"{API}/admin/login", headers=H)
    assert r.status_code == 200 and r.json()["ok"] is True


# Admin CRUD
def test_admin_category_item_crud(created):
    c = requests.post(f"{API}/admin/categories", headers=H, json={"name": "TEST_Tiles", "image": "", "description": "d"})
    assert c.status_code == 200
    cid = c.json()["id"]; created["cats"].append(cid)
    assert requests.get(f"{API}/categories/{cid}").json()["name"] == "TEST_Tiles"
    u = requests.put(f"{API}/admin/categories/{cid}", headers=H, json={"name": "TEST_Tiles2", "image": "", "description": ""})
    assert u.status_code == 200 and requests.get(f"{API}/categories/{cid}").json()["name"] == "TEST_Tiles2"

    body = {"category_id": cid, "name": "TEST_Tile", "price": 100, "discount_price": 80,
            "attributes": [{"name": "Colour", "options": ["Red", "Black"]}], "images": []}
    i = requests.post(f"{API}/admin/items", headers=H, json=body)
    assert i.status_code == 200
    iid = i.json()["id"]; created["items"].append(iid)
    got = requests.get(f"{API}/items/{iid}").json()
    assert got["discount_price"] == 80 and got["attributes"][0]["options"] == ["Red", "Black"]
    body["price"] = 150
    assert requests.put(f"{API}/admin/items/{iid}", headers=H, json=body).status_code == 200
    assert requests.get(f"{API}/items/{iid}").json()["price"] == 150
    assert requests.delete(f"{API}/admin/items/{iid}", headers=H).status_code == 200
    assert requests.get(f"{API}/items/{iid}").status_code == 404
    # cascade: category delete removes its items
    i2 = requests.post(f"{API}/admin/items", headers=H, json=body).json()["id"]; created["items"].append(i2)
    assert requests.delete(f"{API}/admin/categories/{cid}", headers=H).status_code == 200
    assert requests.get(f"{API}/categories/{cid}").status_code == 404
    assert requests.get(f"{API}/items/{i2}").status_code == 404
