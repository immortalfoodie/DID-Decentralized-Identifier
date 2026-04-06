# DID Vault

A production-grade, monorepo implementation of a decentralized identity vault for Indian identity credentials (Aadhaar and PAN), selective disclosure, on-chain auditability, and social-recovery wallet flows.

The repository includes:
- A shared type system and crypto primitives.
- Circom circuits and Groth16 proof tooling.
- Solidity smart contracts for DID registry, audit trails, and revocation.
- An issuer API for VC issuance/revocation/status and server-side ZKP generation.
- A verifier portal for full VC and ZKP verification.
- A mobile wallet (Expo/React Native) with self-custody DID, credential management, selective sharing, scan flows, and guardian recovery.

## Stack

- Monorepo: npm workspaces + Turborepo
- Shared packages: TypeScript strict mode
- Smart contracts: Solidity + Hardhat + ethers
- ZKP: Circom + snarkjs (Groth16)
- Backend: Express + zod + Veramo
- Verifier app: Next.js App Router
- Wallet app: Expo Router + React Native + Zustand + SecureStore + SQLite

## Repository Layout

```text
.
├─ apps/
│  ├─ issuer-api/
│  ├─ verifier-portal/
│  └─ wallet/
├─ contracts/
├─ packages/
│  ├─ vc-types/
│  ├─ crypto/
│  └─ circuits/
├─ scripts/
│  └─ bootstrap.sh
├─ docker-compose.yml
├─ .env.example
└─ turbo.json
```

## Prerequisites

- Node.js 20+
- npm 10+
- Bash (for `scripts/bootstrap.sh` and circuits build script)
- For wallet:
  - Expo CLI support (`npx expo`)
  - Android Studio / Xcode / Expo Go as needed
- For circuit artifact generation:
  - Circom + snarkjs toolchain dependencies used by `packages/circuits/scripts/build.sh`

## Quick Start

### 1. Install

```bash
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Fill all required values in `.env` (see Env Reference below).

### 3. Build and Test

```bash
npm run build
npm test
```

### 4. Run Services

```bash
npm run dev --workspace @did-vault/issuer-api
npm run dev --workspace @did-vault/verifier-portal
npm run dev --workspace @did-vault/wallet
```

## Bootstrap Script

Use the helper script for first-time setup:

```bash
bash scripts/bootstrap.sh
```

Optional flags:
- `RUN_TESTS=0 bash scripts/bootstrap.sh`
- `BUILD_CIRCUITS=1 bash scripts/bootstrap.sh`

## Docker Compose (API + Verifier + Hardhat Node)

A development compose file is included:

```bash
docker compose up --build
```

Services:
- `hardhat-node` on `8545`
- `issuer-api` on `4000`
- `verifier-portal` on `3001`

Notes:
- `issuer-api` still requires valid issuer + contract + Pinata env values.
- For browser-based verifier requests, `NEXT_PUBLIC_ISSUER_API_URL` defaults to `http://localhost:4000`.

## Env Reference

Copy from `.env.example` and populate.

### Blockchain / Contracts
- `SEPOLIA_RPC_URL`
- `ISSUER_PRIVATE_KEY`
- `ETHERSCAN_API_KEY`
- `CONTRACT_DID_REGISTRY`
- `CONTRACT_AUDIT_TRAIL`
- `CONTRACT_REVOCATION_REGISTRY`
- `CONTRACT_ZKP_VERIFIER`

### Issuer API / IPFS
- `PORT` (default `4000`)
- `ISSUER_DID` (optional, derived from private key if omitted)
- `PINATA_API_KEY`
- `PINATA_SECRET_KEY`
- `PINATA_GATEWAY` (optional)

### Verifier Portal (`NEXT_PUBLIC_*`)
- `NEXT_PUBLIC_ISSUER_API_URL`
- `NEXT_PUBLIC_SEPOLIA_RPC_URL`
- `NEXT_PUBLIC_CONTRACT_DID_REGISTRY`
- `NEXT_PUBLIC_CONTRACT_AUDIT_TRAIL`
- `NEXT_PUBLIC_CONTRACT_REVOCATION_REGISTRY`
- `NEXT_PUBLIC_CHAIN_ID`

### Wallet (`EXPO_PUBLIC_*`)
- `EXPO_PUBLIC_ISSUER_API_URL`
- `EXPO_PUBLIC_SEPOLIA_RPC_URL`
- `EXPO_PUBLIC_CONTRACT_DID_REGISTRY`
- `EXPO_PUBLIC_CONTRACT_AUDIT_TRAIL`
- `EXPO_PUBLIC_CONTRACT_REVOCATION_REGISTRY`
- `EXPO_PUBLIC_CHAIN_ID`
- `EXPO_PUBLIC_ISSUER_HMAC_SECRET` (demo convenience for issuer-authenticated revocation requests)

## Contracts

Implemented in `contracts/contracts`:
- `DIDRegistry.sol`
- `AuditTrail.sol`
- `RevocationRegistry.sol`
- `ZKPVerifier.sol`

Local usage:

```bash
npm run dev --workspace @did-vault/contracts
npm run deploy:local --workspace @did-vault/contracts
npm run test --workspace @did-vault/contracts
```

Sepolia deployment guidance (Remix-based) is documented in:
- `contracts/REMIX_DEPLOY.md`

## Issuer API Endpoints

Base URL: `http://localhost:4000`

- `POST /v1/credentials/issue`
- `POST /v1/credentials/revoke`
- `GET /v1/credentials/status/:listId/:index`
- `GET /v1/did/:did`
- `POST /v1/proofs/generate`
- `GET /health`

## Circuits and ZKP Artifacts

Circuits are in `packages/circuits/src`:
- `AgeCheck.circom`
- `StateCheck.circom`
- `IncomeCheck.circom`

Build artifacts (if missing):

```bash
cd packages/circuits
bash scripts/build.sh
```

This produces wasm/zkey/vkey assets used by server-side proof generation and verifier checks.

## Wallet Flows

Implemented route/screen stack includes:
- Onboarding + key generation
- Home issuance + credential list/detail
- Share options (full VC or ZKP)
- ZKP options + proof generation progress + QR output
- Verifier request scanner
- Audit log viewer
- Theme + settings
- Recovery setup + restore

## Security Notes

- Private keys are stored using Expo SecureStore.
- Credential records are persisted in local SQLite.
- Revocation endpoint uses issuer-auth HMAC; wallet support uses env-configured demo secret.
- Server-side proof generation requires trusted issuer API infrastructure and circuit artifacts.

## Known Warnings / Limitations

- Verifier production build may show a non-blocking `web-worker` warning from `snarkjs` dependency graph.
- Circuit proof tests are skipped when artifacts are absent.
- Wallet revocation flow is demo-oriented due shared HMAC secret distribution.

## Validation Status

Current workspace validation commands are green:

```bash
npm run build
npm test
```

All packages build and test successfully in this repository state.
