import { createCipheriv, createDecipheriv } from 'node:crypto';

import { secp256k1 } from '@noble/curves/secp256k1';
import { hkdf } from '@noble/hashes/hkdf';
import { sha256 } from '@noble/hashes/sha2';
import { concatBytes, hexToBytes, randomBytes } from '@noble/hashes/utils';

const ECIES_MIN_WIRE_LENGTH = 65 + 12 + 16;
const HKDF_SALT = new Uint8Array(32);
const HKDF_INFO = new TextEncoder().encode('did-vault-ecies-v1');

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

function randomPrivateKey(): Uint8Array {
  const utils = secp256k1.utils as {
    randomPrivateKey?: () => Uint8Array;
    randomSecretKey?: () => Uint8Array;
  };

  if (utils.randomPrivateKey) {
    return utils.randomPrivateKey();
  }

  if (utils.randomSecretKey) {
    return utils.randomSecretKey();
  }

  throw new Error('secp256k1 random private key generation is not available.');
}

function deriveAesKey(sharedSecret: Uint8Array): Uint8Array {
  const secretMaterial = sharedSecret.length > 32 ? sharedSecret.slice(1) : sharedSecret;
  return hkdf(sha256, secretMaterial, HKDF_SALT, HKDF_INFO, 32);
}

export async function encryptECIES(
  recipientPublicKeyHex: string,
  plaintext: Uint8Array
): Promise<Uint8Array> {
  if (!(plaintext instanceof Uint8Array)) {
    throw new Error('Plaintext must be a Uint8Array.');
  }

  const recipientPublicKey = parseHex(recipientPublicKeyHex, 'Recipient public key');
  if (recipientPublicKey.length !== 33 && recipientPublicKey.length !== 65) {
    throw new Error('Recipient public key must be a valid secp256k1 compressed or uncompressed key.');
  }

  const ephemeralPrivateKey = randomPrivateKey();
  const ephemeralPublicKey = secp256k1.getPublicKey(ephemeralPrivateKey, false);

  const sharedSecret = secp256k1.getSharedSecret(ephemeralPrivateKey, recipientPublicKey, false);
  const aesKey = deriveAesKey(sharedSecret);

  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(aesKey), Buffer.from(iv));
  const ciphertext = Buffer.concat([cipher.update(Buffer.from(plaintext)), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return concatBytes(ephemeralPublicKey, iv, new Uint8Array(authTag), new Uint8Array(ciphertext));
}

export async function decryptECIES(
  privateKeyHex: string,
  ciphertext: Uint8Array
): Promise<Uint8Array> {
  if (!(ciphertext instanceof Uint8Array)) {
    throw new Error('Ciphertext must be a Uint8Array.');
  }

  if (ciphertext.length < ECIES_MIN_WIRE_LENGTH) {
    throw new Error(
      `Ciphertext is too short. Minimum length is ${ECIES_MIN_WIRE_LENGTH} bytes, got ${ciphertext.length}.`
    );
  }

  const privateKey = parseHex(privateKeyHex, 'Private key');
  if (privateKey.length !== 32) {
    throw new Error('Private key must be 32 bytes (64 hex chars).');
  }

  const ephemeralPublicKey = ciphertext.slice(0, 65);
  if (ephemeralPublicKey[0] !== 0x04) {
    throw new Error('Invalid ECIES wire format: ephemeral public key must be uncompressed (0x04 prefix).');
  }

  const iv = ciphertext.slice(65, 77);
  const authTag = ciphertext.slice(77, 93);
  const encryptedPayload = ciphertext.slice(93);

  const sharedSecret = secp256k1.getSharedSecret(privateKey, ephemeralPublicKey, false);
  const aesKey = deriveAesKey(sharedSecret);

  try {
    const decipher = createDecipheriv('aes-256-gcm', Buffer.from(aesKey), Buffer.from(iv));
    decipher.setAuthTag(Buffer.from(authTag));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(encryptedPayload)),
      decipher.final()
    ]);
    return new Uint8Array(plaintext);
  } catch {
    throw new Error('Failed to decrypt ECIES payload: authentication failed.');
  }
}
