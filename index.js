require('dotenv/config');
const express = require('express');
const { prisma } = require('./lib/prisma');
const { logger, notFound, errorHandler } = require('./middleware');
const menusRouter = require('./routes/menus');
const customersRouter = require('./routes/customers');
const ordersRouter = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Request logger middleware
app.use(logger);

// 2. Built-in JSON body parser
app.use(express.json());

// 3. Welcome route
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to the Coffee Shop API (Prisma + PostgreSQL)',
    studentName: 'Aung Aung Oo',
    studentNim: '20250040203',
    theme: 'Coffee Shop Menu, Customers & Orders',
    resources: ['/menus', '/customers', '/orders'],
  });
});

// 4. Health check route (verifies DB connection with a safe tagged template query)
app.get('/health', async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.status(200).json({ status: 'ok', database: 'connected' });
});

// 5. Mount resource routers
app.use('/menus', menusRouter);
app.use('/customers', customersRouter);
app.use('/orders', ordersRouter);

// 6. Express 5 named wildcard route
app.get('/files/*path', (req, res) => {
  res.status(200).json({ path: req.params.path });
});

// 7. 404 handler for unknown routes
app.use(notFound);

// 8. Central error handler (must be last)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
