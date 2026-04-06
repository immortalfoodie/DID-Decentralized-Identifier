import type { W3CVerifiableCredential } from '@did-vault/vc-types';

import type { StatusAssignment } from './statusList';

export type TransactionLike = {
  hash: string;
  wait?: () => Promise<unknown>;
};

export type ConnectionStatus = {
  didRegistry: boolean;
  auditTrail: boolean;
  revocation: boolean;
};

export type TransactionRecord = {
  txType: 'issuance-audit' | 'revocation-registry' | 'revocation-audit';
  txHash: string;
  credentialId: string;
  network: string;
  chainId: number;
  contract: 'AuditTrail' | 'RevocationRegistry';
  listId?: string;
  index?: number;
  subjectDid?: string;
  issuerDid?: string;
  blockNumber?: number;
  recordedAt: string;
};

export interface IssuerApiDependencies {
  issuerDid: string;
  chainId: number;
  network: string;
  hmacSecret: string;
  signCredentialJwt: (credential: W3CVerifiableCredential) => Promise<string>;
  resolveDidDocument: (did: string) => Promise<Record<string, unknown>>;
  extractPublicKeyHexFromDidDocument: (didDocument: Record<string, unknown>) => string;
  uploadToIPFS: (data: Uint8Array) => Promise<string>;
  assignStatus: (credentialId: string) => StatusAssignment;
  getStatus: (credentialId: string) => StatusAssignment | undefined;
  getAllStatuses: () => Array<{ credentialId: string; listId: string; index: number }>;
  unassignStatus: (credentialId: string) => void;
  auditTrail: {
    logIssuance: (credentialIdHash: string, subjectDidHash: string) => Promise<TransactionLike>;
    logRevocation: (credentialIdHash: string, issuerDidHash: string) => Promise<TransactionLike>;
  };
  revocationRegistry: {
    revokeCredential: (listId: string, index: number) => Promise<TransactionLike>;
    isRevoked: (listId: string, index: number) => Promise<boolean>;
  };
  provider: {
    getBlockNumber: () => Promise<number>;
  };
  checkConnection: () => Promise<ConnectionStatus>;
  isIPFSConnected: () => boolean;
  recordTransaction?: (record: TransactionRecord) => Promise<void>;
  listTransactions?: (limit: number) => Promise<TransactionRecord[]>;
}
