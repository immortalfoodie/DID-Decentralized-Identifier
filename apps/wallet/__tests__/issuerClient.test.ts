import { hmac } from '@noble/hashes/hmac';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';

import { issueCredential, revokeCredential } from '../src/api/issuerClient';

describe('issuerClient', () => {
  beforeEach(() => {
    process.env.EXPO_PUBLIC_ISSUER_API_URL = 'http://localhost:4000';
    process.env.EXPO_PUBLIC_ISSUER_HMAC_SECRET = 'issuer-secret';
    (globalThis as Record<string, unknown>).EXPO_PUBLIC_ISSUER_API_URL = 'http://localhost:4000';
    (globalThis as Record<string, unknown>).EXPO_PUBLIC_ISSUER_HMAC_SECRET = 'issuer-secret';
  });

  it('sends issue request and parses payload', async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      json: async () => ({
        vcJwt: 'jwt-token',
        encryptedCid: 'bafy',
        credentialId: 'cred-1',
        statusListIndex: 1,
        issuedAt: '2024-01-01T00:00:00.000Z',
        credentialType: 'PANVC'
      })
    }));

    global.fetch = fetchMock as unknown as typeof fetch;

  const response = await issueCredential({ credentialType: 'PANVC' });

    expect(response.credentialId).toBe('cred-1');
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:4000/v1/credentials/issue',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('computes issuerAuth HMAC for revoke requests', async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      json: async () => ({
        revoked: true,
        credentialId: 'urn:uuid:cred-1',
        txHash: '0x123'
      })
    }));

    global.fetch = fetchMock as unknown as typeof fetch;

  await revokeCredential('urn:uuid:cred-1');

    const expectedAuth = bytesToHex(
      hmac(sha256, utf8ToBytes('issuer-secret'), utf8ToBytes('urn:uuid:cred-1'))
    );

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:4000/v1/credentials/revoke',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          credentialId: 'urn:uuid:cred-1',
          issuerAuth: expectedAuth
        })
      })
    );
  });
});
