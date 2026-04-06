import { Readable } from 'node:stream';

import { unixfs } from '@helia/unixfs';
import PinataSDK from '@pinata/sdk';
import { createHelia } from 'helia';
import type { Helia } from 'helia';
import { CID } from 'multiformats/cid';

import { config } from './config';

let heliaNode: Helia | null = null;
let unixFsNode: ReturnType<typeof unixfs> | null = null;
let pinataClient: PinataSDK | null = null;

function concatChunks(chunks: Uint8Array[]): Uint8Array {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const merged = new Uint8Array(totalLength);

  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  return merged;
}

export async function initIPFS(): Promise<void> {
  if (heliaNode && unixFsNode && pinataClient) {
    return;
  }

  heliaNode = await createHelia();
  unixFsNode = unixfs(heliaNode);
  pinataClient = new PinataSDK(config.PINATA_API_KEY, config.PINATA_SECRET_KEY);

  await pinataClient.testAuthentication();
}

export async function uploadToIPFS(data: Uint8Array): Promise<string> {
  if (!unixFsNode || !pinataClient) {
    throw new Error('IPFS is not initialized. Call initIPFS() first.');
  }

  const cid = await unixFsNode.addBytes(data);
  const cidString = cid.toString();

  const pinStream = Readable.from([Buffer.from(data)]) as Readable & { path?: string };
  pinStream.path = `did-vault-${cidString}.bin`;

  await pinataClient.pinFileToIPFS(pinStream, {
    pinataMetadata: {
      name: `did-vault-${cidString}`
    }
  });

  return cidString;
}

export async function fetchFromIPFS(cid: string): Promise<Uint8Array> {
  if (!unixFsNode) {
    throw new Error('IPFS is not initialized. Call initIPFS() first.');
  }

  const parsedCid = CID.parse(cid);
  const chunks: Uint8Array[] = [];

  for await (const chunk of unixFsNode.cat(parsedCid)) {
    chunks.push(chunk);
  }

  return concatChunks(chunks);
}

export function isIPFSConnected(): boolean {
  return Boolean(heliaNode && unixFsNode && pinataClient);
}

export async function stopIPFS(): Promise<void> {
  if (heliaNode) {
    await heliaNode.stop();
  }

  heliaNode = null;
  unixFsNode = null;
  pinataClient = null;
}
