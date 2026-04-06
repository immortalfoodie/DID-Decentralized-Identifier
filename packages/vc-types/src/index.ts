export interface W3CVerifiableCredential {
  '@context': string[];
  id?: string;
  type: string[];
  issuer: string | { id: string; name?: string };
  issuanceDate: string;
  expirationDate?: string;
  credentialSubject: CredentialSubject;
  credentialStatus?: CredentialStatus;
  proof?: CredentialProof;
}

export interface CredentialSubject {
  id: string;
  [key: string]: unknown;
}

export interface AadhaarCredentialSubject extends CredentialSubject {
  nameHash: string;
  dateOfBirth: number;
  gender: 'M' | 'F' | 'T';
  stateName: string;
  stateCode: number;
  pincode: string;
}

export interface PANCredentialSubject extends CredentialSubject {
  panHash: string;
  fullName: string;
  dob: number;
  aadhaarLinked: boolean;
}

export interface CredentialStatus {
  id: string;
  type: 'StatusList2021Entry';
  statusListIndex: string;
  statusListCredential: string;
}

export interface CredentialProof {
  type: string;
  created: string;
  verificationMethod: string;
  proofPurpose: string;
  jws: string;
}

export interface ZKProofPayload {
  circuitId: 'age-check' | 'state-check' | 'income-check';
  version: number;
  proof: {
    pi_a: string[];
    pi_b: string[][];
    pi_c: string[];
    protocol: string;
    curve: string;
  };
  publicSignals: string[];
}

export interface ShareRequest {
  version: number;
  credentialId: string;
  credentialType: string;
  disclosureType: 'full' | 'zkp-age' | 'zkp-state' | 'zkp-income';
  verifierDid: string;
  purpose: string;
  nonce: string;
  expiresAt: number;
}

export interface ShareResponse {
  version: number;
  nonce: string;
  disclosureType: string;
  payload: string | ZKProofPayload;
  holderDid: string;
}

export interface RevocationStatus {
  listId: string;
  index: number;
  revoked: boolean;
  checkedAt: number;
}

export interface AuditLogEntry {
  credentialIdHash: string;
  verifierDidHash: string;
  purposeHash: string;
  timestamp: number;
  txHash: string;
  blockNumber: number;
}

export interface GuardianShare {
  guardianDid: string;
  encryptedShare: string;
  shareIndex: number;
}

export interface RecoveryConfig {
  totalShares: number;
  threshold: number;
  guardianShares: GuardianShare[];
  configuredAt: number;
}

export interface ContractAddresses {
  didRegistry: string;
  auditTrail: string;
  revocationRegistry: string;
  zkpVerifier: string;
  chainId: number;
}

export interface StoredCredential {
  id: string;
  vcJwt: string;
  encryptedCid: string;
  statusListIndex: number;
  credentialType: 'AadhaarVC' | 'PANVC';
  issuerDid: string;
  issuedAt: string;
  expiresAt?: string;
  revoked: boolean;
  meta: Record<string, unknown>;
  createdAt: number;
}

export type ContractsJson = ContractAddresses;
