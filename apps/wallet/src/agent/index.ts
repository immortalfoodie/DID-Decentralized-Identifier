import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateDIDKeypair } from '@did-vault/crypto';
import { Wallet } from 'ethers';

import { secureKeyStore } from './secureKeyStore';

const PRIMARY_DID_KEY = 'did_vault_primary_did';
const PRIMARY_PRIVATE_KEY_REF = 'primary_private_key';

export async function createIdentity(): Promise<string> {
  const keypair = generateDIDKeypair();
  await secureKeyStore.set(PRIMARY_PRIVATE_KEY_REF, keypair.privateKeyHex);
  await AsyncStorage.setItem(PRIMARY_DID_KEY, keypair.did);
  return keypair.did;
}

export async function getPrimaryDID(): Promise<string | null> {
  return AsyncStorage.getItem(PRIMARY_DID_KEY);
}

export async function getPrimaryPrivateKey(): Promise<string | null> {
  return secureKeyStore.get(PRIMARY_PRIVATE_KEY_REF);
}

export async function restoreIdentityFromPrivateKey(privateKeyHex: string): Promise<string> {
  const normalized = privateKeyHex.startsWith('0x') ? privateKeyHex : `0x${privateKeyHex}`;
  const wallet = new Wallet(normalized);
  const did = `did:ethr:sepolia:${wallet.address.toLowerCase()}`;

  await secureKeyStore.set(PRIMARY_PRIVATE_KEY_REF, normalized.slice(2));
  await AsyncStorage.setItem(PRIMARY_DID_KEY, did);

  return did;
}

export async function signPresentation(
  credentials: Array<{ vcJwt: string; id: string }>,
  holderDid: string
): Promise<string> {
  const privateKey = await getPrimaryPrivateKey();
  if (!privateKey) {
    throw new Error('No wallet private key is available in secure storage.');
  }

  const wallet = new Wallet(privateKey.startsWith('0x') ? privateKey : `0x${privateKey}`);
  const payload = {
    holderDid,
    credentials,
    issuedAt: new Date().toISOString()
  };

  const signature = await wallet.signMessage(JSON.stringify(payload));
  return JSON.stringify({
    ...payload,
    signature,
    signerAddress: wallet.address
  });
}
