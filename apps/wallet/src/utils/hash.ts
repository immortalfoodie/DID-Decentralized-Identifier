import { hmac } from '@noble/hashes/hmac';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';

export function sha256Hex(value: string): string {
  return bytesToHex(sha256(utf8ToBytes(value)));
}

export function hmacSha256Hex(secret: string, value: string): string {
  return bytesToHex(hmac(sha256, utf8ToBytes(secret), utf8ToBytes(value)));
}
