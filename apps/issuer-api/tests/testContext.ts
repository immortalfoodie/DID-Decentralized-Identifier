import { generateDIDKeypair } from '@did-vault/crypto';

import type { IssuerApiDependencies, TransactionLike, TransactionRecord } from '../src/types';

type Counters = {
  issuanceLogs: number;
  revocationLogs: number;
  revokeCalls: number;
  statusCalls: number;
};

type RevocationStore = {
  revoked: Set<string>;
};

export type TestContext = {
  deps: IssuerApiDependencies;
  subjectDid: string;
  counters: Counters;
  revocationStore: RevocationStore;
  transactionJournal: TransactionRecord[];
};

function tx(hash: string): TransactionLike {
  return {
    hash,
    wait: async () => Promise.resolve()
  };
}

export function createTestContext(
  overrides: Partial<IssuerApiDependencies> = {}
): TestContext {
  const keypair = generateDIDKeypair();
  const counters: Counters = {
    issuanceLogs: 0,
    revocationLogs: 0,
    revokeCalls: 0,
    statusCalls: 0
  };

  const statusMap = new Map<string, { listId: string; index: number }>();
  let nextIndex = 0;

  const revocationStore: RevocationStore = {
    revoked: new Set<string>()
  };

  const transactionJournal: TransactionRecord[] = [];

  const deps: IssuerApiDependencies = {
    issuerDid: 'did:ethr:sepolia:0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    chainId: 11155111,
    network: 'sepolia',
    hmacSecret: 'issuer-secret',
    signCredentialJwt: async () => 'eyJhbGciOiJFUzI1NksifQ.eyJ2YyI6e319.signature',
    resolveDidDocument: async () => ({
      verificationMethod: [{ publicKeyHex: keypair.publicKeyHex }]
    }),
    extractPublicKeyHexFromDidDocument: (didDocument) => {
      const methods = didDocument.verificationMethod;
      if (!Array.isArray(methods) || methods.length === 0) {
        throw new Error('No verification method');
      }

      const first = methods[0] as { publicKeyHex?: string };
      if (!first.publicKeyHex) {
        throw new Error('No public key hex');
      }

      return first.publicKeyHex;
    },
    uploadToIPFS: async () => 'bafybeigdyrztx4testcid',
    assignStatus: (credentialId) => {
      const existing = statusMap.get(credentialId);
      if (existing) {
        return existing;
      }

      const assigned = {
        listId: '0x1111111111111111111111111111111111111111111111111111111111111111',
        index: nextIndex
      };

      statusMap.set(credentialId, assigned);
      nextIndex += 1;
      return assigned;
    },
    getStatus: (credentialId) => statusMap.get(credentialId),
    getAllStatuses: () =>
      Array.from(statusMap.entries()).map(([credentialId, value]) => ({
        credentialId,
        listId: value.listId,
        index: value.index
      })),
    unassignStatus: (credentialId) => {
      statusMap.delete(credentialId);
    },
    auditTrail: {
      logIssuance: async () => {
        counters.issuanceLogs += 1;
        return tx('0xissuancetx');
      },
      logRevocation: async () => {
        counters.revocationLogs += 1;
        return tx('0xrevocationtx');
      }
    },
    revocationRegistry: {
      revokeCredential: async (listId, index) => {
        counters.revokeCalls += 1;
        revocationStore.revoked.add(`${listId}:${index}`);
        return tx('0xrevokecredtx');
      },
      isRevoked: async (listId, index) => {
        counters.statusCalls += 1;
        return revocationStore.revoked.has(`${listId}:${index}`);
      }
    },
    provider: {
      getBlockNumber: async () => 12345
    },
    checkConnection: async () => ({ didRegistry: true, auditTrail: true, revocation: true }),
    isIPFSConnected: () => true,
    recordTransaction: async (record) => {
      transactionJournal.push(record);
    },
    listTransactions: async (limit) => transactionJournal.slice(-limit).reverse()
  };

  return {
    deps: {
      ...deps,
      ...overrides
    },
    subjectDid: keypair.did,
    counters,
    revocationStore,
    transactionJournal
  };
}
