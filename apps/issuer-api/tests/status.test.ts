import request from 'supertest';

import { createApp } from '../src/app';
import { createTestContext } from './testContext';

describe('GET /v1/credentials/status/:listId/:index', () => {
  it('returns 400 for invalid listId', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).get('/v1/credentials/status/not-a-list/0');

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('INVALID_LIST_ID');
  });

  it('returns 400 for invalid index', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const listId = '0x1111111111111111111111111111111111111111111111111111111111111111';
    const response = await request(app).get(`/v1/credentials/status/${listId}/-1`);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('INVALID_INDEX');
  });

  it('returns revocation status false by default', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const listId = '0x1111111111111111111111111111111111111111111111111111111111111111';
    const response = await request(app).get(`/v1/credentials/status/${listId}/10`);

    expect(response.status).toBe(200);
    expect(response.body.revoked).toBe(false);
    expect(response.body.blockNumber).toBe(12345);
  });

  it('returns revocation status true when revoked', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const listId = '0x1111111111111111111111111111111111111111111111111111111111111111';
    context.revocationStore.revoked.add(`${listId}:5`);

    const response = await request(app).get(`/v1/credentials/status/${listId}/5`);

    expect(response.status).toBe(200);
    expect(response.body.revoked).toBe(true);
    expect(response.body.index).toBe(5);
  });
});
