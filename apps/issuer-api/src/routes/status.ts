import { Router } from 'express';

import type { IssuerApiDependencies } from '../types';

const BYTES32_REGEX = /^0x[0-9a-fA-F]{64}$/;

export function createStatusRouter(deps: IssuerApiDependencies): Router {
  const router = Router();

  router.get('/:listId/:index', async (req, res, next) => {
    const { listId, index } = req.params;

    if (!BYTES32_REGEX.test(listId)) {
      res.status(400).json({
        error: 'Invalid listId format',
        code: 'INVALID_LIST_ID',
        field: 'listId'
      });
      return;
    }

    const parsedIndex = Number(index);
    if (!Number.isInteger(parsedIndex) || parsedIndex < 0) {
      res.status(400).json({
        error: 'index must be a non-negative integer',
        code: 'INVALID_INDEX',
        field: 'index'
      });
      return;
    }

    try {
      const revoked = await deps.revocationRegistry.isRevoked(listId, parsedIndex);
      const blockNumber = await deps.provider.getBlockNumber();

      res.json({
        revoked,
        listId,
        index: parsedIndex,
        checkedAt: Date.now(),
        blockNumber
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
