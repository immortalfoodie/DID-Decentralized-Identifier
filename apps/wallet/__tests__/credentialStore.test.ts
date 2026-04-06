import type { StoredCredential } from '@did-vault/vc-types';

jest.mock('../src/agent/sqliteStore', () => ({
  __esModule: true,
  loadCredentials: jest.fn(),
  saveCredential: jest.fn(),
  deleteCredential: jest.fn(),
  updateRevoked: jest.fn()
}));

jest.mock('../src/api/issuerClient', () => ({
  __esModule: true,
  revokeCredential: jest.fn()
}));

import { useCredentialStore } from '../src/stores/credentialStore';

const mockedSqlite = jest.requireMock('../src/agent/sqliteStore') as {
  loadCredentials: jest.Mock;
  saveCredential: jest.Mock;
  deleteCredential: jest.Mock;
  updateRevoked: jest.Mock;
};

const mockedIssuerClient = jest.requireMock('../src/api/issuerClient') as {
  revokeCredential: jest.Mock;
};

const sampleCredential: StoredCredential = {
  id: 'urn:uuid:test-1',
  vcJwt: 'eyJhbGciOi...signature',
  encryptedCid: 'bafy-test-cid',
  statusListIndex: 0,
  credentialType: 'PANVC',
  issuerDid: 'did:ethr:sepolia:0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  issuedAt: '2024-01-01T00:00:00.000Z',
  revoked: false,
  meta: {},
  createdAt: 123
};

describe('useCredentialStore', () => {
  beforeEach(() => {
    mockedSqlite.loadCredentials.mockReset();
    mockedSqlite.saveCredential.mockReset();
    mockedSqlite.deleteCredential.mockReset();
    mockedSqlite.updateRevoked.mockReset();
    mockedIssuerClient.revokeCredential.mockReset();

    useCredentialStore.setState({
      credentials: [],
      isLoading: false,
      error: null
    });
  });

  it('loads credentials from sqlite store', async () => {
    mockedSqlite.loadCredentials.mockResolvedValueOnce([sampleCredential]);

    await useCredentialStore.getState().loadCredentials();

    expect(useCredentialStore.getState().credentials).toEqual([sampleCredential]);
    expect(useCredentialStore.getState().error).toBeNull();
  });

  it('adds a credential and persists it', async () => {
    await useCredentialStore.getState().addCredential(sampleCredential);

    expect(mockedSqlite.saveCredential).toHaveBeenCalledWith(sampleCredential);
    expect(useCredentialStore.getState().credentials).toHaveLength(1);
  });

  it('revokes credential and updates local state', async () => {
    mockedIssuerClient.revokeCredential.mockResolvedValueOnce({
      revoked: true,
      credentialId: sampleCredential.id,
      txHash: '0x123'
    });

    useCredentialStore.setState({
      credentials: [sampleCredential],
      isLoading: false,
      error: null
    });

    await useCredentialStore.getState().revokeCredential(sampleCredential.id);

    expect(mockedSqlite.updateRevoked).toHaveBeenCalledWith(sampleCredential.id, true);
    expect(useCredentialStore.getState().credentials[0].revoked).toBe(true);
  });
});
