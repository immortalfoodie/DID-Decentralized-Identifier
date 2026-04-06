import { Contract, JsonRpcProvider, Wallet } from 'ethers';

import { config } from './config';

const DID_REGISTRY_ABI = [
  'function resolveDID(string did) view returns (bytes32 docHash, address owner, uint256 updatedAt)',
  'function isDIDOwner(string did, address addr) view returns (bool)'
];

const AUDIT_TRAIL_ABI = [
  'function logAccess(bytes32 credentialIdHash, bytes32 verifierDidHash, bytes32 purposeHash)',
  'function logIssuance(bytes32 credentialIdHash, bytes32 subjectDidHash)',
  'function logRevocation(bytes32 credentialIdHash, bytes32 issuerDidHash)'
];

const REVOCATION_REGISTRY_ABI = [
  'function MAX_LIST_SIZE() view returns (uint32)',
  'function revokeCredential(bytes32 listId, uint32 index)',
  'function isRevoked(bytes32 listId, uint32 index) view returns (bool)',
  'function getListOwner(bytes32 listId) view returns (address)'
];

function ensureHexPrefix(value: string): string {
  return value.startsWith('0x') ? value : `0x${value}`;
}

export const provider = new JsonRpcProvider(config.SEPOLIA_RPC_URL);
export const wallet = new Wallet(ensureHexPrefix(config.ISSUER_PRIVATE_KEY), provider);

export const didRegistry = new Contract(config.CONTRACT_DID_REGISTRY, DID_REGISTRY_ABI, wallet);
export const auditTrail = new Contract(config.CONTRACT_AUDIT_TRAIL, AUDIT_TRAIL_ABI, wallet);
export const revocationRegistry = new Contract(
  config.CONTRACT_REVOCATION_REGISTRY,
  REVOCATION_REGISTRY_ABI,
  wallet
);

export async function checkConnection(): Promise<{
  didRegistry: boolean;
  auditTrail: boolean;
  revocation: boolean;
}> {
  const probeDid = 'did:ethr:sepolia:0x0000000000000000000000000000000000000000';

  const didRegistryConnected = await didRegistry
    .resolveDID(probeDid)
    .then(() => true)
    .catch(() => false);

  const auditTrailConnected = await provider
    .getCode(config.CONTRACT_AUDIT_TRAIL)
    .then((code) => code !== '0x')
    .catch(() => false);

  const revocationConnected = await revocationRegistry
    .MAX_LIST_SIZE()
    .then(() => true)
    .catch(() => false);

  return {
    didRegistry: didRegistryConnected,
    auditTrail: auditTrailConnected,
    revocation: revocationConnected
  };
}
