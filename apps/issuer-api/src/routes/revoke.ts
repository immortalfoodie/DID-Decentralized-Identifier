import { createHmac, timingSafeEqual } from 'node:crypto';

import { hashCredentialId, hashString } from '@did-vault/crypto';
import { Router } from 'express';

import type { IssuerApiDependencies } from '../types';
import { revokeRequestSchema } from '../validation';

function validateIssuerHmac(credentialId: string, issuerAuth: string, hmacSecret: string): boolean {
  const expected = createHmac('sha256', hmacSecret).update(credentialId).digest('hex');

  if (issuerAuth.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(Buffer.from(issuerAuth, 'hex'), Buffer.from(expected, 'hex'));
}

export function createRevokeRouter(deps: IssuerApiDependencies): Router {
  const router = Router();

  router.post('/', async (req, res, next) => {
    const parsed = revokeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        fieldErrors: parsed.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message
        }))
      });
      return;
    }

    const { credentialId, issuerAuth } = parsed.data;

    if (!validateIssuerHmac(credentialId, issuerAuth, deps.hmacSecret)) {
      res.status(401).json({
        error: 'Invalid issuerAuth signature',
        code: 'UNAUTHORIZED',
        field: 'issuerAuth'
      });
      return;
    }

    const status = deps.getStatus(credentialId);
    if (!status) {
      res.status(404).json({
        error: 'Credential status entry not found',
        code: 'STATUS_NOT_FOUND',
        field: 'credentialId'
      });
      return;
    }

    try {
      const revokeTx = await deps.revocationRegistry.revokeCredential(status.listId, status.index);
      if (revokeTx.wait) {
        await revokeTx.wait();
      }

      if (deps.recordTransaction) {
        try {
          const blockNumber = await deps.provider.getBlockNumber();
          await deps.recordTransaction({
            txType: 'revocation-registry',
            txHash: revokeTx.hash,
            credentialId,
            network: deps.network,
            chainId: deps.chainId,
            contract: 'RevocationRegistry',
            listId: status.listId,
            index: status.index,
            issuerDid: deps.issuerDid,
            blockNumber,
            recordedAt: new Date().toISOString()
          });
        } catch (recordError) {
          console.warn('[issuer-api:journal] failed to record revocation tx', recordError);
        }
      }

      const auditTx = await deps.auditTrail.logRevocation(
        hashCredentialId(credentialId),
        `0x${hashString(deps.issuerDid)}`
      );
      if (auditTx.wait) {
        await auditTx.wait();
      }

      if (deps.recordTransaction) {
        try {
          const blockNumber = await deps.provider.getBlockNumber();
          await deps.recordTransaction({
            txType: 'revocation-audit',
            txHash: auditTx.hash,
            credentialId,
            network: deps.network,
            chainId: deps.chainId,
            contract: 'AuditTrail',
            issuerDid: deps.issuerDid,
            blockNumber,
            recordedAt: new Date().toISOString()
          });
        } catch (recordError) {
          console.warn('[issuer-api:journal] failed to record revocation audit tx', recordError);
        }
      }

      res.json({
        revoked: true,
        credentialId,
        txHash: revokeTx.hash
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
