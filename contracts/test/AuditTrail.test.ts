import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';
import { expect } from 'chai';
import { ethers } from 'hardhat';

describe('AuditTrail', () => {
  async function deployFixture() {
    const [caller] = await ethers.getSigners();
    const auditTrail = await ethers.deployContract('AuditTrail');
    await auditTrail.waitForDeployment();

    return { auditTrail, caller };
  }

  it('emits AccessLogged event', async () => {
    const { auditTrail, caller } = await deployFixture();

    const credentialIdHash = ethers.keccak256(ethers.toUtf8Bytes('credential-1'));
    const verifierDidHash = ethers.keccak256(ethers.toUtf8Bytes('did:ethr:sepolia:0xabc'));
    const purposeHash = ethers.keccak256(ethers.toUtf8Bytes('KYC verification'));

    await expect(auditTrail.logAccess(credentialIdHash, verifierDidHash, purposeHash))
      .to.emit(auditTrail, 'AccessLogged')
      .withArgs(credentialIdHash, verifierDidHash, purposeHash, caller.address, anyValue);
  });

  it('emits CredentialIssued event', async () => {
    const { auditTrail, caller } = await deployFixture();

    const credentialIdHash = ethers.keccak256(ethers.toUtf8Bytes('credential-2'));
    const subjectDidHash = ethers.keccak256(ethers.toUtf8Bytes('did:ethr:sepolia:0xdef'));

    await expect(auditTrail.logIssuance(credentialIdHash, subjectDidHash))
      .to.emit(auditTrail, 'CredentialIssued')
      .withArgs(credentialIdHash, subjectDidHash, caller.address, anyValue);
  });

  it('emits CredentialRevoked event', async () => {
    const { auditTrail, caller } = await deployFixture();

    const credentialIdHash = ethers.keccak256(ethers.toUtf8Bytes('credential-3'));
    const issuerDidHash = ethers.keccak256(ethers.toUtf8Bytes('did:ethr:sepolia:0xghi'));

    await expect(auditTrail.logRevocation(credentialIdHash, issuerDidHash))
      .to.emit(auditTrail, 'CredentialRevoked')
      .withArgs(credentialIdHash, issuerDidHash, caller.address, anyValue);
  });
});
