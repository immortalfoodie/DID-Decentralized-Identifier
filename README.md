<div align="center">

# DID Vault

### Decentralized identity infrastructure for issuance, verification, selective disclosure, and self-custody wallet flows.

[![Monorepo](https://img.shields.io/badge/monorepo-Turborepo-0f172a?style=for-the-badge&logo=turborepo)](https://turbo.build/repo)
[![Node](https://img.shields.io/badge/node-%3E%3D20-166534?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/typescript-5.x-1d4ed8?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Next.js](https://img.shields.io/badge/verifier-Next.js-111827?style=for-the-badge&logo=next.js)](https://nextjs.org)
[![Expo](https://img.shields.io/badge/wallet-Expo-0b1020?style=for-the-badge&logo=expo)](https://expo.dev)
[![Hardhat](https://img.shields.io/badge/contracts-Hardhat-f59e0b?style=for-the-badge)](https://hardhat.org)
[![Circom](https://img.shields.io/badge/zk-Circom%20%2B%20Groth16-0e7490?style=for-the-badge)](https://docs.circom.io)

</div>

## What This Repo Delivers

DID Vault is a monorepo that brings together everything needed for a modern decentralized identity stack:

- Credential issuance and revocation via issuer APIs.
- Verifiable credential checks and zero-knowledge proof validation.
- On-chain DID registry, revocation registry, and audit trails.
- Mobile wallet flows for identity ownership, selective sharing, and social recovery.

## System Architecture

```mermaid
flowchart LR
  Wallet[Wallet App\nExpo + React Native]
  Issuer[Issuer API\nExpress + Veramo]
  Verifier[Verifier Portal\nNext.js]
  Chain[(Ethereum / Hardhat\nDID + Audit + Revocation)]
  IPFS[(IPFS / Pinata)]
  ZK[Circom + snarkjs\nGroth16 Artifacts]

  Wallet -->|Credential request| Issuer
  Issuer -->|VC issuance + status list| Wallet
  Issuer -->|Publish status resources| IPFS
  Wallet -->|VC or ZKP presentation| Verifier
  Verifier -->|Resolve + verify| Issuer
  Verifier -->|Read on-chain status| Chain
  Issuer -->|Write audit / revocation| Chain
  Issuer -->|Generate proof assets| ZK
  Verifier -->|Proof verification| ZK
```

## Monorepo Layout

```text
.
|- apps/
|  |- issuer-api/
|  |- verifier-portal/
|  \- wallet/
|- contracts/
|- packages/
|  |- circuits/
|  |- crypto/
|  \- vc-types/
|- scripts/
|  \- bootstrap.sh
|- docker-compose.yml
|- .env.example
\- turbo.json
```

## Tech Stack

| Layer | Technology |
|---|---|
| Monorepo | npm workspaces, Turborepo |
| Contracts | Solidity, Hardhat, ethers |
| Backend | Node.js, Express, zod, Veramo |
| Verifier | Next.js App Router |
| Wallet | Expo Router, React Native, Zustand, SecureStore, SQLite |
| ZK | Circom, snarkjs (Groth16) |
| Shared | TypeScript strict mode |

## Quick Start

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment

```bash
cp .env.example .env
```

Populate required values in .env.

### 3) Build and test everything

```bash
npm run build
npm test
```

### 4) Run apps individually

```bash
npm run dev --workspace @did-vault/issuer-api
npm run dev --workspace @did-vault/verifier-portal
npm run dev --workspace @did-vault/wallet
```

## One-Command Bootstrap

```bash
bash scripts/bootstrap.sh
```

Useful options:

- Skip tests: RUN_TESTS=0 bash scripts/bootstrap.sh
- Build circuits too: BUILD_CIRCUITS=1 bash scripts/bootstrap.sh

## Docker Development Stack

```bash
docker compose up --build
```

| Service | Port | Purpose |
|---|---|---|
| hardhat-node | 8545 | Local chain |
| issuer-api | 4000 | VC issuance, revocation, proofs |
| verifier-portal | 3001 | Web verification portal |

Notes:

- issuer-api requires valid issuer, contract, and Pinata environment values.
- verifier-portal defaults to issuer API on http://localhost:4000.

## Workspace Commands

| Area | Command |
|---|---|
| All builds | npm run build |
| All tests | npm test |
| Turbo dev graph | npm run dev |
| Contracts node | npm run dev --workspace @did-vault/contracts |
| Contracts tests | npm run test --workspace @did-vault/contracts |
| Contracts local deploy | npm run deploy:local --workspace @did-vault/contracts |
| Issuer API | npm run dev --workspace @did-vault/issuer-api |
| Verifier portal | npm run dev --workspace @did-vault/verifier-portal |
| Wallet | npm run dev --workspace @did-vault/wallet |

## Environment Variables

Copy from .env.example and fill values for your environment.

| Group | Variables |
|---|---|
| Blockchain | SEPOLIA_RPC_URL, ISSUER_PRIVATE_KEY, ETHERSCAN_API_KEY |
| Contract addresses | CONTRACT_DID_REGISTRY, CONTRACT_AUDIT_TRAIL, CONTRACT_REVOCATION_REGISTRY, CONTRACT_ZKP_VERIFIER |
| Issuer + storage | PORT, ISSUER_DID, TX_JOURNAL_PATH, PINATA_API_KEY, PINATA_SECRET_KEY, PINATA_GATEWAY |
| Verifier public config | NEXT_PUBLIC_ISSUER_API_URL, NEXT_PUBLIC_SEPOLIA_RPC_URL, NEXT_PUBLIC_CONTRACT_DID_REGISTRY, NEXT_PUBLIC_CONTRACT_AUDIT_TRAIL, NEXT_PUBLIC_CONTRACT_REVOCATION_REGISTRY, NEXT_PUBLIC_CHAIN_ID |
| Wallet public config | EXPO_PUBLIC_ISSUER_API_URL, EXPO_PUBLIC_SEPOLIA_RPC_URL, EXPO_PUBLIC_CONTRACT_DID_REGISTRY, EXPO_PUBLIC_CONTRACT_AUDIT_TRAIL, EXPO_PUBLIC_CONTRACT_REVOCATION_REGISTRY, EXPO_PUBLIC_CHAIN_ID, EXPO_PUBLIC_ISSUER_HMAC_SECRET |

## Issuer API Endpoints

Base URL: http://localhost:4000

| Method | Endpoint | Description |
|---|---|---|
| GET | /health | Health check |
| POST | /v1/credentials/issue | Issue credential |
| POST | /v1/credentials/revoke | Revoke credential |
| GET | /v1/credentials/status/:listId/:index | Read status entry |
| GET | /v1/did/:did | Resolve DID |
| POST | /v1/proofs/generate | Generate ZKP |

## ZK Artifacts

Circuits live in packages/circuits/src:

- AgeCheck.circom
- StateCheck.circom
- IncomeCheck.circom

Build artifacts when needed:

```bash
cd packages/circuits
bash scripts/build.sh
```

## Security Notes

- Wallet private keys use platform secure storage.
- Credential state persists in local SQLite on device.
- Revocation flow uses issuer-auth HMAC in this implementation.
- Keep private keys and .env secrets out of source control.

## Known Notes

- snarkjs can emit a non-blocking web-worker warning in verifier production builds.
- Proof tests are skipped when circuit artifacts are absent.

## Deployment Reference

- Remix deployment guide: contracts/REMIX_DEPLOY.md

## Contributing

1. Fork or branch from main.
2. Run npm run build and npm test before submitting changes.
3. Keep secrets in local .env only.
