import { Router } from 'express';

import type { IssuerApiDependencies } from '../types';

export function createTransactionsRouter(deps: IssuerApiDependencies): Router {
  const router = Router();

  router.get('/', async (req, res, next) => {
    if (!deps.listTransactions) {
      res.status(501).json({
        error: 'Transaction journaling is not configured for this runtime.',
        code: 'JOURNAL_UNAVAILABLE'
      });
      return;
    }

    const limitRaw = String(req.query.limit ?? '100');
    const limitParsed = Number(limitRaw);
    const limit = Number.isInteger(limitParsed) && limitParsed > 0 ? Math.min(limitParsed, 500) : 100;

    try {
      const records = await deps.listTransactions(limit);
      res.json({
        records,
        count: records.length,
        limit
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
