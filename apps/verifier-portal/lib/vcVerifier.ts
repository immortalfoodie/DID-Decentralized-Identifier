import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { Resolver } from 'did-resolver';
import { getResolver as getEthrResolver } from 'ethr-did-resolver';
import { Contract, JsonRpcProvider } from 'ethers';
import { groth16 } from 'snarkjs';

import type { ZKProofPayload } from '@did-vault/vc-types';

type CredentialStatus = {
  statusListCredential?: string;
  statusListIndex?: string;
};

type DecodedJwtPayload = {
  iss?: string;
  exp?: number;
  nbf?: number;
  jti?: string;
  vc?: {
    id?: string;
    issuer?: string | { id: string };
    issuanceDate?: string;
    expirationDate?: string;
    credentialSubject?: Record<string, unknown>;
    credentialStatus?: CredentialStatus;
  };
};

export type VerificationResult = {
  valid: boolean;
  claims: Record<string, unknown> | null;
  issuerDid: string | null;
  issuedAt?: string;
  expiresAt?: string;
  credentialId?: string;
  revoked: boolean;
  errors: string[];
};

export type ZKVerificationResult = {
  valid: boolean;
  circuitId: string;
  publicSignals: string[];
  humanReadableClaim: string;
  errors: string[];
};

type FullVCDeps = {
  decodeJwtPayload: (vcJwt: string) => DecodedJwtPayload;
  resolveIssuerDid: (issuerDid: string) => Promise<void>;
  verifyJwtSignature: (vcJwt: string) => Promise<void>;
  checkRevocation: (status: CredentialStatus | undefined) => Promise<boolean>;
};

type ZKDeps = {
  loadVerificationKey: (circuitId: ZKProofPayload['circuitId']) => Promise<unknown>;
  verifyGroth16: (vkey: unknown, publicSignals: string[], proof: ZKProofPayload['proof']) => Promise<boolean>;
};

const REVOCATION_ABI = ['function isRevoked(bytes32 listId, uint32 index) view returns (bool)'];

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(`${normalized}${padding}`, 'base64').toString('utf8');
}

function decodeJwtPayload(vcJwt: string): DecodedJwtPayload {
  const parts = vcJwt.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed JWT. Expected 3 dot-separated segments.');
  }

  const payloadJson = base64UrlDecode(parts[1]);
  return JSON.parse(payloadJson) as DecodedJwtPayload;
}

function getResolver(): Resolver {
  const rpcUrl = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL;
  const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? '11155111');

  return new Resolver(
    getEthrResolver({
      networks: [
        {
          name: 'sepolia',
          chainId,
          rpcUrl
        }
      ]
    })
  );
}

async function resolveIssuerDid(issuerDid: string): Promise<void> {
  const resolver = getResolver();
  const didResolution = await resolver.resolve(issuerDid);

  if (!didResolution.didDocument) {
    throw new Error(`Unable to resolve issuer DID: ${issuerDid}`);
  }
}

async function verifyJwtSignature(vcJwt: string): Promise<void> {
  const { verifyCredential } = await import('did-jwt-vc');
  const resolver = getResolver();
  await verifyCredential(vcJwt, resolver);
}

function ensureBytes32(value: string, label: string): string {
  if (!/^0x[0-9a-fA-F]{64}$/.test(value)) {
    throw new Error(`${label} must be a bytes32 hex string.`);
  }
  return value;
}

async function checkRevocation(status: CredentialStatus | undefined): Promise<boolean> {
  if (!status || !status.statusListCredential || !status.statusListIndex) {
    throw new Error('Credential status information is missing.');
  }

  const rpcUrl = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL;
  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_REVOCATION_REGISTRY;
  if (!rpcUrl || !contractAddress) {
    throw new Error(
      'Missing NEXT_PUBLIC_SEPOLIA_RPC_URL or NEXT_PUBLIC_CONTRACT_REVOCATION_REGISTRY for revocation checks.'
    );
  }

  const listId = ensureBytes32(status.statusListCredential, 'statusListCredential');
  const index = Number(status.statusListIndex);
  if (!Number.isInteger(index) || index < 0) {
    throw new Error('statusListIndex must be a non-negative integer.');
  }

  const provider = new JsonRpcProvider(rpcUrl);
  const registry = new Contract(contractAddress, REVOCATION_ABI, provider);
  return registry.isRevoked(listId, index) as Promise<boolean>;
}

const defaultFullVCDeps: FullVCDeps = {
  decodeJwtPayload,
  resolveIssuerDid,
  verifyJwtSignature,
  checkRevocation
};

