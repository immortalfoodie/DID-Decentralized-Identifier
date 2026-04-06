import fs from 'node:fs';
import path from 'node:path';

import type { ZKProofPayload } from '@did-vault/vc-types';

import {
  generateAgeProof,
  generateIncomeProof,
  generateStateProof,
  verifyAgeProof,
  verifyIncomeProof,
  verifyStateProof
} from '../src/prover';

const artifactsRoot = path.resolve(__dirname, '..', 'artifacts');
const requiredArtifacts = [
  path.join(artifactsRoot, 'AgeCheck', 'AgeCheck_js', 'AgeCheck.wasm'),
  path.join(artifactsRoot, 'AgeCheck', 'AgeCheck_final.zkey'),
  path.join(artifactsRoot, 'AgeCheck', 'vkey.json'),
  path.join(artifactsRoot, 'StateCheck', 'StateCheck_js', 'StateCheck.wasm'),
  path.join(artifactsRoot, 'StateCheck', 'StateCheck_final.zkey'),
  path.join(artifactsRoot, 'StateCheck', 'vkey.json'),
  path.join(artifactsRoot, 'IncomeCheck', 'IncomeCheck_js', 'IncomeCheck.wasm'),
  path.join(artifactsRoot, 'IncomeCheck', 'IncomeCheck_final.zkey'),
  path.join(artifactsRoot, 'IncomeCheck', 'vkey.json')
];

const artifactsAvailable = requiredArtifacts.every((artifactPath) => fs.existsSync(artifactPath));
const describeIfArtifacts = artifactsAvailable ? describe : describe.skip;

const ONE_DAY_SECONDS = 86_400;
const ADULT_AGE_SECONDS = 18 * 365 * ONE_DAY_SECONDS;

describeIfArtifacts('prover', () => {
  it('generates a valid age proof for an adult DOB', async () => {
    const now = Math.floor(Date.now() / 1000);
    const dob = now - 25 * 365 * ONE_DAY_SECONDS;

    const payload = await generateAgeProof(dob, now, ADULT_AGE_SECONDS);
    const valid = await verifyAgeProof(payload);

    expect(valid).toBe(true);
  });

  it('throws for minor age proof generation', async () => {
    const now = Math.floor(Date.now() / 1000);
    const dob = now - 10 * 365 * ONE_DAY_SECONDS;

    await expect(generateAgeProof(dob, now, ADULT_AGE_SECONDS)).rejects.toThrow(/minimum age/i);
  });

  it('returns false for tampered age proof signals', async () => {
    const now = Math.floor(Date.now() / 1000);
    const dob = now - 30 * 365 * ONE_DAY_SECONDS;

    const payload = await generateAgeProof(dob, now, ADULT_AGE_SECONDS);
    const tamperedSignals = [...payload.publicSignals];
    tamperedSignals[0] = (BigInt(tamperedSignals[0]) + 1n).toString();

    const tamperedPayload: ZKProofPayload = {
      ...payload,
      publicSignals: tamperedSignals
    };

    const valid = await verifyAgeProof(tamperedPayload);
    expect(valid).toBe(false);
  });

  it('accepts matching state code and rejects mismatch', async () => {
    const matching = await generateStateProof(27, 27);
    expect(await verifyStateProof(matching)).toBe(true);

    await expect(generateStateProof(27, 10)).rejects.toThrow(/does not match/i);
  });

  it('accepts income within bracket and rejects over-bracket', async () => {
    const payload = await generateIncomeProof(500_000, 1_000_000);
    expect(await verifyIncomeProof(payload)).toBe(true);

    await expect(generateIncomeProof(1_500_000, 1_000_000)).rejects.toThrow(/exceeds/i);
  });
});

if (!artifactsAvailable) {
  describe('prover artifacts availability', () => {
    it('skips proof tests when artifacts are missing', () => {
      expect(artifactsAvailable).toBe(false);
    });
  });
}
