#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ARTIFACTS_DIR="$ROOT_DIR/artifacts"
CONTRACTS_DIR="$ROOT_DIR/../../contracts/contracts"
PTAU_DIR="$ARTIFACTS_DIR/powersoftau"
PTAU_0000="$PTAU_DIR/pot14_0000.ptau"
PTAU_0001="$PTAU_DIR/pot14_0001.ptau"
PTAU_FINAL="$PTAU_DIR/pot14_final.ptau"

if command -v circom >/dev/null 2>&1; then
  CIRCOM_BIN="circom"
elif command -v circom2 >/dev/null 2>&1; then
  CIRCOM_BIN="circom2"
else
  echo "ERROR: circom/circom2 binary not found in PATH."
  echo "Install circom and retry: https://docs.circom.io/getting-started/installation/"
  exit 1
fi

if ! command -v snarkjs >/dev/null 2>&1; then
  echo "ERROR: snarkjs not found in PATH. Install with: npm i -g snarkjs"
  exit 1
fi

mkdir -p "$ARTIFACTS_DIR" "$PTAU_DIR" "$CONTRACTS_DIR"

if [ ! -f "$PTAU_FINAL" ]; then
  echo "[1/4] Generating powers of tau files..."
  snarkjs powersoftau new bn128 14 "$PTAU_0000" -v
  snarkjs powersoftau contribute "$PTAU_0000" "$PTAU_0001" --name="did-vault-phase1" -v -e="did-vault-ptau-entropy"
  snarkjs powersoftau prepare phase2 "$PTAU_0001" "$PTAU_FINAL" -v
else
  echo "[1/4] Reusing existing powers of tau: $PTAU_FINAL"
fi

CIRCUITS=("AgeCheck" "StateCheck" "IncomeCheck")

for CIRCUIT in "${CIRCUITS[@]}"; do
  echo "[2/4] Compiling ${CIRCUIT}.circom"
  BUILD_DIR="$ARTIFACTS_DIR/$CIRCUIT"
  mkdir -p "$BUILD_DIR"

  "$CIRCOM_BIN" "$ROOT_DIR/src/${CIRCUIT}.circom" --r1cs --wasm --sym -o "$BUILD_DIR"

  R1CS="$BUILD_DIR/${CIRCUIT}.r1cs"
  ZKEY_0000="$BUILD_DIR/${CIRCUIT}_0000.zkey"
  ZKEY_FINAL="$BUILD_DIR/${CIRCUIT}_final.zkey"
  VKEY="$BUILD_DIR/vkey.json"
  SOLIDITY_VERIFIER="$CONTRACTS_DIR/${CIRCUIT}Verifier.sol"

  echo "[3/4] Running Groth16 setup for ${CIRCUIT}"
  snarkjs groth16 setup "$R1CS" "$PTAU_FINAL" "$ZKEY_0000"
  snarkjs zkey contribute "$ZKEY_0000" "$ZKEY_FINAL" --name="did-vault-${CIRCUIT}-contribution" -v -e="did-vault-${CIRCUIT}-entropy"
  snarkjs zkey export verificationkey "$ZKEY_FINAL" "$VKEY"

  echo "[4/4] Exporting Solidity verifier for ${CIRCUIT}"
  snarkjs zkey export solidityverifier "$ZKEY_FINAL" "$SOLIDITY_VERIFIER"

  if grep -q "contract Verifier" "$SOLIDITY_VERIFIER"; then
    sed -i.bak "s/contract Verifier/contract ${CIRCUIT}Verifier/g" "$SOLIDITY_VERIFIER"
    rm -f "$SOLIDITY_VERIFIER.bak"
  fi

done

echo "Circuit build completed."
echo "Artifacts: $ARTIFACTS_DIR"
echo "Solidity verifiers exported to: $CONTRACTS_DIR"
