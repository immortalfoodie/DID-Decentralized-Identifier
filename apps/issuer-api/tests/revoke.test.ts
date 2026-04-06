import { createHmac } from 'node:crypto';

import request from 'supertest';

import { createApp } from '../src/app';
import { createTestContext } from './testContext';

describe('POST /v1/credentials/revoke', () => {
  function hmac(credentialId: string, secret: string): string {
    return createHmac('sha256', secret).update(credentialId).digest('hex');
  }

  it('returns 401 when issuerAuth is invalid', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/revoke').send({
      credentialId: 'cred-1',
      issuerAuth: '0'.repeat(64)
    });

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('UNAUTHORIZED');
  });

  it('returns 404 when status entry is not found', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/credentials/revoke').send({
      credentialId: 'cred-missing',
      issuerAuth: hmac('cred-missing', context.deps.hmacSecret)
    });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe('STATUS_NOT_FOUND');
  });

  it('revokes credential and returns tx hash', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    context.deps.assignStatus('cred-2');

    const response = await request(app).post('/v1/credentials/revoke').send({
      credentialId: 'cred-2',
      issuerAuth: hmac('cred-2', context.deps.hmacSecret)
    });

    expect(response.status).toBe(200);
    expect(response.body.revoked).toBe(true);
    expect(response.body.txHash).toBe('0xrevokecredtx');
    expect(context.counters.revokeCalls).toBe(1);
    expect(context.counters.revocationLogs).toBe(1);
    expect(context.transactionJournal).toHaveLength(2);
    expect(context.transactionJournal[0].txType).toBe('revocation-registry');
    expect(context.transactionJournal[1].txType).toBe('revocation-audit');
  });

  it('handles revocation contract errors', async () => {
    const context = createTestContext({
      revocationRegistry: {
        revokeCredential: async () => {
          throw new Error('revoke failed');
        },
        isRevoked: async () => false
      }
    });
    const app = createApp(context.deps);

    context.deps.assignStatus('cred-3');

    const response = await request(app).post('/v1/credentials/revoke').send({
      credentialId: 'cred-3',
      issuerAuth: hmac('cred-3', context.deps.hmacSecret)
    });

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INTERNAL_ERROR');
  });
});
