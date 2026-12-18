const { z } = require('zod');
const { Prisma } = require('@prisma/client');

// Map Prisma known error codes to HTTP status codes
const PRISMA_STATUS = {
  P2002: 409, // Unique constraint failed
  P2025: 404, // Record not found
  P2003: 409, // Foreign key constraint failed
};

// Logs the HTTP method and URL of every incoming request
function logger(req, res, next) {
  console.log(`${req.method} ${req.url}`);
  next();
}

// Checks for a valid token in the Authorization header
function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (authHeader !== 'noa1234' && authHeader !== 'Bearer secret123') {
    const err = new Error('Unauthorized: Invalid or missing token');
    err.status = 401;
    return next(err);
  }
  next();
}

// Catches any request that did not match a route
function notFound(req, res, next) {
  const err = new Error('Route not found');
  err.status = 404;
  next(err);
}

// Central error handler (must have 4 parameters)
// Express 5 forwards rejected promises from async routes here automatically
function errorHandler(err, req, res, next) {
  if (err instanceof z.ZodError) {
    return res.status(400).json({ errors: err.issues });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError && PRISMA_STATUS[err.code]) {
    return res.status(PRISMA_STATUS[err.code]).json({
      error: err.code,
      message:
        err.code === 'P2002'
          ? 'Conflict: A record with that unique value already exists'
          : err.code === 'P2025'
            ? 'Resource not found'
            : 'Conflict: Related record constraint failed',
    });
  }

  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}

module.exports = {
  logger,
  requireAuth,
  notFound,
  errorHandler,
};
