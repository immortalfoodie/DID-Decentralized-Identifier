import { createHash } from 'node:crypto';
import { Contract, JsonRpcProvider, Wallet } from 'ethers';
import { NextResponse } from 'next/server';

import { verifyFullVC } from '../../../lib/vcVerifier';

const AUDIT_TRAIL_ABI = ['function logAccess(bytes32 credentialIdHash, bytes32 verifierDidHash, bytes32 purposeHash)'];

function hashCredentialId(credentialId: string): string {
  const digest = createHash('sha256').update(credentialId, 'utf8').digest('hex');
  return `0x${digest}`;
}

function hashString(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

type VerifyVCRequestBody = {
  vcJwt?: string;
  verifierDid?: string;
  purpose?: string;
};

function withHexPrefix(value: string): string {
  return value.startsWith('0x') ? value : `0x${value}`;
}

async function logAccessOnChain(
  credentialId: string,
  verifierDid: string,
  purpose: string
): Promise<{ txHash?: string; blockNumber?: number; error?: string }> {
  const rpcUrl = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL;
  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_AUDIT_TRAIL;
  const privateKey = process.env.ISSUER_PRIVATE_KEY;

  if (!rpcUrl || !contractAddress || !privateKey) {
    return {
      error:
        'Skipping on-chain audit logging. Missing NEXT_PUBLIC_SEPOLIA_RPC_URL, NEXT_PUBLIC_CONTRACT_AUDIT_TRAIL or ISSUER_PRIVATE_KEY.'
    };
  }

  try {
    const provider = new JsonRpcProvider(rpcUrl);
    const signer = new Wallet(withHexPrefix(privateKey), provider);
    const auditTrail = new Contract(contractAddress, AUDIT_TRAIL_ABI, signer);

    const tx = await auditTrail.logAccess(
      hashCredentialId(credentialId),
      `0x${hashString(verifierDid)}`,
      `0x${hashString(purpose)}`
    );

    const receipt = await tx.wait();

    return {
      txHash: tx.hash as string,
      blockNumber: typeof receipt?.blockNumber === 'number' ? receipt.blockNumber : undefined
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown audit logging error';
    return { error: message };
  }
}

export async function POST(request: Request): Promise<Response> {
  let body: VerifyVCRequestBody;
  try {
    body = (await request.json()) as VerifyVCRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.vcJwt || body.vcJwt.trim().length === 0) {
    return NextResponse.json({ error: 'vcJwt is required.' }, { status: 400 });
  }

  const result = await verifyFullVC(body.vcJwt);

  if (result.valid) {
    const credentialId = result.credentialId ?? body.vcJwt.slice(0, 32);
    const verifierDid = body.verifierDid ?? 'did:ethr:sepolia:0x0000000000000000000000000000000000000000';
    const purpose = body.purpose ?? 'Credential verification';

    const audit = await logAccessOnChain(credentialId, verifierDid, purpose);

    return NextResponse.json({
      ...result,
      audit
    });
  }

  return NextResponse.json(result);
}
