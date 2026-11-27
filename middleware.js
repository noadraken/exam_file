// Logs the HTTP method and URL of every incoming request
function logger(req, res, next) {
  console.log(`${req.method} ${req.url}`);
  next();
}

// Checks for a valid Bearer token in the Authorization header
function requireAuth(req, res, next) {
  if (req.headers['authorization'] !== 'noa1234') {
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
function errorHandler(err, req, res, next) {
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
  });
}

module.exports = {
  logger,
  requireAuth,
  notFound,
  errorHandler,
};
