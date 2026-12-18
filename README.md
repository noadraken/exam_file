# Coffee Shop REST API (Express 5 + Prisma 6 + PostgreSQL)

- **Student Name:** Aung Aung Oo
- **Student NIM:** 20250040203
- **Theme:** Coffee Shop API (Menus, Customers, Orders)
- **Port:** 3000

## Architecture & Best Practices

- **Model (`prisma/schema.prisma`)**: `Menu`, `Customer`, `Order`, and `OrderItem` models with `@unique`, `@relation`, and `@@index` constraints, managed via Prisma migrations.
- **Query (`lib/prisma.js`, `routes/*`)**: Single shared `PrismaClient` with query logging, DB-level search & pagination (`where`, `skip`, `take`), and `include`/`select` to prevent N+1 queries.
- **Protect (`middleware.js`, `routes/*`)**: `zod` input validation, centralized error middleware mapping `ZodError` → `400`, Prisma `P2002`/`P2003` → `409`, `P2025` → `404`, and `prisma.$transaction` with atomic conditional stock updates so stock never drops below zero.

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` (if `.env` is not already present):
   ```bash
   cp .env.example .env
   ```
3. Start PostgreSQL via Docker:
   ```bash
   docker compose up -d
   ```
4. Run Prisma migrations and seed sample data:
   ```bash
   npx prisma migrate dev --name init
   npx prisma db seed
   ```
5. Start the server:
   ```bash
   npm run dev
   ```
   Or start normally:
   ```bash
   npm start
   ```

## Authentication

Protected routes (`DELETE /menus/:id`) require one of the following HTTP headers:

```text
Authorization: noa1234
```
(or `Authorization: Bearer secret123`)

---

## API Endpoints

### System
- `GET /` — Welcome message & API info
- `GET /health` — Health check & PostgreSQL connectivity (`200 OK`)

---

### 1. Menus (`/menus`)

#### `GET /menus`
Supports optional query params: `?q=latte&category=Coffee&page=1&limit=20`.
- **Response (`200`)**:
  ```json
  {
    "page": 1,
    "data": [
      { "id": 2, "name": "Caramel Latte", "category": "Coffee", "price": 35000, "stock": 15 }
    ]
  }
  ```

#### `GET /menus/category{/:name}`
Filter menus by category (case-insensitive), or omit `:name` for all menus.

#### `GET /menus/:id`
- **Response (`200` / `404`)**: Single menu object.

#### `POST /menus`
- **Request**:
  ```json
  {
    "name": "Vanilla Cold Brew",
    "category": "Coffee",
    "price": 32000,
    "stock": 10
  }
  ```
- **Response**: `201 Created` (`400` on invalid body, `409` on duplicate name).

#### `PUT /menus/:id`
- **Request**:
  ```json
  {
    "name": "Vanilla Cold Brew",
    "category": "Coffee",
    "price": 34000,
    "stock": 12
  }
  ```
- **Response**: `200 OK` (`400` invalid, `404` not found, `409` duplicate name).

#### `DELETE /menus/:id` *(Protected)*
- **Response**: `200 OK` (`401` unauthorized, `404` not found, `409` if referenced by an order).

---

### 2. Customers (`/customers`)

#### `GET /customers`
Supports optional query params: `?q=aung&page=1&limit=20`.
- **Response (`200`)**:
  ```json
  {
    "page": 1,
    "data": [
      { "id": 1, "name": "Aung Aung Oo", "email": "aung@example.com", "phone": "081234567890" }
    ]
  }
  ```

#### `GET /customers/:id`
Returns a single customer with their `orders` and `items`.

#### `GET /customers/:id/orders`
Returns all orders belonging to customer `:id` (indexed on `customerId`).

#### `POST /customers`
- **Request**:
  ```json
  {
    "name": "Dewi Lestari",
    "email": "dewi@example.com",
    "phone": "081355551234"
  }
  ```
- **Response**: `201 Created` (`400` on invalid email/body, `409` on duplicate email).

#### `PUT /customers/:id`
- **Request**:
  ```json
  {
    "name": "Dewi Lestari",
    "email": "dewi.lestari@example.com",
    "phone": "081355559999"
  }
  ```
- **Response**: `200 OK` (`400` invalid, `404` not found, `409` duplicate email).

#### `DELETE /customers/:id`
- **Response**: `200 OK` (`404` not found, `409` if customer has existing orders).

---

### 3. Orders (`/orders`)

#### `GET /orders`
Supports optional query params: `?status=PENDING&customerId=1&page=1&limit=20`. Loads `customer` and `items.menu` in a single query using `include`/`select`.
- **Response (`200`)**:
  ```json
  {
    "page": 1,
    "data": [
      {
        "id": 1,
        "customerId": 1,
        "status": "PENDING",
        "totalPrice": 85000,
        "customer": { "id": 1, "name": "Aung Aung Oo", "email": "aung@example.com" },
        "items": [
          {
            "id": 1,
            "menuId": 1,
            "quantity": 2,
            "unitPrice": 25000,
            "menu": { "id": 1, "name": "Espresso", "category": "Coffee", "price": 25000 }
          }
        ]
      }
    ]
  }
  ```

#### `GET /orders/:id`
Returns a single order with `customer` and `items` (`200` / `404`).

#### `POST /orders`
Creates an order and decrements each menu item's stock atomically inside `prisma.$transaction`. If any item is out of stock, the entire transaction rolls back and returns `409`.
- **Request**:
  ```json
  {
    "customerId": 1,
    "items": [
      { "menuId": 1, "quantity": 2 },
      { "menuId": 2, "quantity": 1 }
    ]
  }
  ```
- **Response**: `201 Created` (`400` invalid body, `404` customer/menu not found, `409` insufficient stock).

#### `PUT /orders/:id`
Updates the order status (`PENDING`, `PREPARING`, `COMPLETED`, `CANCELLED`). Setting status to `CANCELLED` atomically restores the stock of all ordered items in a `$transaction`.
- **Request**:
  ```json
  {
    "status": "COMPLETED"
  }
  ```
- **Response**: `200 OK` (`400` invalid status, `404` order not found, `409` if already cancelled).

#### `DELETE /orders/:id`
- **Response**: `200 OK` (`404` not found).
