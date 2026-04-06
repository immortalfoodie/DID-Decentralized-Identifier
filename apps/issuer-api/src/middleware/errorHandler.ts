import type { ErrorRequestHandler } from 'express';

import { HttpError } from '../errors';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error('[issuer-api:error]', err);

  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      ...(err.field ? { field: err.field } : {})
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Unexpected server error';

  res.status(500).json({
    error: message,
    code: 'INTERNAL_ERROR'
  });
};
