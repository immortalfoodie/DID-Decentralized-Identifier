import type { StoredCredential } from '@did-vault/vc-types';
import { create } from 'zustand';

import { revokeCredential as revokeCredentialRequest } from '../api/issuerClient';
import {
  deleteCredential,
  loadCredentials as loadCredentialRows,
  saveCredential,
  updateRevoked
} from '../agent/sqliteStore';

type CredentialState = {
  credentials: StoredCredential[];
  isLoading: boolean;
  error: string | null;
  loadCredentials: () => Promise<void>;
  addCredential: (credential: StoredCredential) => Promise<void>;
  deleteCredential: (credentialId: string) => Promise<void>;
  revokeCredential: (credentialId: string) => Promise<void>;
};

export const useCredentialStore = create<CredentialState>((set, get) => ({
  credentials: [],
  isLoading: false,
  error: null,

  loadCredentials: async () => {
    set({ isLoading: true, error: null });

    try {
      const rows = await loadCredentialRows();
      set({ credentials: rows, isLoading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load credentials.';
      set({ error: message, isLoading: false });
    }
  },

  addCredential: async (credential) => {
    await saveCredential(credential);
    set({ credentials: [credential, ...get().credentials] });
  },

  deleteCredential: async (credentialId) => {
    await deleteCredential(credentialId);
    set({ credentials: get().credentials.filter((credential) => credential.id !== credentialId) });
  },

  revokeCredential: async (credentialId) => {
    try {
      await revokeCredentialRequest(credentialId);
      await updateRevoked(credentialId, true);
      set({
        credentials: get().credentials.map((credential) =>
          credential.id === credentialId ? { ...credential, revoked: true } : credential
        )
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Revocation failed.';
      set({ error: message });
    }
  }
}));
