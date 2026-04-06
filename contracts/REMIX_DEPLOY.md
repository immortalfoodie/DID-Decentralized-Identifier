# Deploying DID Vault Contracts via Remix IDE

## Prerequisites
- MetaMask installed with Sepolia network configured
- Sepolia ETH in your wallet (get from faucet.sepolia.dev)
- Remix IDE open at remix.ethereum.org

## Deployment Order
Deploy contracts in this EXACT order (later contracts may depend on earlier ones):
1. DIDRegistry.sol
2. AuditTrail.sol
3. RevocationRegistry.sol
4. AgeCheckVerifier.sol (from packages/circuits/artifacts/)
5. StateCheckVerifier.sol
6. IncomeCheckVerifier.sol
7. ZKPVerifier.sol (pass verifier addresses to constructor)

## Steps for Each Contract
1. Open Remix IDE (remix.ethereum.org)
2. Create new file, paste the .sol file contents
3. Go to "Solidity Compiler" tab
   - Compiler: 0.8.20
   - EVM version: paris
   - Enable optimization: YES, runs: 200
   - Compile the contract
4. Go to "Deploy & Run Transactions" tab
   - Environment: Injected Provider - MetaMask
   - Confirm MetaMask is on Sepolia (chainId 11155111)
   - Select the contract from dropdown
   - Click Deploy
   - Confirm in MetaMask
5. Copy the deployed contract address
6. Paste into your .env file

## After All Contracts Deployed
Update .env with all addresses:
- CONTRACT_DID_REGISTRY=0x...
- CONTRACT_AUDIT_TRAIL=0x...
- CONTRACT_REVOCATION_REGISTRY=0x...
- CONTRACT_ZKP_VERIFIER=0x...

Also update:
- NEXT_PUBLIC_CONTRACT_DID_REGISTRY=0x...
- NEXT_PUBLIC_CONTRACT_AUDIT_TRAIL=0x...
- NEXT_PUBLIC_CONTRACT_REVOCATION_REGISTRY=0x...
- EXPO_PUBLIC_CONTRACT_DID_REGISTRY=0x...
- EXPO_PUBLIC_CONTRACT_AUDIT_TRAIL=0x...
- EXPO_PUBLIC_CONTRACT_REVOCATION_REGISTRY=0x...

## Verify on Etherscan (Optional but Recommended)
Go to sepolia.etherscan.io.
Find your contract and open "Verify & Publish".
Select "Solidity (Single file)", compiler 0.8.20, optimization 200.
Paste the source code.
This makes your contracts readable and trustworthy.
