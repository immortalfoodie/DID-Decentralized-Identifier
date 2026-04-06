import type { IssuerApiDependencies, TransactionLike } from './types';

import {
  extractPublicKeyHexFromDidDocument,
  issuerDid,
  resolveDidDocument,
  signCredentialJwt
} from './agent';
import { checkConnection, provider, auditTrail, revocationRegistry } from './contracts';
import { config } from './config';
import { isIPFSConnected, uploadToIPFS } from './ipfs';
import { assignStatus, getAllStatuses, getStatus, unassignStatus } from './statusList';
import { appendTransactionRecord, readTransactionRecords } from './transactionJournal';

function toTransactionLike(value: unknown): TransactionLike {
  if (
    typeof value === 'object' &&
    value !== null &&
    'hash' in value &&
    typeof (value as { hash: unknown }).hash === 'string'
  ) {
    const tx = value as { hash: string; wait?: () => Promise<unknown> };
    return {
      hash: tx.hash,
      wait: tx.wait
    };
  }

  throw new Error('Unexpected transaction response shape from ethers contract call.');
}

export function createDefaultDependencies(): IssuerApiDependencies {
  return {
    issuerDid,
    chainId: 11155111,
    network: 'sepolia',
    hmacSecret: config.ISSUER_PRIVATE_KEY,
    signCredentialJwt,
    resolveDidDocument,
    extractPublicKeyHexFromDidDocument,
    uploadToIPFS,
    assignStatus,
    getStatus,
    getAllStatuses,
    unassignStatus,
    auditTrail: {
      logIssuance: async (credentialIdHash: string, subjectDidHash: string) =>
        toTransactionLike(await auditTrail.logIssuance(credentialIdHash, subjectDidHash)),
      logRevocation: async (credentialIdHash: string, issuerDidHash: string) =>
        toTransactionLike(await auditTrail.logRevocation(credentialIdHash, issuerDidHash))
    },
    revocationRegistry: {
      revokeCredential: async (listId: string, index: number) =>
        toTransactionLike(await revocationRegistry.revokeCredential(listId, index)),
      isRevoked: async (listId: string, index: number) => revocationRegistry.isRevoked(listId, index)
    },
    provider: {
      getBlockNumber: async () => provider.getBlockNumber()
    },
    checkConnection,
    isIPFSConnected,
    recordTransaction: async (record) => appendTransactionRecord(record),
    listTransactions: async (limit) => readTransactionRecords(limit)
  };
}
