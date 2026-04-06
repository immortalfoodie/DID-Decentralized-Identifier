import { access, readFile } from 'node:fs/promises';
import path from 'node:path';

import { groth16 } from 'snarkjs';

import type { ZKProofPayload } from '@did-vault/vc-types';

type CircuitId = ZKProofPayload['circuitId'];

type CircuitArtifacts = {
  dir: string;
  wasmPath: string;
  zkeyPath: string;
  vkeyPath: string;
};

const ARTIFACTS_ROOT = path.resolve(__dirname, '..', 'artifacts');
const BUILD_HINT =
  'Run "cd packages/circuits && bash scripts/build.sh" to generate missing artifacts.';

const CIRCUIT_ARTIFACTS: Record<CircuitId, CircuitArtifacts> = {
  'age-check': {
    dir: 'AgeCheck',
    wasmPath: 'AgeCheck_js/AgeCheck.wasm',
    zkeyPath: 'AgeCheck_final.zkey',
    vkeyPath: 'vkey.json'
  },
  'state-check': {
    dir: 'StateCheck',
    wasmPath: 'StateCheck_js/StateCheck.wasm',
    zkeyPath: 'StateCheck_final.zkey',
    vkeyPath: 'vkey.json'
  },
  'income-check': {
    dir: 'IncomeCheck',
    wasmPath: 'IncomeCheck_js/IncomeCheck.wasm',
    zkeyPath: 'IncomeCheck_final.zkey',
    vkeyPath: 'vkey.json'
  }
};

function getCircuitArtifacts(circuitId: CircuitId): {
  wasmFile: string;
  zkeyFile: string;
  vkeyFile: string;
} {
  const config = CIRCUIT_ARTIFACTS[circuitId];
  const circuitDir = path.join(ARTIFACTS_ROOT, config.dir);

  return {
    wasmFile: path.join(circuitDir, config.wasmPath),
    zkeyFile: path.join(circuitDir, config.zkeyPath),
    vkeyFile: path.join(circuitDir, config.vkeyPath)
  };
}

async function ensureArtifactExists(filePath: string, label: string): Promise<void> {
  try {
    await access(filePath);
  } catch {
    throw new Error(`Missing ${label} artifact at ${filePath}. ${BUILD_HINT}`);
  }
}

async function loadVerificationKey(circuitId: CircuitId): Promise<unknown> {
  const { vkeyFile } = getCircuitArtifacts(circuitId);
  await ensureArtifactExists(vkeyFile, `${circuitId} verification key`);

  try {
    const content = await readFile(vkeyFile, 'utf8');
    return JSON.parse(content) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown parse error';
    throw new Error(`Failed to load verification key at ${vkeyFile}: ${message}`);
  }
}

function assertNonNegativeInteger(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a non-negative integer.`);
  }
}

function normalizeProof(proof: {
  pi_a: string[];
  pi_b: string[][];
  pi_c: string[];
  protocol: string;
  curve: string;
}): ZKProofPayload['proof'] {
  return {
    pi_a: proof.pi_a.map((value) => String(value)),
    pi_b: proof.pi_b.map((row) => row.map((value) => String(value))),
    pi_c: proof.pi_c.map((value) => String(value)),
    protocol: String(proof.protocol),
    curve: String(proof.curve)
  };
}

async function generateProof(
  circuitId: CircuitId,
  input: Record<string, string | number | bigint>
): Promise<ZKProofPayload> {
  const { wasmFile, zkeyFile } = getCircuitArtifacts(circuitId);
  await ensureArtifactExists(wasmFile, `${circuitId} wasm`);
  await ensureArtifactExists(zkeyFile, `${circuitId} zkey`);

  const { proof, publicSignals } = await groth16.fullProve(input, wasmFile, zkeyFile);

  return {
    circuitId,
    version: 1,
    proof: normalizeProof(proof),
    publicSignals: publicSignals.map((value) => String(value))
  };
}

async function verifyProof(
  expectedCircuitId: CircuitId,
  payload: ZKProofPayload
): Promise<boolean> {
  if (payload.circuitId !== expectedCircuitId) {
    return false;
  }

  const verificationKey = await loadVerificationKey(expectedCircuitId);

  try {
    return await groth16.verify(verificationKey, payload.publicSignals, payload.proof);
  } catch {
    return false;
  }
}

export async function generateAgeProof(
  dob: number,
  currentDate: number,
  minAgeSeconds: number
): Promise<ZKProofPayload> {
  assertNonNegativeInteger('dob', dob);
  assertNonNegativeInteger('currentDate', currentDate);
  assertNonNegativeInteger('minAgeSeconds', minAgeSeconds);

  if (currentDate < dob) {
    throw new Error('currentDate must be greater than or equal to dateOfBirth.');
  }

  if (currentDate - dob < minAgeSeconds) {
    throw new Error('Subject does not meet the minimum age requirement.');
  }

  return generateProof('age-check', {
    dateOfBirth: dob,
    currentDate,
    minAgeSeconds
  });
}

export async function verifyAgeProof(payload: ZKProofPayload): Promise<boolean> {
  return verifyProof('age-check', payload);
}

export async function generateStateProof(
  stateCode: number,
  allowedStateCode: number
): Promise<ZKProofPayload> {
  assertNonNegativeInteger('stateCode', stateCode);
  assertNonNegativeInteger('allowedStateCode', allowedStateCode);

  if (stateCode !== allowedStateCode) {
    throw new Error('State code does not match the allowed state code.');
  }

  return generateProof('state-check', {
    stateCode,
    allowedStateCode
  });
}

export async function verifyStateProof(payload: ZKProofPayload): Promise<boolean> {
  return verifyProof('state-check', payload);
}

export async function generateIncomeProof(
  annualIncome: number,
  maxBracket: number
): Promise<ZKProofPayload> {
  assertNonNegativeInteger('annualIncome', annualIncome);
  assertNonNegativeInteger('maxBracket', maxBracket);

  if (annualIncome > maxBracket) {
    throw new Error('Income exceeds the allowed maximum bracket.');
  }

  return generateProof('income-check', {
    annualIncome,
    maxBracket
  });
}

export async function verifyIncomeProof(payload: ZKProofPayload): Promise<boolean> {
  return verifyProof('income-check', payload);
}
