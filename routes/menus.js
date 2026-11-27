const express = require('express');
const { requireAuth } = require('../middleware');

const router = express.Router();

//Menus
const menus = [
  { id: 1, name: 'Espresso', category: 'Coffee', price: 25000, stock: 20 },
  { id: 2, name: 'Caramel Latte', category: 'Coffee', price: 35000, stock: 15 },
  { id: 3, name: 'Matcha Latte', category: 'Non-Coffee', price: 38000, stock: 12 },
  { id: 4, name: 'Chocolate Croissant', category: 'Pastry', price: 28000, stock: 10 },
  { id: 5, name: 'Iced Americano', category: 'Coffee', price: 28000, stock: 18 },
];

// 1. GET /menus - Return all menu items
router.get('/', (req, res) => {
  res.status(200).json(menus);
});

// 2. GET /menus/category{/:name} - Optional parameter (placed BEFORE /:id)
router.get('/category{/:name}', (req, res) => {
  const { name } = req.params;

  if (name) {
    const filtered = menus.filter(
      (item) => item.category.toLowerCase() === name.toLowerCase()
    );
    return res.status(200).json(filtered);
  }

  res.status(200).json(menus);
});

// 3. POST /menus - Create a new menu item
router.post('/', (req, res) => {
  const { name, category, price, stock } = req.body || {};

  if (!name || !category || price === undefined || stock === undefined) {
    return res.status(400).json({
      message: 'Please provide name, category, price, and stock',
    });
  } else {
    const newId = menus.length > 0 ? menus[menus.length - 1].id + 1 : 1;
    const newItem = {
      id: newId,
      name,
      category,
      price,
      stock,
    };

    menus.push(newItem);
    res.status(201).json(newItem);
  }
});

// 4. Grouped routes for /menus/:id
router
  .route('/:id')
  // GET /menus/:id - Get a single menu item by id
  .get(async (req, res) => {
    const id = Number(req.params.id);
    const item = menus.find((m) => m.id === id);

    if (!item) {
      const err = new Error('Menu item not found');
      err.status = 404;
      throw err;
    }

    res.status(200).json(item);
  })
  // PUT /menus/:id - Update a menu item by id
  .put(async (req, res) => {
    const id = Number(req.params.id);
    const item = menus.find((m) => m.id === id);

    if (!item) {
      const err = new Error('Menu item not found');
      err.status = 404;
      throw err;
    }

    const { name, category, price, stock } = req.body || {};

    if (!name || !category || price === undefined || stock === undefined) {
      return res.status(400).json({
        message: 'Please provide name, category, price, and stock',
      });
    } else {
      item.name = name;
      item.category = category;
      item.price = price;
      item.stock = stock;

      res.status(200).json(item);
    }
  })
  // DELETE /menus/:id - Delete a menu item by id (protected with requireAuth)
  .delete(requireAuth, async (req, res) => {
    const id = Number(req.params.id);
    const item = menus.find((m) => m.id === id);

    if (!item) {
      const err = new Error('Menu item not found');
      err.status = 404;
      throw err;
    }

    const index = menus.indexOf(item);
    menus.splice(index, 1);

    res.status(200).json({
      message: 'Menu item deleted',
      item,
    });
  });

module.exports = router;
