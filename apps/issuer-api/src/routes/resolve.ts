import { Router } from 'express';

import type { IssuerApiDependencies } from '../types';
import { DID_ETHR_REGEX } from '../validation';

export function createResolveRouter(deps: IssuerApiDependencies): Router {
  const router = Router();

  router.get('/:did', async (req, res, next) => {
    const did = decodeURIComponent(req.params.did);
    if (!DID_ETHR_REGEX.test(did)) {
      res.status(400).json({
        error: 'Invalid DID format',
        code: 'INVALID_DID',
        field: 'did'
      });
      return;
    }

    try {
      const didDocument = await deps.resolveDidDocument(did);
      res.json(didDocument);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
