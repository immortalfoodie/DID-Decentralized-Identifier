import secrets from 'secrets.js-grempe';

import { bytesToHex, hexToBytes } from '@noble/hashes/utils';

import { decryptECIES, encryptECIES } from './ecies';

function normalizeHex(hex: string): string {
  return hex.startsWith('0x') ? hex.slice(2) : hex;
}

function parseHex(hex: string, label: string): Uint8Array {
  const normalized = normalizeHex(hex);
  if (normalized.length === 0 || normalized.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(normalized)) {
    throw new Error(`${label} must be a non-empty even-length hex string.`);
  }
  return hexToBytes(normalized);
}

export function splitKey(privateKeyHex: string, totalShares: number, threshold: number): string[] {
  const normalizedPrivateKey = normalizeHex(privateKeyHex);

  if (!/^[0-9a-fA-F]{64}$/.test(normalizedPrivateKey)) {
    throw new Error('Private key must be a 64-character hex string.');
  }

  if (threshold < 2) {
    throw new Error('Threshold must be at least 2.');
  }

  if (threshold > totalShares) {
    throw new Error('Threshold cannot exceed total shares.');
  }

  if (totalShares > 10) {
    throw new Error('Total shares cannot exceed 10.');
  }

  if (totalShares < 2) {
    throw new Error('Total shares must be at least 2.');
  }

  const shares = secrets.share(normalizedPrivateKey, totalShares, threshold);
  if (!Array.isArray(shares) || shares.length !== totalShares) {
    throw new Error('Failed to split key into shares.');
  }

  return shares;
}

export function combineShares(shares: string[]): string {
  if (!Array.isArray(shares) || shares.length < 2) {
    throw new Error('At least two shares are required to combine.');
  }

  const combined = secrets.combine(shares);
  const normalized = normalizeHex(combined);

  if (!/^[0-9a-fA-F]{64}$/.test(normalized)) {
    throw new Error('Recovered key is invalid. Expected a 64-character hex string.');
  }

  return normalized.toLowerCase();
}

export async function encryptShareForGuardian(
  share: string,
  guardianPublicKeyHex: string
): Promise<string> {
  const plaintext = new TextEncoder().encode(share);
  const encrypted = await encryptECIES(guardianPublicKeyHex, plaintext);
  return bytesToHex(encrypted);
}

export async function decryptShareFromGuardian(
  encryptedShareHex: string,
  myPrivateKeyHex: string
): Promise<string> {
  const encryptedShare = parseHex(encryptedShareHex, 'Encrypted share');
  const plaintext = await decryptECIES(myPrivateKeyHex, encryptedShare);
  return new TextDecoder().decode(plaintext);
}
