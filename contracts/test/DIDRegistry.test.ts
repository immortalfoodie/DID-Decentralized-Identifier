import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';
import { expect } from 'chai';
import { ethers } from 'hardhat';

describe('DIDRegistry', () => {
  async function deployFixture() {
    const [owner, other, newOwner] = await ethers.getSigners();
    const registry = await ethers.deployContract('DIDRegistry');
    await registry.waitForDeployment();

    return { registry, owner, other, newOwner };
  }

  const did = 'did:ethr:sepolia:0x1234567890abcdef1234567890abcdef12345678';
  const docHash = ethers.keccak256(ethers.toUtf8Bytes('did-doc-v1'));
  const newDocHash = ethers.keccak256(ethers.toUtf8Bytes('did-doc-v2'));

  it('registerDID emits event with correct args', async () => {
    const { registry, owner } = await deployFixture();

    await expect(registry.registerDID(did, docHash))
      .to.emit(registry, 'DIDRegistered')
      .withArgs(owner.address, did, docHash, anyValue);
  });

  it('registerDID sets owner to msg.sender', async () => {
    const { registry, owner } = await deployFixture();

    await registry.registerDID(did, docHash);
    expect(await registry.isDIDOwner(did, owner.address)).to.equal(true);
  });

  it('duplicate DID reverts with DIDAlreadyRegistered', async () => {
    const { registry } = await deployFixture();

    await registry.registerDID(did, docHash);
    await expect(registry.registerDID(did, newDocHash))
      .to.be.revertedWithCustomError(registry, 'DIDAlreadyRegistered')
      .withArgs(did);
  });

  it('updateDID by owner succeeds', async () => {
    const { registry, owner } = await deployFixture();

    await registry.registerDID(did, docHash);

    await expect(registry.updateDID(did, newDocHash))
      .to.emit(registry, 'DIDUpdated')
      .withArgs(owner.address, did, newDocHash, anyValue);
  });

  it('updateDID by non-owner reverts with NotDIDOwner', async () => {
    const { registry, other } = await deployFixture();

    await registry.registerDID(did, docHash);

    await expect(registry.connect(other).updateDID(did, newDocHash))
      .to.be.revertedWithCustomError(registry, 'NotDIDOwner')
      .withArgs(did, other.address);
  });

  it('resolveDID returns correct data after register', async () => {
    const { registry, owner } = await deployFixture();

    await registry.registerDID(did, docHash);
    const [resolvedDocHash, resolvedOwner, updatedAt] = await registry.resolveDID(did);

    expect(resolvedDocHash).to.equal(docHash);
    expect(resolvedOwner).to.equal(owner.address);
    expect(updatedAt).to.be.gt(0n);
  });

  it('resolveDID returns zeros for unregistered DID', async () => {
    const { registry } = await deployFixture();

    const [resolvedDocHash, resolvedOwner, updatedAt] = await registry.resolveDID(did);

    expect(resolvedDocHash).to.equal(ethers.ZeroHash);
    expect(resolvedOwner).to.equal(ethers.ZeroAddress);
    expect(updatedAt).to.equal(0n);
  });

  it('transferDID changes ownership', async () => {
    const { registry, owner, newOwner } = await deployFixture();

    await registry.registerDID(did, docHash);

    await expect(registry.transferDID(did, newOwner.address))
      .to.emit(registry, 'DIDTransferred')
      .withArgs(did, owner.address, newOwner.address, anyValue);

    expect(await registry.isDIDOwner(did, owner.address)).to.equal(false);
    expect(await registry.isDIDOwner(did, newOwner.address)).to.equal(true);
  });

  it('old owner cannot update after transfer', async () => {
    const { registry, owner, newOwner } = await deployFixture();

    await registry.registerDID(did, docHash);
    await registry.transferDID(did, newOwner.address);

    await expect(registry.connect(owner).updateDID(did, newDocHash))
      .to.be.revertedWithCustomError(registry, 'NotDIDOwner')
      .withArgs(did, owner.address);
  });
});
