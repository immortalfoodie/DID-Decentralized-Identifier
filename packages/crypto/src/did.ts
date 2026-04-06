import { secp256k1 } from '@noble/curves/secp256k1';
import { sha256 } from '@noble/hashes/sha2';
import { keccak_256 } from '@noble/hashes/sha3';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils';

const DID_ETHR_REGEX = /^did:ethr:(sepolia:|polygon:|mainnet:)?0x[0-9a-fA-F]{40}$/;

function normalizeHex(hex: string): string {
  return hex.startsWith('0x') ? hex.slice(2) : hex;
}

function parsePrivateKey(privateKeyHex: string): Uint8Array {
  const normalized = normalizeHex(privateKeyHex);
  if (!/^[0-9a-fA-F]{64}$/.test(normalized)) {
    throw new Error('Private key must be a 64-character hex string.');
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

export function generateDIDKeypair(): {
  privateKeyHex: string;
  publicKeyHex: string;
  did: string;
  address: string;
} {
  const privateKey = randomPrivateKey();
  const publicKey = secp256k1.getPublicKey(privateKey, false);

  const addressHash = keccak_256(publicKey.slice(1));
  const addressBytes = addressHash.slice(addressHash.length - 20);
  const address = `0x${bytesToHex(addressBytes)}`;
  const did = `did:ethr:sepolia:${address}`;

  return {
    privateKeyHex: bytesToHex(privateKey),
    publicKeyHex: bytesToHex(publicKey),
    did,
    address
  };
}

export function publicKeyFromPrivate(privateKeyHex: string): string {
  const privateKey = parsePrivateKey(privateKeyHex);
  const publicKey = secp256k1.getPublicKey(privateKey, false);
  return bytesToHex(publicKey);
}

export function addressFromDID(did: string): string {
  if (!DID_ETHR_REGEX.test(did)) {
    throw new Error('Invalid DID format. Expected did:ethr:(network:)0x{40-hex}.');
  }

  const match = did.match(/0x[0-9a-fA-F]{40}$/);
  if (!match) {
    throw new Error('DID does not contain a valid Ethereum address.');
  }

  return match[0].toLowerCase();
}

export function hashCredentialId(credentialId: string): string {
  const digest = sha256(utf8ToBytes(credentialId));
  return `0x${bytesToHex(digest)}`;
}

export function hashString(input: string): string {
  const digest = sha256(utf8ToBytes(input));
  return bytesToHex(digest);
}
