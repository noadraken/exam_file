const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { HttpError } = require('../lib/httpError');
const { requireAuth } = require('../middleware');

const router = express.Router();

const IdParam = z.coerce.number().int().positive();

const MenuInput = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  category: z.string().trim().min(1, 'Category is required'),
  price: z.number().int().positive('Price must be a positive integer'),
  stock: z.number().int().min(0, 'Stock cannot be negative').default(1),
});

// 1. GET /menus - List menus with search (?q=), category (?category=), and pagination (?page=)
router.get('/', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const take = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

  const where = {};
  if (q) {
    where.name = { contains: q, mode: 'insensitive' };
  }
  if (category) {
    where.category = { equals: category, mode: 'insensitive' };
  }

  const menus = await prisma.menu.findMany({
    where,
    orderBy: { name: 'asc' },
    skip: (page - 1) * take,
    take,
  });

  res.status(200).json({ page, data: menus });
});

// 2. GET /menus/category{/:name} - Optional parameter (placed BEFORE /:id)
router.get('/category{/:name}', async (req, res) => {
  const { name } = req.params;

  const menus = await prisma.menu.findMany({
    where: name
      ? { category: { equals: name, mode: 'insensitive' } }
      : undefined,
    orderBy: { name: 'asc' },
  });

  res.status(200).json({ data: menus });
});

// 3. POST /menus - Create a new menu item
router.post('/', async (req, res) => {
  const data = MenuInput.parse(req.body);
  const menu = await prisma.menu.create({ data });
  res.status(201).json(menu);
});

// 4. Grouped routes for /menus/:id
router
  .route('/:id')
  // GET /menus/:id - Get a single menu item by id
  .get(async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const menu = await prisma.menu.findUnique({ where: { id } });

    if (!menu) {
      throw new HttpError(404, 'Menu item not found');
    }

    res.status(200).json(menu);
  })
  // PUT /menus/:id - Update a menu item by id
  .put(async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const data = MenuInput.parse(req.body);

    const updated = await prisma.menu.update({
      where: { id },
      data,
    });

    res.status(200).json(updated);
  })
  // DELETE /menus/:id - Delete a menu item by id (protected with requireAuth)
  .delete(requireAuth, async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const deleted = await prisma.menu.delete({ where: { id } });

    res.status(200).json({
      message: 'Menu item deleted',
      item: deleted,
    });
  });

module.exports = router;
