import { generateDIDKeypair } from '../src/did';
import {
  combineShares,
  decryptShareFromGuardian,
  encryptShareForGuardian,
  splitKey
} from '../src/shamir';

describe('Shamir key splitting', () => {
  it('splits and combines private key shares correctly', () => {
    const keypair = generateDIDKeypair();
    const shares = splitKey(keypair.privateKeyHex, 5, 3);
    const combined = combineShares([shares[0], shares[2], shares[4]]);

    expect(combined).toBe(keypair.privateKeyHex.toLowerCase());
  });

  it('validates threshold constraints', () => {
    const keypair = generateDIDKeypair();

    expect(() => splitKey(keypair.privateKeyHex, 5, 1)).toThrow(/at least 2/i);
    expect(() => splitKey(keypair.privateKeyHex, 3, 4)).toThrow(/cannot exceed/i);
    expect(() => splitKey(keypair.privateKeyHex, 11, 3)).toThrow(/cannot exceed 10/i);
  });

  it('encrypts and decrypts guardian shares via ECIES', async () => {
    const keypair = generateDIDKeypair();
    const guardian = generateDIDKeypair();
    const share = splitKey(keypair.privateKeyHex, 3, 2)[0];

    const encryptedShareHex = await encryptShareForGuardian(share, guardian.publicKeyHex);
    const decryptedShare = await decryptShareFromGuardian(
      encryptedShareHex,
      guardian.privateKeyHex
    );

    expect(decryptedShare).toBe(share);
  });
});
