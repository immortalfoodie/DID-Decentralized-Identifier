import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';
import { expect } from 'chai';
import { ethers } from 'hardhat';

describe('RevocationRegistry', () => {
  async function deployFixture() {
    const [owner, other] = await ethers.getSigners();
    const registry = await ethers.deployContract('RevocationRegistry');
    await registry.waitForDeployment();

    return { registry, owner, other };
  }

  const listId = ethers.keccak256(ethers.toUtf8Bytes('did-vault-status-list'));

  it('creates a list and emits ListCreated', async () => {
    const { registry, owner } = await deployFixture();

    await expect(registry.createList(listId, 1024))
      .to.emit(registry, 'ListCreated')
      .withArgs(listId, owner.address, 1024, anyValue);
  });

  it('rejects list size that is not a multiple of 8', async () => {
    const { registry } = await deployFixture();

    await expect(registry.createList(listId, 1025))
      .to.be.revertedWithCustomError(registry, 'InvalidListSize')
      .withArgs(1025);
  });

  it('rejects list size above maximum bound', async () => {
    const { registry } = await deployFixture();

    await expect(registry.createList(listId, 131080))
      .to.be.revertedWithCustomError(registry, 'InvalidListSize')
      .withArgs(131080);
  });

  it('rejects duplicate list creation', async () => {
    const { registry } = await deployFixture();

    await registry.createList(listId, 1024);
    await expect(registry.createList(listId, 1024))
      .to.be.revertedWithCustomError(registry, 'ListAlreadyExists')
      .withArgs(listId);
  });

  it('only list owner can revoke credentials', async () => {
    const { registry, other } = await deployFixture();

    await registry.createList(listId, 1024);
    await expect(registry.connect(other).revokeCredential(listId, 1))
      .to.be.revertedWithCustomError(registry, 'NotListOwner')
      .withArgs(listId, other.address);
  });

  it('rejects revocation when index is out of bounds', async () => {
    const { registry } = await deployFixture();

    await registry.createList(listId, 1024);
    await expect(registry.revokeCredential(listId, 1024))
      .to.be.revertedWithCustomError(registry, 'IndexOutOfBounds')
      .withArgs(listId, 1024, 1024);
  });

  it('marks credential as revoked and reports true in isRevoked', async () => {
    const { registry } = await deployFixture();

    await registry.createList(listId, 1024);
    await expect(registry.revokeCredential(listId, 42))
      .to.emit(registry, 'CredentialRevoked')
      .withArgs(listId, 42, 0, 42, anyValue);

    expect(await registry.isRevoked(listId, 42)).to.equal(true);
  });

  it('reinstates revoked credential and reports false in isRevoked', async () => {
    const { registry } = await deployFixture();

    await registry.createList(listId, 1024);
    await registry.revokeCredential(listId, 42);

    await expect(registry.reinstateCredential(listId, 42))
      .to.emit(registry, 'CredentialReinstated')
      .withArgs(listId, 42, 0, 42, anyValue);

    expect(await registry.isRevoked(listId, 42)).to.equal(false);
  });

  it('returns packed bit array via getStatusList', async () => {
    const { registry } = await deployFixture();

    await registry.createList(listId, 1024);
    await registry.revokeCredential(listId, 0);
    await registry.revokeCredential(listId, 255);
    await registry.revokeCredential(listId, 256);

    const [size, packed] = await registry.getStatusList(listId);

    expect(size).to.equal(1024);
    expect(packed.length).to.equal(4);

    const expectedWord0 = (1n << 0n) | (1n << 255n);
    const expectedWord1 = 1n;

    expect(packed[0]).to.equal(expectedWord0);
    expect(packed[1]).to.equal(expectedWord1);
  });

  it('returns list owner via getListOwner', async () => {
    const { registry, owner } = await deployFixture();

    await registry.createList(listId, 1024);

    expect(await registry.getListOwner(listId)).to.equal(owner.address);
  });
});
