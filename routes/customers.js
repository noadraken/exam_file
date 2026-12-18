const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { HttpError } = require('../lib/httpError');

const router = express.Router();

const IdParam = z.coerce.number().int().positive();

const CustomerInput = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().min(6).max(20).nullable().optional(),
});

// 1. GET /customers - List customers with search (?q=) and pagination (?page=)
router.get('/', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const take = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  const customers = await prisma.customer.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
          ],
        }
      : undefined,
    orderBy: { name: 'asc' },
    skip: (page - 1) * take,
    take,
  });

  res.status(200).json({ page, data: customers });
});

// 2. POST /customers - Register a new customer
router.post('/', async (req, res) => {
  const data = CustomerInput.parse(req.body);
  const customer = await prisma.customer.create({ data });
  res.status(201).json(customer);
});

// 3. GET /customers/:id/orders - List orders for a specific customer (uses @@index([customerId]))
router.get('/:id/orders', async (req, res) => {
  const customerId = IdParam.parse(req.params.id);

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) {
    throw new HttpError(404, 'Customer not found');
  }

  const orders = await prisma.order.findMany({
    where: { customerId },
    include: {
      items: {
        include: {
          menu: { select: { id: true, name: true, category: true, price: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.status(200).json({ customerId, data: orders });
});

// 4. Grouped routes for /customers/:id
router
  .route('/:id')
  // GET /customers/:id - Get a single customer with their orders
  .get(async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        orders: {
          include: {
            items: {
              include: {
                menu: { select: { id: true, name: true, price: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!customer) {
      throw new HttpError(404, 'Customer not found');
    }

    res.status(200).json(customer);
  })
  // PUT /customers/:id - Update a customer by id
  .put(async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const data = CustomerInput.parse(req.body);

    const updated = await prisma.customer.update({
      where: { id },
      data,
    });

    res.status(200).json(updated);
  })
  // DELETE /customers/:id - Delete a customer by id
  .delete(async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const deleted = await prisma.customer.delete({ where: { id } });

    res.status(200).json({
      message: 'Customer deleted',
      customer: deleted,
    });
  });

module.exports = router;
