import { generateDIDKeypair } from '../src/did';
import { decryptECIES, encryptECIES } from '../src/ecies';

describe('ECIES', () => {
  it('encrypts and decrypts data (roundtrip)', async () => {
    const recipient = generateDIDKeypair();
    const plaintext = new TextEncoder().encode('did-vault-sensitive-payload');

    const encrypted = await encryptECIES(recipient.publicKeyHex, plaintext);
    const decrypted = await decryptECIES(recipient.privateKeyHex, encrypted);

    expect(new TextDecoder().decode(decrypted)).toBe('did-vault-sensitive-payload');
  });

  it('throws when decrypting with the wrong private key', async () => {
    const recipient = generateDIDKeypair();
    const attacker = generateDIDKeypair();

    const encrypted = await encryptECIES(
      recipient.publicKeyHex,
      new TextEncoder().encode('private-data')
    );

    await expect(decryptECIES(attacker.privateKeyHex, encrypted)).rejects.toThrow(
      /authentication failed/i
    );
  });

  it('handles empty plaintext', async () => {
    const recipient = generateDIDKeypair();

    const encrypted = await encryptECIES(recipient.publicKeyHex, new Uint8Array(0));
    const decrypted = await decryptECIES(recipient.privateKeyHex, encrypted);

    expect(decrypted).toHaveLength(0);
  });

  it('handles 100KB plaintext payloads', async () => {
    const recipient = generateDIDKeypair();
    const plaintext = new Uint8Array(100 * 1024);
    for (let i = 0; i < plaintext.length; i += 1) {
      plaintext[i] = i % 251;
    }

    const encrypted = await encryptECIES(recipient.publicKeyHex, plaintext);
    const decrypted = await decryptECIES(recipient.privateKeyHex, encrypted);

    expect(Buffer.from(decrypted).equals(Buffer.from(plaintext))).toBe(true);
  });
});
