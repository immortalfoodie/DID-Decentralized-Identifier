import type { ZKProofPayload } from '@did-vault/vc-types';

import { verifyFullVC, verifyZKProof } from '../lib/vcVerifier';

function makeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'ES256K', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.signature`;
}

describe('vcVerifier', () => {
  it('returns valid: true for a valid JWT verification path', async () => {
    const jwt = makeJwt({
      iss: 'did:ethr:sepolia:0x1234567890123456789012345678901234567890',
      vc: {
        id: 'urn:uuid:123',
        credentialSubject: { id: 'did:ethr:sepolia:0xabcd' },
        credentialStatus: {
          statusListCredential:
            '0x1111111111111111111111111111111111111111111111111111111111111111',
          statusListIndex: '0'
        }
      }
    });

    const result = await verifyFullVC(jwt, {
      resolveIssuerDid: async () => Promise.resolve(),
      verifyJwtSignature: async () => Promise.resolve(),
      checkRevocation: async () => false
    });

    expect(result.valid).toBe(true);
    expect(result.revoked).toBe(false);
  });

  it('returns valid: false for tampered JWT signature', async () => {
    const jwt = makeJwt({
      iss: 'did:ethr:sepolia:0x1234567890123456789012345678901234567890',
      vc: {
        credentialSubject: { id: 'did:ethr:sepolia:0xabcd' },
        credentialStatus: {
          statusListCredential:
            '0x1111111111111111111111111111111111111111111111111111111111111111',
          statusListIndex: '0'
        }
      }
    });

    const result = await verifyFullVC(jwt, {
      resolveIssuerDid: async () => Promise.resolve(),
      verifyJwtSignature: async () => {
        throw new Error('Invalid signature');
      },
      checkRevocation: async () => false
    });

    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.includes('signature'))).toBe(true);
  });

  it('returns revoked: true and valid: false for revoked credentials', async () => {
    const jwt = makeJwt({
      iss: 'did:ethr:sepolia:0x1234567890123456789012345678901234567890',
      vc: {
        credentialStatus: {
          statusListCredential:
            '0x1111111111111111111111111111111111111111111111111111111111111111',
          statusListIndex: '10'
        }
      }
    });

    const result = await verifyFullVC(jwt, {
      resolveIssuerDid: async () => Promise.resolve(),
      verifyJwtSignature: async () => Promise.resolve(),
      checkRevocation: async () => true
    });

    expect(result.valid).toBe(false);
    expect(result.revoked).toBe(true);
  });

  it('fails closed when revocation check throws', async () => {
    const jwt = makeJwt({
      iss: 'did:ethr:sepolia:0x1234567890123456789012345678901234567890',
      vc: {
        credentialStatus: {
          statusListCredential:
            '0x1111111111111111111111111111111111111111111111111111111111111111',
          statusListIndex: '1'
        }
      }
    });

    const result = await verifyFullVC(jwt, {
      resolveIssuerDid: async () => Promise.resolve(),
      verifyJwtSignature: async () => Promise.resolve(),
      checkRevocation: async () => {
        throw new Error('Network failure');
      }
    });

    expect(result.valid).toBe(false);
    expect(result.revoked).toBe(true);
    expect(result.errors.some((error) => error.includes('fail closed'))).toBe(true);
  });

  it('returns valid: true for valid ZKP', async () => {
    const payload: ZKProofPayload = {
      circuitId: 'age-check',
      version: 1,
      proof: {
        pi_a: ['1', '2'],
        pi_b: [
          ['1', '2'],
          ['3', '4']
        ],
        pi_c: ['5', '6'],
        protocol: 'groth16',
        curve: 'bn128'
      },
      publicSignals: ['1000', '567648000']
    };

    const result = await verifyZKProof(payload, {
      loadVerificationKey: async () => ({ key: 'vkey' }),
      verifyGroth16: async () => true
    });

    expect(result.valid).toBe(true);
  });

  it('returns valid: false for tampered pi_a proof', async () => {
    const payload: ZKProofPayload = {
      circuitId: 'state-check',
      version: 1,
      proof: {
        pi_a: ['999', '2'],
        pi_b: [
          ['1', '2'],
          ['3', '4']
        ],
        pi_c: ['5', '6'],
        protocol: 'groth16',
        curve: 'bn128'
      },
      publicSignals: ['27']
    };

    const result = await verifyZKProof(payload, {
      loadVerificationKey: async () => ({ key: 'vkey' }),
      verifyGroth16: async () => false
    });

    expect(result.valid).toBe(false);
  });

  it('returns valid: false for unknown circuitId', async () => {
    const payload = {
      circuitId: 'unknown-circuit',
      version: 1,
      proof: {
        pi_a: ['1', '2'],
        pi_b: [
          ['1', '2'],
          ['3', '4']
        ],
        pi_c: ['5', '6'],
        protocol: 'groth16',
        curve: 'bn128'
      },
      publicSignals: ['1']
    } as unknown as ZKProofPayload;

    const result = await verifyZKProof(payload);

    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.includes('Unknown circuitId'))).toBe(true);
  });
});
