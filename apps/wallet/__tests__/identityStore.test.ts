jest.mock('@react-native-async-storage/async-storage', () => {
  const storage = new Map<string, string>();

  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => storage.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        storage.set(key, value);
      }),
      removeItem: jest.fn(async (key: string) => {
        storage.delete(key);
      })
    }
  };
});

jest.mock('../src/agent', () => ({
  __esModule: true,
  createIdentity: jest.fn(async () => 'did:ethr:sepolia:0x1234567890123456789012345678901234567890'),
  getPrimaryDID: jest.fn(async () => null as string | null)
}));

import { useIdentityStore } from '../src/stores/identityStore';

const mockedAgent = jest.requireMock('../src/agent') as {
  createIdentity: jest.Mock;
  getPrimaryDID: jest.Mock;
};

describe('useIdentityStore', () => {
  beforeEach(() => {
    mockedAgent.createIdentity.mockClear();
    mockedAgent.getPrimaryDID.mockClear();

    useIdentityStore.setState({
      did: null,
      isCreatingIdentity: false,
      identityError: null
    });
  });

  it('uses existing DID when already present in key storage', async () => {
    mockedAgent.getPrimaryDID.mockResolvedValueOnce(
      'did:ethr:sepolia:0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
    );

    await useIdentityStore.getState().initIdentity();

    expect(useIdentityStore.getState().did).toBe(
      'did:ethr:sepolia:0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
    );
    expect(mockedAgent.createIdentity).not.toHaveBeenCalled();
  });

  it('creates DID when none exists', async () => {
    mockedAgent.getPrimaryDID.mockResolvedValueOnce(null);

    await useIdentityStore.getState().initIdentity();

    expect(mockedAgent.createIdentity).toHaveBeenCalledTimes(1);
    expect(useIdentityStore.getState().did).toBe(
      'did:ethr:sepolia:0x1234567890123456789012345678901234567890'
    );
  });
});
