import {
  addressFromDID,
  generateDIDKeypair,
  hashCredentialId,
  hashString,
  publicKeyFromPrivate
} from '../src/did';

describe('DID utilities', () => {
  it('generates well-formed DID keypairs', () => {
    const keypair = generateDIDKeypair();

    expect(keypair.privateKeyHex).toMatch(/^[0-9a-f]{64}$/i);
    expect(keypair.publicKeyHex).toMatch(/^04[0-9a-f]{128}$/i);
    expect(keypair.address).toMatch(/^0x[0-9a-f]{40}$/i);
    expect(keypair.did).toMatch(/^did:ethr:sepolia:0x[0-9a-f]{40}$/i);
  });

  it('derives deterministic public keys from private key', () => {
    const keypair = generateDIDKeypair();

    const pub1 = publicKeyFromPrivate(keypair.privateKeyHex);
    const pub2 = publicKeyFromPrivate(keypair.privateKeyHex);

    expect(pub1).toBe(pub2);
    expect(pub1).toBe(keypair.publicKeyHex);
  });

  it('parses address from valid DID and rejects invalid DID', () => {
    const keypair = generateDIDKeypair();

    expect(addressFromDID(keypair.did)).toBe(keypair.address.toLowerCase());
    expect(() => addressFromDID('did:ethr:sepolia:not-an-address')).toThrow(/invalid did/i);
  });

  it('hashes credential IDs in 0x-prefixed SHA-256 format', () => {
    const hash = hashCredentialId('urn:uuid:1234');

    expect(hash).toMatch(/^0x[0-9a-f]{64}$/i);
  });

  it('hashes arbitrary strings in SHA-256 hex format', () => {
    const hash = hashString('did-vault');

    expect(hash).toMatch(/^[0-9a-f]{64}$/i);
  });
});
