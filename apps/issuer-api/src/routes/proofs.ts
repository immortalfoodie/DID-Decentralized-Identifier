import {
  generateAgeProof,
  generateIncomeProof,
  generateStateProof
} from '@did-vault/circuits';
import type { ZKProofPayload } from '@did-vault/vc-types';
import { Router } from 'express';

import { generateProofRequestSchema, type GenerateProofRequest } from '../validation';

async function generateProof(payload: GenerateProofRequest): Promise<ZKProofPayload> {
  switch (payload.circuitId) {
    case 'age-check':
      return generateAgeProof(
        payload.input.dateOfBirth,
        payload.input.currentDate,
        payload.input.minAgeSeconds
      );
    case 'state-check':
      return generateStateProof(payload.input.stateCode, payload.input.allowedStateCode);
    case 'income-check':
      return generateIncomeProof(payload.input.annualIncome, payload.input.maxBracket);
    default:
      throw new Error('Unsupported circuit id.');
  }
}

export function createProofsRouter(): Router {
  const router = Router();

  router.post('/generate', async (req, res, next) => {
    const parsed = generateProofRequestSchema.safeParse(req.body);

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

    try {
      const payload = await generateProof(parsed.data);
      res.json({
        payload,
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
