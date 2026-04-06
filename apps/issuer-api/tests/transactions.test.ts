import request from 'supertest';

import { createApp } from '../src/app';
import { createTestContext } from './testContext';

describe('GET /v1/transactions', () => {
  it('returns recorded transaction journal entries', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    await context.deps.recordTransaction?.({
      txType: 'issuance-audit',
      txHash: '0xaaa',
      credentialId: 'urn:uuid:test-a',
      network: 'sepolia',
      chainId: 11155111,
      contract: 'AuditTrail',
      recordedAt: new Date().toISOString()
    });

    await context.deps.recordTransaction?.({
      txType: 'revocation-registry',
      txHash: '0xbbb',
      credentialId: 'urn:uuid:test-b',
      network: 'sepolia',
      chainId: 11155111,
      contract: 'RevocationRegistry',
      listId: '0x1111111111111111111111111111111111111111111111111111111111111111',
      index: 1,
      recordedAt: new Date().toISOString()
    });

    const response = await request(app).get('/v1/transactions?limit=10');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(response.body.records[0].txHash).toBe('0xbbb');
    expect(response.body.records[1].txHash).toBe('0xaaa');
  });

  it('bounds invalid limit to default', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).get('/v1/transactions?limit=abc');

    expect(response.status).toBe(200);
    expect(response.body.limit).toBe(100);
    expect(Array.isArray(response.body.records)).toBe(true);
  });
});
