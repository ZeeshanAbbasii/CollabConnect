function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;

  const payload = {
    message: err.message || 'Server error',
  };

  if (process.env.NODE_ENV !== 'production') {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}

module.exports = errorHandler;
