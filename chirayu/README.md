# E-Commerce App (HTML/CSS/JS + Flask)

## Project Structure

- `frontend/` - Static web frontend (`index.html`, `styles.css`, `app.js`)
- `backend/` - Flask API and JSON data storage

## Backend Setup

1. Open terminal in `backend/`
2. Create virtual environment:
   - `python -m venv .venv`
   - `.venv\Scripts\activate`
3. Install dependencies:
   - `pip install -r requirements.txt`
4. Run server:
   - `python app.py`

Backend runs at: `http://127.0.0.1:5000`

## Frontend Setup

Open `frontend/index.html` in your browser.

The frontend calls API at `http://127.0.0.1:5000/api`.

## Included API Endpoints

- `GET /api/test`
- `GET /api/products`
- `GET /api/products/<id>`
- `GET /api/categories`
- `GET /api/cart`
- `POST /api/cart`
- `PUT /api/cart/item`
- `DELETE /api/cart/item`
- `DELETE /api/cart`
- `POST /api/orders`
- `GET /api/orders`
- `GET /api/orders/<id>`

## Coupon

- Use `FASHION10` for 10% discount.
