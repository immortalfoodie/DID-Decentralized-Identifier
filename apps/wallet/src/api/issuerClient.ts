import { hmac } from '@noble/hashes/hmac';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';
import type { RevocationStatus, ZKProofPayload } from '@did-vault/vc-types';

export class IssuerApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type IssueResponse = {
  vcJwt: string;
  encryptedCid: string;
  credentialId: string;
  statusListIndex: number;
  issuedAt: string;
  credentialType: 'AadhaarVC' | 'PANVC';
};

type RevokeResponse = {
  revoked: boolean;
  credentialId: string;
  txHash: string;
};

type GenerateProofRequest =
  | {
      circuitId: 'age-check';
      input: {
        dateOfBirth: number;
        currentDate: number;
        minAgeSeconds: number;
      };
    }
  | {
      circuitId: 'state-check';
      input: {
        stateCode: number;
        allowedStateCode: number;
      };
    }
  | {
      circuitId: 'income-check';
      input: {
        annualIncome: number;
        maxBracket: number;
      };
    };

type GenerateProofResponse = {
  payload: ZKProofPayload;
  generatedAt: string;
};

export type DIDDocument = Record<string, unknown>;

function readEnv(name: string): string | undefined {
  const processValue =
    typeof process !== 'undefined' && process.env ? process.env[name] : undefined;

  if (typeof processValue === 'string' && processValue.trim().length > 0) {
    return processValue;
  }

  const globalValue = (globalThis as Record<string, unknown>)[name];
  if (typeof globalValue === 'string' && globalValue.trim().length > 0) {
    return globalValue;
  }

  return undefined;
}

function getBaseUrl(): string {
  const baseUrl = readEnv('EXPO_PUBLIC_ISSUER_API_URL');
  if (!baseUrl) {
    throw new Error('Missing EXPO_PUBLIC_ISSUER_API_URL.');
  }

  return baseUrl;
}

function getIssuerHmacSecret(): string {
  const issuerHmacSecret = readEnv('EXPO_PUBLIC_ISSUER_HMAC_SECRET');
  if (!issuerHmacSecret || issuerHmacSecret.trim().length === 0) {
    throw new Error('Missing EXPO_PUBLIC_ISSUER_HMAC_SECRET required for revoke requests.');
  }

  return issuerHmacSecret;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as Record<string, unknown>;

  if (!response.ok) {
    throw new IssuerApiError(
      typeof payload.error === 'string' ? payload.error : 'Issuer API request failed.',
      response.status,
      typeof payload.code === 'string' ? payload.code : 'UNKNOWN'
    );
  }

  return payload as T;
}

export async function issueCredential(params: Record<string, unknown>): Promise<IssueResponse> {
  const response = await fetch(`${getBaseUrl()}/v1/credentials/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  return parseResponse<IssueResponse>(response);
}

export async function revokeCredential(credentialId: string): Promise<RevokeResponse> {
  const issuerHmacSecret = getIssuerHmacSecret();

  const issuerAuth = bytesToHex(
    hmac(sha256, utf8ToBytes(issuerHmacSecret), utf8ToBytes(credentialId))
  );

  const response = await fetch(`${getBaseUrl()}/v1/credentials/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      credentialId,
      issuerAuth
    })
  });

  return parseResponse<RevokeResponse>(response);
}

export async function getCredentialStatus(listId: string, index: number): Promise<RevocationStatus> {
  const response = await fetch(`${getBaseUrl()}/v1/credentials/status/${listId}/${index}`);
  return parseResponse<RevocationStatus>(response);
}

export async function resolveDID(did: string): Promise<DIDDocument> {
  const encodedDid = encodeURIComponent(did);
  const response = await fetch(`${getBaseUrl()}/v1/did/${encodedDid}`);
  return parseResponse<DIDDocument>(response);
}

export async function generateZkProof(
  request: GenerateProofRequest
): Promise<GenerateProofResponse> {
  const response = await fetch(`${getBaseUrl()}/v1/proofs/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });

  return parseResponse<GenerateProofResponse>(response);
}
