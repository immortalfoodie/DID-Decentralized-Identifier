type DecodedCredentialPayload = {
  vc?: {
    credentialSubject?: Record<string, unknown>;
    issuer?: string | { id?: string };
    issuanceDate?: string;
    expirationDate?: string;
    id?: string;
  };
  jti?: string;
};

function decodeBase64Url(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - (normalized.length % 4)) % 4);
  const atobFn = (globalThis as { atob?: (value: string) => string }).atob;
  if (!atobFn) {
    throw new Error('Base64 decoder is unavailable in current runtime.');
  }

  return atobFn(`${normalized}${padding}`);
}

export function decodeCredentialJwt(jwt: string): DecodedCredentialPayload {
  const parts = jwt.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed JWT.');
  }

  const payloadRaw = decodeBase64Url(parts[1]);
  return JSON.parse(payloadRaw) as DecodedCredentialPayload;
}
