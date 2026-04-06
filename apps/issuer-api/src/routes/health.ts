import { Router } from 'express';

import type { IssuerApiDependencies } from '../types';

export function createHealthRouter(deps: IssuerApiDependencies): Router {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const contractsConnected = await deps.checkConnection();
      const ipfsConnected = deps.isIPFSConnected();
      const status =
        contractsConnected.didRegistry &&
        contractsConnected.auditTrail &&
        contractsConnected.revocation &&
        ipfsConnected
          ? 'ok'
          : 'degraded';

      res.json({
        status,
        issuerDid: deps.issuerDid,
        network: deps.network,
        chainId: deps.chainId,
        contractsConnected,
        ipfsConnected,
        uptime: process.uptime()
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
