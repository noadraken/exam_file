# Coffee Shop Menu REST API

- **Student Name:** Aung Aung Oo
- **Student NIM:** 20250040203
- **Theme:** Coffee Shop Menu
- **Port:** 3000

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
   Or start normally:
   ```bash
   npm start
   ```

## Authentication

Protected routes (`DELETE /menus/:id`) require the following HTTP header:

```
Authorization: Bearer secret123
```

## API Routes (9 Routes)

1. `GET /` — Welcome message with student details and API theme
2. `GET /menus` — Get all coffee shop menu items
3. `GET /menus/category` — Get all menu items (optional `:name` omitted)
4. `GET /menus/category/:name` — Filter menu items by category (case-insensitive)
5. `POST /menus` — Create a new menu item (`name`, `category`, `price`, `stock`)
6. `GET /menus/:id` — Get a single menu item by `id`
7. `PUT /menus/:id` — Update a menu item by `id`
8. `DELETE /menus/:id` — Delete a menu item by `id` (requires `Authorization: Bearer secret123`)
9. `GET /files/*path` — Wildcard route returning `{ path: [...] }`
