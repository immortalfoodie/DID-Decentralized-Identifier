#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v npm >/dev/null 2>&1; then
  echo "Error: npm is not installed or not on PATH."
  exit 1
fi

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "Created .env from .env.example. Fill required values before starting apps."
fi

echo "Installing workspace dependencies..."
npm install

echo "Building all packages/apps..."
npm run build

if [ "${RUN_TESTS:-1}" = "1" ]; then
  echo "Running test suites..."
  npm test
fi

if [ "${BUILD_CIRCUITS:-0}" = "1" ]; then
  echo "Building circuits artifacts (this can take a while)..."
  (
    cd packages/circuits
    bash scripts/build.sh
  )
fi

echo "Bootstrap completed."
cat <<'EOF'

Next steps:
1. Update .env with contract addresses, issuer keys, and Pinata credentials.
2. Start issuer API: npm run dev --workspace @did-vault/issuer-api
3. Start verifier portal: npm run dev --workspace @did-vault/verifier-portal
4. Start wallet: npm run dev --workspace @did-vault/wallet

Optional Docker flow:
- docker compose up --build
EOF
