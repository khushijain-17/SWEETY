function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request.' });
  }
  // Do not leak internal details for unexpected errors.
  res.status(status).json({ error: status >= 500 ? 'Something went wrong.' : err.message });
}

module.exports = errorHandler;
