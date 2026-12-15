function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  res.status(404);
  next(error);
}

function errorHandler(error, _req, res, _next) {
  const status = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  const response = { success: false, message: error.message || "Internal server error" };
  if (process.env.NODE_ENV !== "production") response.stack = error.stack;
  res.status(status).json(response);
}

module.exports = { notFound, errorHandler };
