import type { ZKProofPayload } from '@did-vault/vc-types';
import { NextResponse } from 'next/server';

import { verifyZKProof } from '../../../lib/vcVerifier';

type VerifyZKRequestBody = {
  payload?: ZKProofPayload;
  verifierDid?: string;
};

export async function POST(request: Request): Promise<Response> {
  let body: VerifyZKRequestBody;

  try {
    body = (await request.json()) as VerifyZKRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.payload) {
    return NextResponse.json({ error: 'payload is required.' }, { status: 400 });
  }

  try {
    const result = await verifyZKProof(body.payload);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown ZKP verification error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
