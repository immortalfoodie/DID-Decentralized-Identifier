import type { RecoveryConfig } from '@did-vault/vc-types';
import { combineShares, encryptShareForGuardian, splitKey } from '@did-vault/crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { getPrimaryPrivateKey } from '../agent';

type RecoveryState = {
  config: RecoveryConfig | null;
  isConfigured: boolean;
  isRestoring: boolean;
  setupRecovery: (guardianPublicKeys: Array<{ guardianDid: string; guardianPublicKeyHex: string }>, threshold: number) => Promise<void>;
  loadRecoveryConfig: () => Promise<void>;
  restoreFromShares: (shares: string[]) => Promise<string>;
};

const RECOVERY_CONFIG_KEY = 'did-vault-recovery-config';

async function saveRecoveryConfig(config: RecoveryConfig): Promise<void> {
  await AsyncStorage.setItem(RECOVERY_CONFIG_KEY, JSON.stringify(config));
}

async function loadRecoveryConfigFromStorage(): Promise<RecoveryConfig | null> {
  const raw = await AsyncStorage.getItem(RECOVERY_CONFIG_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as RecoveryConfig;
  } catch {
    return null;
  }
}

export const useRecoveryStore = create<RecoveryState>((set) => ({
  config: null,
  isConfigured: false,
  isRestoring: false,

  setupRecovery: async (guardians, threshold) => {
    if (!Number.isInteger(threshold) || threshold <= 0) {
      throw new Error('Recovery threshold must be a positive integer.');
    }

    if (threshold > guardians.length) {
      throw new Error('Recovery threshold cannot exceed guardian count.');
    }

    const privateKey = await getPrimaryPrivateKey();
    if (!privateKey) {
      throw new Error('Primary private key is not available for recovery setup.');
    }

    const shares = splitKey(privateKey, guardians.length, threshold);
    const guardianShares = await Promise.all(
      guardians.map(async (guardian, index) => ({
        guardianDid: guardian.guardianDid,
        encryptedShare: await encryptShareForGuardian(shares[index], guardian.guardianPublicKeyHex),
        shareIndex: index + 1
      }))
    );

    const nextConfig: RecoveryConfig = {
      totalShares: guardians.length,
      threshold,
      guardianShares,
      configuredAt: Date.now()
    };

    await saveRecoveryConfig(nextConfig);

    set({
      config: nextConfig,
      isConfigured: true
    });
  },

  loadRecoveryConfig: async () => {
    const config = await loadRecoveryConfigFromStorage();

    set({
      config,
      isConfigured: config !== null
    });
  },

  restoreFromShares: async (shares) => {
    set({ isRestoring: true });

    try {
      if (!Array.isArray(shares) || shares.length === 0) {
        throw new Error('At least one share is required for recovery.');
      }

      const config = await loadRecoveryConfigFromStorage();
      if (config && shares.length < config.threshold) {
        throw new Error(`At least ${config.threshold} shares are required for recovery.`);
      }

      const restored = combineShares(shares);
      set({ isRestoring: false });
      return restored;
    } catch (error) {
      set({ isRestoring: false });
      throw error;
    }
  }
}));
