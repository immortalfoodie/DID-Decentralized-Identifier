import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import type { ShareResponse } from '@did-vault/vc-types';

import { generateZkProof } from '../api/issuerClient';
import { ScreenShell } from '../components/layout/ScreenShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ProofProgressBar } from '../components/ui/ProofProgressBar';
import { QRDisplay } from '../components/ui/QRDisplay';
import { useIdentityStore } from '../stores/identityStore';
import { useTheme } from '../theme/useTheme';

type CircuitId = 'age-check' | 'state-check' | 'income-check';

type ProofJob = {
  credentialId: string;
  verifierDid: string;
  purpose: string;
  nonce: string;
  circuitId: CircuitId;
  input:
    | { dateOfBirth: number; currentDate: number; minAgeSeconds: number }
    | { stateCode: number; allowedStateCode: number }
    | { annualIncome: number; maxBracket: number };
};

function parseJob(jobParam: string | undefined): ProofJob | null {
  if (!jobParam) {
    return null;
  }

  try {
    return JSON.parse(jobParam) as ProofJob;
  } catch {
    return null;
  }
}

function mapDisclosureType(circuitId: CircuitId): 'zkp-age' | 'zkp-state' | 'zkp-income' {
  if (circuitId === 'state-check') {
    return 'zkp-state';
  }

  if (circuitId === 'income-check') {
    return 'zkp-income';
  }

  return 'zkp-age';
}

export function ProofGenerateScreen(): JSX.Element {
  const { job } = useLocalSearchParams<{ job?: string }>();
  const proofJob = useMemo(() => parseJob(job), [job]);

  const { colors } = useTheme();
  const did = useIdentityStore((state) => state.did);

  const [progress, setProgress] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sharePayload, setSharePayload] = useState<string | null>(null);

  useEffect(() => {
    if (!proofJob || !did) {
      return;
    }

    setProgress(0.05);
    setError(null);
    setIsGenerating(true);

    const ticker = setInterval(() => {
      setProgress((value) => Math.min(0.95, value + 0.06));
    }, 350);

    void (async () => {
      try {
        const response = await generateZkProof({
          circuitId: proofJob.circuitId,
          input: proofJob.input as never
        });

        const shareResponse: ShareResponse = {
          version: 1,
          nonce: proofJob.nonce,
          disclosureType: mapDisclosureType(proofJob.circuitId),
          payload: response.payload,
          holderDid: did
        };

        setSharePayload(JSON.stringify(shareResponse));
        setProgress(1);
      } catch (proofError) {
        setError(proofError instanceof Error ? proofError.message : 'Proof generation failed.');
      } finally {
        clearInterval(ticker);
        setIsGenerating(false);
      }
    })();

    return () => clearInterval(ticker);
  }, [did, proofJob]);

  if (!proofJob) {
    return (
      <ScreenShell>
        <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '800' }}>Proof job payload is invalid.</Text>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <Text style={[styles.title, { color: colors.textPrimary }]}>PROOF GENERATION</Text>

      <Card>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>Circuit: {proofJob.circuitId}</Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>Verifier DID: {proofJob.verifierDid}</Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>Purpose: {proofJob.purpose}</Text>
      </Card>

      <ProofProgressBar progress={progress} />

      {error ? <Text style={[styles.error, { color: colors.accentCoral }]}>{error}</Text> : null}

      {isGenerating ? <Text style={{ color: colors.textSecondary }}>Generating witness and Groth16 proof...</Text> : null}

      {sharePayload ? (
        <QRDisplay title="Scan ZKP Share" value={sharePayload} />
      ) : (
        <Button
          variant="ghost"
          label="Retry"
          onPress={() => {
            setSharePayload(null);
            setError(null);
            setProgress(0);
            setIsGenerating(false);
          }}
        />
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 28,
    fontWeight: '900'
  },
  meta: {
    marginBottom: 4,
    fontWeight: '600'
  },
  error: {
    fontWeight: '700'
  }
});
