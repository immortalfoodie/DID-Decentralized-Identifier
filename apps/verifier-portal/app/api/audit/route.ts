import { createHash } from 'node:crypto';
import type { AuditLogEntry } from '@did-vault/vc-types';
import { Interface, JsonRpcProvider } from 'ethers';
import { NextResponse } from 'next/server';

const AUDIT_EVENTS_ABI = [
  'event AccessLogged(bytes32 indexed credentialIdHash, bytes32 indexed verifierDidHash, bytes32 indexed purposeHash, address caller, uint256 timestamp)',
  'event CredentialIssued(bytes32 indexed credentialIdHash, bytes32 indexed subjectDidHash, address indexed issuer, uint256 timestamp)',
  'event CredentialRevoked(bytes32 indexed credentialIdHash, bytes32 indexed issuerDidHash, address indexed issuer, uint256 timestamp)'
];

const iface = new Interface(AUDIT_EVENTS_ABI);

function hashCredentialId(credentialId: string): string {
  const digest = createHash('sha256').update(credentialId, 'utf8').digest('hex');
  return `0x${digest}`;
}

function hashString(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

function topicForType(type: string | null): string | null {
  if (!type) {
    return null;
  }

  switch (type.toUpperCase()) {
    case 'VERIFIED':
      return iface.getEvent('AccessLogged')?.topicHash ?? null;
    case 'ISSUED':
      return iface.getEvent('CredentialIssued')?.topicHash ?? null;
    case 'REVOKED':
      return iface.getEvent('CredentialRevoked')?.topicHash ?? null;
    default:
      return null;
  }
}

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);

  const rpcUrl = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL;
  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_AUDIT_TRAIL;
  if (!rpcUrl || !contractAddress) {
    return NextResponse.json(
      { error: 'Missing NEXT_PUBLIC_SEPOLIA_RPC_URL or NEXT_PUBLIC_CONTRACT_AUDIT_TRAIL.' },
      { status: 500 }
    );
  }

  const provider = new JsonRpcProvider(rpcUrl);

  const credentialId = searchParams.get('credentialId');
  const verifierDid = searchParams.get('verifierDid');
  const type = searchParams.get('type');
  const fromBlockRaw = searchParams.get('from');
  const toBlockRaw = searchParams.get('to');
  const offsetRaw = searchParams.get('offset');

  const latestBlock = await provider.getBlockNumber();
  const fromBlock = fromBlockRaw ? Number(fromBlockRaw) : Math.max(0, latestBlock - 50_000);
  const toBlock = toBlockRaw ? Number(toBlockRaw) : latestBlock;
  const offset = offsetRaw ? Number(offsetRaw) : 0;
  const limit = 20;

  const topics: Array<string | null> = [topicForType(type), null, null, null];

  if (credentialId) {
    topics[1] = hashCredentialId(credentialId);
  }

  if (verifierDid && (!type || type.toUpperCase() === 'VERIFIED')) {
    topics[2] = `0x${hashString(verifierDid)}`;
  }

  const logs = await provider.getLogs({
    address: contractAddress,
    fromBlock,
    toBlock,
    topics
  });

  const blockCache = new Map<number, number>();

  const parsedEvents: AuditLogEntry[] = [];
  for (const log of logs) {
    const parsed = iface.parseLog(log);
    if (!parsed) {
      continue;
    }

    if (!blockCache.has(log.blockNumber)) {
      const block = await provider.getBlock(log.blockNumber);
      blockCache.set(log.blockNumber, block?.timestamp ?? 0);
    }

    const credentialIdHash = String(parsed.args[0]);
    const verifierDidHash = parsed.name === 'AccessLogged' ? String(parsed.args[1]) : '0x0';
    const purposeHash = parsed.name === 'AccessLogged' ? String(parsed.args[2]) : '0x0';

    parsedEvents.push({
      credentialIdHash,
      verifierDidHash,
      purposeHash,
      timestamp: blockCache.get(log.blockNumber) ?? 0,
      txHash: log.transactionHash,
      blockNumber: log.blockNumber
    });
  }

  const sorted = parsedEvents.sort((a, b) => b.blockNumber - a.blockNumber);
  const paged = sorted.slice(offset, offset + limit);

  return NextResponse.json({
    events: paged,
    total: sorted.length,
    hasMore: offset + limit < sorted.length
  });
}
