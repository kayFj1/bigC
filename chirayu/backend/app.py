from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path
from typing import Any

from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
PRODUCTS_FILE = DATA_DIR / "products.json"
CART_FILE = DATA_DIR / "cart.json"
ORDERS_FILE = DATA_DIR / "orders.json"


def load_json(file_path: Path, fallback: Any) -> Any:
    if not file_path.exists():
        return fallback
    with file_path.open("r", encoding="utf-8") as file:
        return json.load(file)


def save_json(file_path: Path, payload: Any) -> None:
    with file_path.open("w", encoding="utf-8") as file:
        json.dump(payload, file, indent=2)


def load_products() -> list[dict[str, Any]]:
    return load_json(PRODUCTS_FILE, [])


def load_cart() -> dict[str, Any]:
    return load_json(CART_FILE, {"items": []})


def save_cart(cart_payload: dict[str, Any]) -> None:
    save_json(CART_FILE, cart_payload)


def load_orders() -> dict[str, Any]:
    return load_json(ORDERS_FILE, {"orders": []})


def save_orders(orders_payload: dict[str, Any]) -> None:
    save_json(ORDERS_FILE, orders_payload)


def find_product(product_id: int) -> dict[str, Any] | None:
    return next((item for item in load_products() if item["id"] == product_id), None)


@app.get("/api/test")
def test() -> Any:
    return jsonify({"status": "success", "message": "Backend is running"})


@app.get("/api/products")
def get_products() -> Any:
    products = load_products()
    category = request.args.get("category")
    search = request.args.get("search")

    filtered = products
    if category and category.lower() != "all":
        filtered = [
            product
            for product in filtered
            if product["category"].lower() == category.lower()
        ]

    if search:
        search_lower = search.lower()
        filtered = [
            product
            for product in filtered
            if search_lower in product["name"].lower()
            or search_lower in product.get("description", "").lower()
        ]

    return jsonify(filtered)


@app.get("/api/products/<int:product_id>")
def get_product(product_id: int) -> Any:
    product = find_product(product_id)
    if not product:
        return jsonify({"error": "Product not found"}), 404
    return jsonify(product)


@app.get("/api/categories")
def get_categories() -> Any:
    products = load_products()
    categories = sorted({item["category"] for item in products})
    return jsonify(categories)


@app.get("/api/cart")
def get_cart() -> Any:
    return jsonify(load_cart())


@app.post("/api/cart")
def add_to_cart() -> Any:
    payload = request.get_json(silent=True) or {}
    product_id = payload.get("product_id")
    quantity = int(payload.get("quantity", 1))
    size = payload.get("size", "")
    color = payload.get("color", "")

    if not product_id:
        return jsonify({"error": "product_id is required"}), 400

    product = find_product(int(product_id))
    if not product:
        return jsonify({"error": "Product not found"}), 404

    cart = load_cart()
    existing = next(
        (
            item
            for item in cart["items"]
            if item["product_id"] == int(product_id)
            and item.get("size", "") == size
            and item.get("color", "") == color
        ),
        None,
    )

    if existing:
        existing["quantity"] += quantity
    else:
        cart["items"].append(
            {
                "product_id": int(product_id),
                "quantity": quantity,
                "size": size,
                "color": color,
                "name": product["name"],
                "price": product["price"],
                "image": product["image"],
                "category": product["category"],
            }
        )

    save_cart(cart)
    return jsonify(cart), 201


@app.put("/api/cart/item")
def update_cart_item() -> Any:
    payload = request.get_json(silent=True) or {}
    product_id = payload.get("product_id")
    quantity = int(payload.get("quantity", 1))
    size = payload.get("size", "")
    color = payload.get("color", "")

    if product_id is None:
        return jsonify({"error": "product_id is required"}), 400

    cart = load_cart()
    item = next(
        (
            current
            for current in cart["items"]
            if current["product_id"] == int(product_id)
            and current.get("size", "") == size
            and current.get("color", "") == color
        ),
        None,
    )

    if not item:
        return jsonify({"error": "Item not found in cart"}), 404

    if quantity <= 0:
        cart["items"] = [current for current in cart["items"] if current is not item]
    else:
        item["quantity"] = quantity

    save_cart(cart)
    return jsonify(cart)


@app.delete("/api/cart/item")
def remove_cart_item() -> Any:
    payload = request.get_json(silent=True) or {}
    product_id = payload.get("product_id")
    size = payload.get("size", "")
    color = payload.get("color", "")

    if product_id is None:
        return jsonify({"error": "product_id is required"}), 400

    cart = load_cart()
    new_items = [
        item
        for item in cart["items"]
        if not (
            item["product_id"] == int(product_id)
            and item.get("size", "") == size
            and item.get("color", "") == color
        )
    ]

    cart["items"] = new_items
    save_cart(cart)
    return jsonify(cart)


@app.delete("/api/cart")
def clear_cart() -> Any:
    cart = {"items": []}
    save_cart(cart)
    return jsonify(cart)


@app.post("/api/orders")
def create_order() -> Any:
    payload = request.get_json(silent=True) or {}
    cart = load_cart()
    items = cart.get("items", [])

    if not items:
        return jsonify({"error": "Cart is empty"}), 400

    customer = payload.get("customer", {})
    address = payload.get("address", {})
    coupon = payload.get("coupon", "")

    subtotal = sum(item["price"] * item["quantity"] for item in items)
    discount = int(subtotal * 0.1) if coupon.strip().upper() == "FASHION10" else 0
    delivery_fee = 0 if subtotal >= 1999 else 49
    total = subtotal - discount + delivery_fee

    orders_data = load_orders()
    next_id = max((order["id"] for order in orders_data["orders"]), default=0) + 1

    order = {
        "id": next_id,
        "created_at": datetime.utcnow().isoformat() + "Z",
        "customer": customer,
        "address": address,
        "items": items,
        "summary": {
            "subtotal": subtotal,
            "discount": discount,
            "delivery_fee": delivery_fee,
            "total": total,
        },
        "coupon": coupon,
        "status": "placed",
    }

    orders_data["orders"].append(order)
    save_orders(orders_data)
    save_cart({"items": []})

    return jsonify(order), 201


@app.get("/api/orders")
def get_orders() -> Any:
    return jsonify(load_orders()["orders"])


@app.get("/api/orders/<int:order_id>")
def get_order(order_id: int) -> Any:
    orders = load_orders()["orders"]
    order = next((item for item in orders if item["id"] == order_id), None)
    if not order:
        return jsonify({"error": "Order not found"}), 404
    return jsonify(order)


if __name__ == "__main__":
    print("=" * 60)
    print("Flask backend starting at http://127.0.0.1:5000")
    print("=" * 60)
    app.run(host="0.0.0.0", port=5000, debug=True)
