export function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || err.status || 500;
  const payload = {
    error: err.message || 'Internal server error',
  };
  if (err.details) {
    payload.details = err.details;
  }
  if (status >= 500) {
    console.error('[ErrorHandler]', err);
  }
  res.status(status).json(payload);
}
