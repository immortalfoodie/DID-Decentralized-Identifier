import { z } from 'zod';

const requiredString = z.string().trim().min(1);
const optionalString = z
  .string()
  .optional()
  .transform((value) => (value && value.trim().length > 0 ? value.trim() : undefined));

const envSchema = z.object({
  SEPOLIA_RPC_URL: requiredString,
  ISSUER_PRIVATE_KEY: requiredString,
  PORT: z.coerce.number().int().positive(),
  CONTRACT_DID_REGISTRY: requiredString,
  CONTRACT_AUDIT_TRAIL: requiredString,
  CONTRACT_REVOCATION_REGISTRY: requiredString,
  PINATA_API_KEY: requiredString,
  PINATA_SECRET_KEY: requiredString,
  PINATA_GATEWAY: optionalString,
  ISSUER_DID: optionalString
});

export type AppConfig = {
  SEPOLIA_RPC_URL: string;
  ISSUER_PRIVATE_KEY: string;
  PORT: number;
  CONTRACT_DID_REGISTRY: string;
  CONTRACT_AUDIT_TRAIL: string;
  CONTRACT_REVOCATION_REGISTRY: string;
  PINATA_API_KEY: string;
  PINATA_SECRET_KEY: string;
  PINATA_GATEWAY?: string;
  ISSUER_DID?: string;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const config = parsed.data;

  if (!config.PINATA_GATEWAY) {
    console.warn('Optional env var PINATA_GATEWAY is not set. Gateway URLs will use ipfs:// CIDs.');
  }

  if (!config.ISSUER_DID) {
    console.warn('Optional env var ISSUER_DID is not set. Issuer DID will be derived from ISSUER_PRIVATE_KEY.');
  }

  return config;
}

export const config = loadConfig();
