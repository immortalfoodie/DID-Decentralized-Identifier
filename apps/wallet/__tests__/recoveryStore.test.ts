jest.mock('@react-native-async-storage/async-storage', () => {
  const storage = new Map<string, string>();

  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => storage.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        storage.set(key, value);
      })
    }
  };
});

jest.mock('../src/agent', () => ({
  __esModule: true,
  getPrimaryPrivateKey: jest.fn(async () => 'f'.repeat(64))
}));

jest.mock('@did-vault/crypto', () => ({
  splitKey: jest.fn(() => ['share1', 'share2', 'share3']),
  encryptShareForGuardian: jest.fn(async (share: string) => `enc-${share}`),
  combineShares: jest.fn(() => 'a'.repeat(64))
}));

import { useRecoveryStore } from '../src/stores/recoveryStore';

const mockedAgent = jest.requireMock('../src/agent') as {
  getPrimaryPrivateKey: jest.Mock;
};

const mockedCrypto = jest.requireMock('@did-vault/crypto') as {
  splitKey: jest.Mock;
  encryptShareForGuardian: jest.Mock;
  combineShares: jest.Mock;
};

describe('useRecoveryStore', () => {
  beforeEach(() => {
    mockedAgent.getPrimaryPrivateKey.mockClear();
    mockedCrypto.splitKey.mockClear();
    mockedCrypto.encryptShareForGuardian.mockClear();
    mockedCrypto.combineShares.mockClear();

    useRecoveryStore.setState({
      config: null,
      isConfigured: false,
      isRestoring: false
    });
  });

  it('sets up guardian shares and persists config', async () => {
    await useRecoveryStore.getState().setupRecovery(
      [
        { guardianDid: 'did:ethr:sepolia:0x1', guardianPublicKeyHex: '04'.padEnd(130, '1') },
        { guardianDid: 'did:ethr:sepolia:0x2', guardianPublicKeyHex: '04'.padEnd(130, '2') },
        { guardianDid: 'did:ethr:sepolia:0x3', guardianPublicKeyHex: '04'.padEnd(130, '3') }
      ],
      2
    );

    expect(mockedCrypto.splitKey).toHaveBeenCalled();
    expect(useRecoveryStore.getState().isConfigured).toBe(true);
    expect(useRecoveryStore.getState().config?.guardianShares).toHaveLength(3);
  });

  it('restores private key from shares', async () => {
    const recovered = await useRecoveryStore.getState().restoreFromShares(['share1', 'share2']);

    expect(mockedCrypto.combineShares).toHaveBeenCalledWith(['share1', 'share2']);
    expect(recovered).toHaveLength(64);
  });
});
