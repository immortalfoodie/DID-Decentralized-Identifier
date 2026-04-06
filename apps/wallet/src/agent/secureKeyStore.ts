import * as SecureStore from 'expo-secure-store';

const KEY_PREFIX = 'did_vault_key_';

function withPrefix(key: string): string {
  return `${KEY_PREFIX}${key}`;
}

export const secureKeyStore = {
  async get(key: string): Promise<string | null> {
    return SecureStore.getItemAsync(withPrefix(key));
  },

  async set(key: string, value: string): Promise<void> {
    await SecureStore.setItemAsync(withPrefix(key), value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY
    });
  },

  async delete(key: string): Promise<void> {
    await SecureStore.deleteItemAsync(withPrefix(key));
  },

  async list(candidateKeys: string[]): Promise<string[]> {
    const existing: string[] = [];

    for (const key of candidateKeys) {
      const value = await this.get(key);
      if (value !== null) {
        existing.push(key);
      }
    }

    return existing;
  }
};
