import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { artifacts, ethers, network } from 'hardhat';

type LocalContractsFile = {
  didRegistry: string;
  auditTrail: string;
  revocationRegistry: string;
  zkpVerifier: string;
  chainId: number;
  generatedVerifiers: {
    ageCheck: string;
    stateCheck: string;
    incomeCheck: string;
  };
};

async function hasArtifact(contractName: string): Promise<boolean> {
  try {
    await artifacts.readArtifact(contractName);
    return true;
  } catch {
    return false;
  }
}

async function deployOptionalVerifier(contractName: string): Promise<string> {
  if (!(await hasArtifact(contractName))) {
    return ethers.ZeroAddress;
  }

  const contract = await ethers.deployContract(contractName);
  await contract.waitForDeployment();
  return await contract.getAddress();
}

async function main(): Promise<void> {
  const didRegistry = await ethers.deployContract('DIDRegistry');
  await didRegistry.waitForDeployment();

  const auditTrail = await ethers.deployContract('AuditTrail');
  await auditTrail.waitForDeployment();

  const revocationRegistry = await ethers.deployContract('RevocationRegistry');
  await revocationRegistry.waitForDeployment();

  const ageCheckVerifier = await deployOptionalVerifier('AgeCheckVerifier');
  const stateCheckVerifier = await deployOptionalVerifier('StateCheckVerifier');
  const incomeCheckVerifier = await deployOptionalVerifier('IncomeCheckVerifier');

  const zkpVerifier = await ethers.deployContract('ZKPVerifier', [
    ageCheckVerifier,
    stateCheckVerifier,
    incomeCheckVerifier
  ]);
  await zkpVerifier.waitForDeployment();

  const chainId = Number(network.config.chainId ?? 31337);

  const output: LocalContractsFile = {
    didRegistry: await didRegistry.getAddress(),
    auditTrail: await auditTrail.getAddress(),
    revocationRegistry: await revocationRegistry.getAddress(),
    zkpVerifier: await zkpVerifier.getAddress(),
    chainId,
    generatedVerifiers: {
      ageCheck: ageCheckVerifier,
      stateCheck: stateCheckVerifier,
      incomeCheck: incomeCheckVerifier
    }
  };

  const outputPath = path.resolve(__dirname, '../../packages/vc-types/src/contracts.local.json');
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');

  console.log('Local deployment complete.');
  console.log(`DIDRegistry: ${output.didRegistry}`);
  console.log(`AuditTrail: ${output.auditTrail}`);
  console.log(`RevocationRegistry: ${output.revocationRegistry}`);
  console.log(`ZKPVerifier: ${output.zkpVerifier}`);
  console.log(`contracts.local.json written to: ${outputPath}`);
  console.log('For Sepolia deployment, use Remix IDE - see REMIX_DEPLOY.md');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown deploy-local error';
  console.error(`Deployment failed: ${message}`);
  process.exit(1);
});
