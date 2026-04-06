import request from 'supertest';

import { createApp } from '../src/app';
import { createTestContext } from './testContext';

describe('GET /health', () => {
  it('returns healthy structure when all checks pass', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.contractsConnected).toEqual({
      didRegistry: true,
      auditTrail: true,
      revocation: true
    });
    expect(response.body.ipfsConnected).toBe(true);
  });

  it('returns degraded when contracts are partially disconnected', async () => {
    const context = createTestContext({
      checkConnection: async () => ({ didRegistry: true, auditTrail: false, revocation: true })
    });
    const app = createApp(context.deps);

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('degraded');
  });

  it('contains required fields', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status');
    expect(response.body).toHaveProperty('issuerDid');
    expect(response.body).toHaveProperty('network');
    expect(response.body).toHaveProperty('chainId');
    expect(response.body).toHaveProperty('contractsConnected');
    expect(response.body).toHaveProperty('ipfsConnected');
    expect(response.body).toHaveProperty('uptime');
  });
});
