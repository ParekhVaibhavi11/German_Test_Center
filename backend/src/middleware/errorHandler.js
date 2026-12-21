import multer from 'multer';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, _next) {
  let status = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';

  if (err instanceof multer.MulterError) {
    status = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'File exceeds the maximum allowed size';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Too many files uploaded in a single request';
    } else {
      message = err.message || 'File upload error';
    }
  } else if (err?.code === '23505') {
    status = 409;
    message = 'Resource already exists';
  }

  if (status >= 500) {
    logger.error('unhandled_error', {
      requestId: req?.id,
      status,
      error: err.message,
      stack: env.isProduction ? undefined : err.stack,
    });
    if (env.isProduction) {
      message = 'Internal server error';
    }
  }

  const payload = { error: message };
  if (err.details && (status < 500 || !env.isProduction)) {
    payload.details = err.details;
  }

  res.status(status).json(payload);
}
