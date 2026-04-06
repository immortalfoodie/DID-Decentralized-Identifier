import type { AuditLogEntry } from '@did-vault/vc-types';
import { Contract, Interface, JsonRpcProvider } from 'ethers';

function getContractConfig(): {
  rpcUrl: string;
  auditTrailAddress: string;
  revocationAddress: string;
} {
  const rpcUrl = process.env['EXPO_PUBLIC_SEPOLIA_RPC_URL'];
  const auditTrailAddress = process.env['EXPO_PUBLIC_CONTRACT_AUDIT_TRAIL'];
  const revocationAddress = process.env['EXPO_PUBLIC_CONTRACT_REVOCATION_REGISTRY'];

  if (!rpcUrl || !auditTrailAddress || !revocationAddress) {
    throw new Error(
      'Missing EXPO_PUBLIC_SEPOLIA_RPC_URL or contract addresses for audit/revocation clients.'
    );
  }

  return {
    rpcUrl,
    auditTrailAddress,
    revocationAddress
  };
}

const auditAbi = [
  'event AccessLogged(bytes32 indexed credentialIdHash, bytes32 indexed verifierDidHash, bytes32 indexed purposeHash, address caller, uint256 timestamp)'
];
const revocationAbi = ['function isRevoked(bytes32 listId, uint32 index) view returns (bool)'];

const auditInterface = new Interface(auditAbi);

export async function getAuditLogs(credentialIdHashes: string[]): Promise<AuditLogEntry[]> {
  const { rpcUrl, auditTrailAddress } = getContractConfig();
  const provider = new JsonRpcProvider(rpcUrl);

  const topicFilter =
    credentialIdHashes.length > 0 ? credentialIdHashes.map((hash) => hash.toLowerCase()) : null;

  const logs = await provider.getLogs({
    address: auditTrailAddress,
    topics: [auditInterface.getEvent('AccessLogged')?.topicHash ?? null, topicFilter],
    fromBlock: 0,
    toBlock: 'latest'
  });

  const blockCache = new Map<number, number>();
  const events: AuditLogEntry[] = [];

  for (const log of logs) {
    const parsed = auditInterface.parseLog(log);
    if (!parsed) {
      continue;
    }

    if (!blockCache.has(log.blockNumber)) {
      const block = await provider.getBlock(log.blockNumber);
      blockCache.set(log.blockNumber, block?.timestamp ?? 0);
    }

    events.push({
      credentialIdHash: String(parsed.args[0]),
      verifierDidHash: String(parsed.args[1]),
      purposeHash: String(parsed.args[2]),
      timestamp: blockCache.get(log.blockNumber) ?? 0,
      txHash: log.transactionHash,
      blockNumber: log.blockNumber
    });
  }

  return events;
}

export async function isRevoked(listId: string, index: number): Promise<boolean> {
  const { rpcUrl, revocationAddress } = getContractConfig();
  const provider = new JsonRpcProvider(rpcUrl);
  const contract = new Contract(revocationAddress, revocationAbi, provider);
  return contract.isRevoked(listId, index) as Promise<boolean>;
}
