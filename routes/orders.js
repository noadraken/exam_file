const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { HttpError } = require('../lib/httpError');

const router = express.Router();

const IdParam = z.coerce.number().int().positive();

const CreateOrderInput = z.object({
  customerId: z.number().int().positive(),
  items: z
    .array(
      z.object({
        menuId: z.number().int().positive(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1, 'Order must contain at least one item'),
});

const UpdateOrderInput = z.object({
  status: z.enum(['PENDING', 'PREPARING', 'COMPLETED', 'CANCELLED']),
});

const orderInclude = {
  customer: {
    select: { id: true, name: true, email: true },
  },
  items: {
    include: {
      menu: {
        select: { id: true, name: true, category: true, price: true },
      },
    },
  },
};

// 1. GET /orders - List orders with related customer and menu items in one query (no N+1)
router.get('/', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const take = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

  const where = {};
  if (typeof req.query.status === 'string' && req.query.status.trim()) {
    where.status = req.query.status.trim().toUpperCase();
  }
  if (req.query.customerId !== undefined) {
    where.customerId = IdParam.parse(req.query.customerId);
  }

  const orders = await prisma.order.findMany({
    where,
    include: orderInclude,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * take,
    take,
  });

  res.status(200).json({ page, data: orders });
});

// 2. POST /orders - Create an order and atomically decrement each menu's stock in a $transaction
router.post('/', async (req, res) => {
  const { customerId, items } = CreateOrderInput.parse(req.body);

  // Merge duplicate menuIds in the same order request so stock checks are exact
  const mergedQuantities = new Map();
  for (const item of items) {
    mergedQuantities.set(item.menuId, (mergedQuantities.get(item.menuId) || 0) + item.quantity);
  }

  const order = await prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      throw new HttpError(404, `Customer ${customerId} not found`);
    }

    const orderItemsData = [];
    let totalPrice = 0;

    for (const [menuId, quantity] of mergedQuantities.entries()) {
      const menu = await tx.menu.findUnique({ where: { id: menuId } });
      if (!menu) {
        throw new HttpError(404, `Menu item ${menuId} not found`);
      }

      // Check and decrement stock in one atomic statement so stock never goes below 0
      const { count } = await tx.menu.updateMany({
        where: { id: menuId, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });

      if (count === 0) {
        throw new HttpError(409, `Insufficient stock for ${menu.name}`);
      }

      totalPrice += menu.price * quantity;
      orderItemsData.push({
        menuId,
        quantity,
        unitPrice: menu.price,
      });
    }

    return tx.order.create({
      data: {
        customerId,
        status: 'PENDING',
        totalPrice,
        items: {
          create: orderItemsData,
        },
      },
      include: orderInclude,
    });
  });

  res.status(201).json(order);
});

// 3. Grouped routes for /orders/:id
router
  .route('/:id')
  // GET /orders/:id - Get a single order with customer and items
  .get(async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const order = await prisma.order.findUnique({
      where: { id },
      include: orderInclude,
    });

    if (!order) {
      throw new HttpError(404, 'Order not found');
    }

    res.status(200).json(order);
  })
  // PUT /orders/:id - Update order status (restores menu stock atomically if cancelled)
  .put(async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const { status } = UpdateOrderInput.parse(req.body);

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!existing) {
        throw new HttpError(404, 'Order not found');
      }

      if (existing.status === 'CANCELLED') {
        throw new HttpError(409, 'Cancelled orders cannot be modified');
      }

      // If cancelling an active order, restore stock for all items in the same transaction
      if (status === 'CANCELLED') {
        for (const item of existing.items) {
          await tx.menu.update({
            where: { id: item.menuId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id },
        data: { status },
        include: orderInclude,
      });
    });

    res.status(200).json(updated);
  })
  // DELETE /orders/:id - Delete an order
  .delete(async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const deleted = await prisma.order.delete({ where: { id } });

    res.status(200).json({
      message: 'Order deleted',
      order: deleted,
    });
  });

module.exports = router;
