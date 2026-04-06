import { hexToBytes } from '@noble/hashes/utils';
import { createAgent } from '@veramo/core';
import { CredentialPlugin } from '@veramo/credential-w3c';
import { DIDManager, MemoryDIDStore } from '@veramo/did-manager';
import { EthrDIDProvider } from '@veramo/did-provider-ethr';
import { DIDResolverPlugin } from '@veramo/did-resolver';
import { KeyManager, MemoryKeyStore, MemoryPrivateKeyStore } from '@veramo/key-manager';
import { KeyManagementSystem } from '@veramo/kms-local';
import { ES256KSigner } from 'did-jwt';
import { createVerifiableCredentialJwt } from 'did-jwt-vc';
import type { CredentialPayload } from 'did-jwt-vc';
import { Resolver } from 'did-resolver';
import { getResolver as getEthrResolver } from 'ethr-did-resolver';
import { Wallet } from 'ethers';

import type { W3CVerifiableCredential } from '@did-vault/vc-types';

import { config } from './config';

type ResolveDidResult = {
  didDocument?: Record<string, unknown>;
};

type ResolverAgent = {
  resolveDid: (args: { didUrl: string }) => Promise<ResolveDidResult>;
};

function ensureHexPrefix(value: string): string {
  return value.startsWith('0x') ? value : `0x${value}`;
}

function stripHexPrefix(value: string): string {
  return value.startsWith('0x') ? value.slice(2) : value;
}

function base64UrlToBuffer(value: string): Buffer {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const paddingLength = (4 - (base64.length % 4)) % 4;
  return Buffer.from(`${base64}${'='.repeat(paddingLength)}`, 'base64');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const keyManager = new KeyManager({
  store: new MemoryKeyStore(),
  kms: {
    local: new KeyManagementSystem(new MemoryPrivateKeyStore())
  }
});

const didManager = new DIDManager({
  store: new MemoryDIDStore(),
  defaultProvider: 'did:ethr:sepolia',
  providers: {
    'did:ethr:sepolia': new EthrDIDProvider({
      defaultKms: 'local',
      network: 'sepolia',
      rpcUrl: config.SEPOLIA_RPC_URL
    })
  }
});

const resolver = new Resolver(
  getEthrResolver({
    networks: [
      {
        name: 'sepolia',
        chainId: 11155111,
        rpcUrl: config.SEPOLIA_RPC_URL
      }
    ]
  })
);

export const agent = createAgent({
  plugins: [keyManager, didManager, new CredentialPlugin([]), new DIDResolverPlugin({ resolver })]
}) as unknown as ResolverAgent;

const issuerWallet = new Wallet(ensureHexPrefix(config.ISSUER_PRIVATE_KEY));
const issuerDid = config.ISSUER_DID ?? `did:ethr:sepolia:${issuerWallet.address.toLowerCase()}`;

const signer = ES256KSigner(hexToBytes(stripHexPrefix(config.ISSUER_PRIVATE_KEY)), true);

export async function signCredentialJwt(credential: W3CVerifiableCredential): Promise<string> {
  const payload: CredentialPayload = {
    '@context': credential['@context'],
    id: credential.id,
    type: credential.type,
    issuer: issuerDid,
    issuanceDate: credential.issuanceDate,
    expirationDate: credential.expirationDate,
    credentialSubject: credential.credentialSubject,
    credentialStatus: credential.credentialStatus
  };

  return createVerifiableCredentialJwt(payload, {
    did: issuerDid,
    signer,
    alg: 'ES256K'
  });
}

export async function resolveDidDocument(did: string): Promise<Record<string, unknown>> {
  const resolution = await agent.resolveDid({ didUrl: did });

  if (!resolution.didDocument) {
    throw new Error(`Unable to resolve DID document for ${did}.`);
  }

  return resolution.didDocument;
}

export function extractPublicKeyHexFromDidDocument(didDocument: Record<string, unknown>): string {
  const verificationMethods = didDocument.verificationMethod;
  if (!Array.isArray(verificationMethods)) {
    throw new Error('DID document does not contain verification methods.');
  }

  for (const method of verificationMethods) {
    if (!isRecord(method)) {
      continue;
    }

    const publicKeyHex = method.publicKeyHex;
    if (typeof publicKeyHex === 'string' && publicKeyHex.length > 0) {
      return stripHexPrefix(publicKeyHex);
    }

    const jwk = method.publicKeyJwk;
    if (isRecord(jwk) && typeof jwk.x === 'string' && typeof jwk.y === 'string') {
      const x = base64UrlToBuffer(jwk.x);
      const y = base64UrlToBuffer(jwk.y);
      return Buffer.concat([Buffer.from([0x04]), x, y]).toString('hex');
    }
  }

  throw new Error('No usable secp256k1 public key was found in DID document.');
}

export { issuerDid };
