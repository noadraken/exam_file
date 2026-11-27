const express = require('express');
const { logger, notFound, errorHandler } = require('./middleware');
const menusRouter = require('./routes/menus');

const app = express();
const PORT = 3000;

// 1. Request logger middleware
app.use(logger);

// 2. Built-in JSON body parser
app.use(express.json());

// 3. Welcome route
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to the Coffee Shop Menu API',
    studentName: 'Aung Aung Oo',
    studentNim: '20250040203',
    theme: 'Coffee Shop Menu',
  });
});

// 4. Mount menus router
app.use('/menus', menusRouter);

// 5. Express 5 named wildcard route
app.get('/files/*path', (req, res) => {
  res.status(200).json({ path: req.params.path });
});

// 6. 404 handler for unknown routes
app.use(notFound);

// 7. Central error handler (must be last)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
