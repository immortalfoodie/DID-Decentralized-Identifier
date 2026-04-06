import { z } from 'zod';

export const DID_ETHR_REGEX = /^did:ethr:(sepolia:|polygon:|mainnet:)?0x[0-9a-fA-F]{40}$/;

const baseIssueSchema = z.object({
  subjectDid: z.string().regex(DID_ETHR_REGEX, 'subjectDid must be a valid did:ethr DID'),
  expirationDate: z.string().datetime().optional()
});

export const issueAadhaarSchema = baseIssueSchema.extend({
  credentialType: z.literal('AadhaarVC'),
  nameHash: z.string().regex(/^[0-9a-fA-F]{64}$/, 'nameHash must be a SHA-256 hex string'),
  dateOfBirth: z.number().int().nonnegative(),
  gender: z.enum(['M', 'F', 'T']),
  stateName: z.string().trim().min(1),
  stateCode: z.number().int().min(1).max(35),
  pincode: z.string().regex(/^\d{6}$/, 'pincode must be exactly 6 digits')
});

export const issuePANSchema = baseIssueSchema.extend({
  credentialType: z.literal('PANVC'),
  panHash: z.string().regex(/^[0-9a-fA-F]{64}$/, 'panHash must be a SHA-256 hex string'),
  fullName: z.string().trim().min(1),
  dob: z.number().int().nonnegative(),
  aadhaarLinked: z.boolean()
});

export const issueRequestSchema = z.discriminatedUnion('credentialType', [
  issueAadhaarSchema,
  issuePANSchema
]);

export const revokeRequestSchema = z.object({
  credentialId: z.string().trim().min(1),
  issuerAuth: z.string().regex(/^[0-9a-fA-F]{64}$/, 'issuerAuth must be a 64-character HMAC hex string')
});

const proofAgeSchema = z.object({
  circuitId: z.literal('age-check'),
  input: z.object({
    dateOfBirth: z.number().int().nonnegative(),
    currentDate: z.number().int().nonnegative(),
    minAgeSeconds: z.number().int().positive()
  })
});

const proofStateSchema = z.object({
  circuitId: z.literal('state-check'),
  input: z.object({
    stateCode: z.number().int().nonnegative(),
    allowedStateCode: z.number().int().nonnegative()
  })
});

const proofIncomeSchema = z.object({
  circuitId: z.literal('income-check'),
  input: z.object({
    annualIncome: z.number().int().nonnegative(),
    maxBracket: z.number().int().nonnegative()
  })
});

export const generateProofRequestSchema = z.discriminatedUnion('circuitId', [
  proofAgeSchema,
  proofStateSchema,
  proofIncomeSchema
]);

export type IssueRequest = z.infer<typeof issueRequestSchema>;
export type RevokeRequest = z.infer<typeof revokeRequestSchema>;
export type GenerateProofRequest = z.infer<typeof generateProofRequestSchema>;
