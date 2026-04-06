import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createIdentity, getPrimaryDID } from '../agent';

type IdentityState = {
  did: string | null;
  isCreatingIdentity: boolean;
  identityError: string | null;
  initIdentity: () => Promise<void>;
  setDid: (did: string | null) => void;
  clearError: () => void;
};

export const useIdentityStore = create<IdentityState>()(
  persist(
    (set) => ({
      did: null,
      isCreatingIdentity: false,
      identityError: null,
      initIdentity: async () => {
        set({ isCreatingIdentity: true, identityError: null });

        try {
          const existing = await getPrimaryDID();
          if (existing) {
            set({ did: existing, isCreatingIdentity: false });
            return;
          }

          const created = await createIdentity();
          set({ did: created, isCreatingIdentity: false });
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Failed to initialize identity.';
          set({ identityError: message, isCreatingIdentity: false });
        }
      },
      setDid: (did) => set({ did }),
      clearError: () => set({ identityError: null })
    }),
    {
      name: 'did-vault-identity',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ did: state.did })
    }
  )
);
