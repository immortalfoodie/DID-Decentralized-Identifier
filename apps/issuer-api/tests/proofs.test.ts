import request from 'supertest';

import { createApp } from '../src/app';
import { createTestContext } from './testContext';

jest.mock('@did-vault/circuits', () => ({
  generateAgeProof: jest.fn(async () => ({
    circuitId: 'age-check',
    version: 1,
    proof: {
      pi_a: ['1', '2', '3'],
      pi_b: [
        ['1', '2'],
        ['3', '4']
      ],
      pi_c: ['5', '6', '7'],
      protocol: 'groth16',
      curve: 'bn128'
    },
    publicSignals: ['1', '2']
  })),
  generateStateProof: jest.fn(async () => ({
    circuitId: 'state-check',
    version: 1,
    proof: {
      pi_a: ['1', '2', '3'],
      pi_b: [
        ['1', '2'],
        ['3', '4']
      ],
      pi_c: ['5', '6', '7'],
      protocol: 'groth16',
      curve: 'bn128'
    },
    publicSignals: ['27']
  })),
  generateIncomeProof: jest.fn(async () => ({
    circuitId: 'income-check',
    version: 1,
    proof: {
      pi_a: ['1', '2', '3'],
      pi_b: [
        ['1', '2'],
        ['3', '4']
      ],
      pi_c: ['5', '6', '7'],
      protocol: 'groth16',
      curve: 'bn128'
    },
    publicSignals: ['500000', '700000']
  }))
}));

describe('POST /v1/proofs/generate', () => {
  it('generates age proof payload', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/proofs/generate').send({
      circuitId: 'age-check',
      input: {
        dateOfBirth: 631152000,
        currentDate: 1700000000,
        minAgeSeconds: 18 * 365 * 24 * 60 * 60
      }
    });

    expect(response.status).toBe(200);
    expect(response.body.payload.circuitId).toBe('age-check');
    expect(typeof response.body.generatedAt).toBe('string');
  });

  it('returns 400 for invalid proof request payload', async () => {
    const context = createTestContext();
    const app = createApp(context.deps);

    const response = await request(app).post('/v1/proofs/generate').send({
      circuitId: 'age-check',
      input: {
        dateOfBirth: -10,
        currentDate: 1700000000,
        minAgeSeconds: 0
      }
    });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
  });
});