function getIssuerDid(decoded: DecodedJwtPayload): string | null {
  const vcIssuer = decoded.vc?.issuer;
  if (typeof vcIssuer === 'string') {
    return vcIssuer;
  }

  if (vcIssuer && typeof vcIssuer.id === 'string') {
    return vcIssuer.id;
  }

  if (typeof decoded.iss === 'string') {
    return decoded.iss;
  }

  return null;
}

export async function verifyFullVC(
  vcJwt: string,
  depsOverride: Partial<FullVCDeps> = {}
): Promise<VerificationResult> {
  const deps = { ...defaultFullVCDeps, ...depsOverride };
  const errors: string[] = [];

  let decoded: DecodedJwtPayload | null = null;
  let issuerDid: string | null = null;
  let signatureValid = false;
  let revoked = true;

  try {
    decoded = deps.decodeJwtPayload(vcJwt);
    issuerDid = getIssuerDid(decoded);

    if (!issuerDid) {
      errors.push('Issuer DID could not be extracted from credential JWT.');
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown JWT decode error';
    errors.push(`Failed to decode credential JWT: ${message}`);
  }

  if (issuerDid) {
    try {
      await deps.resolveIssuerDid(issuerDid);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown DID resolution error';
      errors.push(`Issuer DID resolution failed: ${message}`);
    }
  }

  try {
    await deps.verifyJwtSignature(vcJwt);
    signatureValid = true;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown signature verification error';
    errors.push(`Credential signature verification failed: ${message}`);
  }

  try {
    revoked = await deps.checkRevocation(decoded?.vc?.credentialStatus);
  } catch (error) {
    revoked = true;
    const message = error instanceof Error ? error.message : 'Unknown revocation error';
    errors.push(`Revocation check failed (fail closed): ${message}`);
  }

  const valid = signatureValid && !revoked;

  return {
    valid,
    claims: decoded?.vc?.credentialSubject ?? null,
    issuerDid,
    issuedAt: decoded?.vc?.issuanceDate ?? (decoded?.nbf ? new Date(decoded.nbf * 1000).toISOString() : undefined),
    expiresAt: decoded?.vc?.expirationDate ?? (decoded?.exp ? new Date(decoded.exp * 1000).toISOString() : undefined),
    credentialId: decoded?.vc?.id ?? decoded?.jti,
    revoked,
    errors
  };
}

async function loadVerificationKey(circuitId: ZKProofPayload['circuitId']): Promise<unknown> {
  const filePath = path.resolve(process.cwd(), 'lib', 'vkeys', `${circuitId}.vkey.json`);

  try {
    const file = await readFile(filePath, 'utf8');
    return JSON.parse(file) as unknown;
  } catch {
    throw new Error(
      `Missing verification key at ${filePath}. Run \"cd packages/circuits && bash scripts/build.sh\" and copy vkey files into apps/verifier-portal/lib/vkeys/.`
    );
  }
}

async function verifyGroth16(
  vkey: unknown,
  publicSignals: string[],
  proof: ZKProofPayload['proof']
): Promise<boolean> {
  return groth16.verify(vkey, publicSignals, proof);
}

const defaultZKDeps: ZKDeps = {
  loadVerificationKey,
  verifyGroth16
};

function humanReadableClaim(circuitId: ZKProofPayload['circuitId'], publicSignals: string[]): string {
  switch (circuitId) {
    case 'age-check':
      return `Subject satisfies age threshold with minAgeSeconds=${publicSignals[1] ?? 'unknown'}.`;
    case 'state-check':
      return `Subject belongs to allowed state code ${publicSignals[0] ?? 'unknown'}.`;
    case 'income-check':
      return `Subject annual income is within max bracket ${publicSignals[0] ?? 'unknown'}.`;
    default:
      return 'Unknown proof claim.';
  }
}

export async function verifyZKProof(
  payload: ZKProofPayload,
  depsOverride: Partial<ZKDeps> = {}
): Promise<ZKVerificationResult> {
  const deps = { ...defaultZKDeps, ...depsOverride };
  const errors: string[] = [];

  if (!['age-check', 'state-check', 'income-check'].includes(payload.circuitId)) {
    return {
      valid: false,
      circuitId: payload.circuitId,
      publicSignals: payload.publicSignals,
      humanReadableClaim: 'Unknown circuit id.',
      errors: ['Unknown circuitId. Supported: age-check, state-check, income-check.']
    };
  }

  const vkey = await deps.loadVerificationKey(payload.circuitId);

  let valid = false;
  try {
    valid = await deps.verifyGroth16(vkey, payload.publicSignals, payload.proof);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown Groth16 verify error';
    errors.push(`Groth16 verification failed: ${message}`);
  }

  return {
    valid,
    circuitId: payload.circuitId,
    publicSignals: payload.publicSignals,
    humanReadableClaim: humanReadableClaim(payload.circuitId, payload.publicSignals),
    errors
  };
}
