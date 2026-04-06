import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import type { ShareRequest, StoredCredential } from '@did-vault/vc-types';

import { getCredential } from '../agent/sqliteStore';
import { ScreenShell } from '../components/layout/ScreenShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useCredentialStore } from '../stores/credentialStore';
import { useTheme } from '../theme/useTheme';
import { decodeCredentialJwt } from '../utils/jwt';
import { nonce, nowUnixSeconds } from '../utils/time';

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

function parseRequest(input: string | undefined): ShareRequest | null {
  if (!input) {
    return null;
  }

  try {
    return JSON.parse(input) as ShareRequest;
  } catch {
    return null;
  }
}

function initialCircuit(disclosureType: ShareRequest['disclosureType'] | undefined): CircuitId {
  if (disclosureType === 'zkp-state') {
    return 'state-check';
  }

  if (disclosureType === 'zkp-income') {
    return 'income-check';
  }

  return 'age-check';
}

function getSubjectValues(credential: StoredCredential): {
  dob?: number;
  stateCode?: number;
  annualIncome?: number;
} {
  try {
    const decoded = decodeCredentialJwt(credential.vcJwt);
    const subject = decoded.vc?.credentialSubject as Record<string, unknown> | undefined;

    const dobRaw = subject?.dateOfBirth ?? subject?.dob ?? credential.meta.dateOfBirth ?? credential.meta.dob;
    const stateRaw = subject?.stateCode ?? credential.meta.stateCode;
    const annualIncomeRaw = subject?.annualIncome ?? credential.meta.annualIncome;

    return {
      dob: typeof dobRaw === 'number' ? dobRaw : undefined,
      stateCode: typeof stateRaw === 'number' ? stateRaw : undefined,
      annualIncome: typeof annualIncomeRaw === 'number' ? annualIncomeRaw : undefined
    };
  } catch {
    return {};
  }
}

export function ZKPOptionsScreen(): JSX.Element {
  const { id, request } = useLocalSearchParams<{ id?: string; request?: string }>();
  const credentialId = decodeURIComponent(id ?? '');
  const parsedRequest = useMemo(() => parseRequest(request), [request]);

  const { colors, styles: themeStyles } = useTheme();

  const credentials = useCredentialStore((state) => state.credentials);
  const loadCredentials = useCredentialStore((state) => state.loadCredentials);

  const [credential, setCredential] = useState<StoredCredential | null>(null);

  const [circuitId, setCircuitId] = useState<CircuitId>(initialCircuit(parsedRequest?.disclosureType));
  const [verifierDid, setVerifierDid] = useState(parsedRequest?.verifierDid ?? 'did:ethr:sepolia:0x1111111111111111111111111111111111111111');
  const [purpose, setPurpose] = useState(parsedRequest?.purpose ?? 'Selective disclosure');

  const [minAgeYears, setMinAgeYears] = useState('18');
  const [allowedStateCode, setAllowedStateCode] = useState('27');
  const [annualIncome, setAnnualIncome] = useState('500000');
  const [maxBracket, setMaxBracket] = useState('700000');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadCredentials();
  }, [loadCredentials]);

  useEffect(() => {
    const existing = credentials.find((item) => item.id === credentialId);
    if (existing) {
      setCredential(existing);
      return;
    }

    void (async () => {
      if (!credentialId) {
        return;
      }

      const row = await getCredential(credentialId);
      setCredential(row);
    })();
  }, [credentialId, credentials]);

  useEffect(() => {
    if (!credential) {
      return;
    }

    const values = getSubjectValues(credential);
    if (values.stateCode !== undefined) {
      setAllowedStateCode(String(values.stateCode));
    }

    if (values.annualIncome !== undefined) {
      setAnnualIncome(String(values.annualIncome));
    }
  }, [credential]);

  const onContinue = (): void => {
    if (!credential) {
      setError('Credential not available.');
      return;
    }

    const subjectValues = getSubjectValues(credential);
    let job: ProofJob;

    if (circuitId === 'age-check') {
      if (subjectValues.dob === undefined) {
        setError('DOB claim is missing for age proof.');
        return;
      }

      const minAgeSeconds = Number(minAgeYears) * 365 * 24 * 60 * 60;
      if (!Number.isFinite(minAgeSeconds) || minAgeSeconds <= 0) {
        setError('Enter a valid minimum age in years.');
        return;
      }

      job = {
        credentialId,
        verifierDid,
        purpose,
        nonce: parsedRequest?.nonce ?? nonce(),
        circuitId,
        input: {
          dateOfBirth: subjectValues.dob,
          currentDate: nowUnixSeconds(),
          minAgeSeconds
        }
      };
    } else if (circuitId === 'state-check') {
      if (subjectValues.stateCode === undefined) {
        setError('State claim is missing for state proof.');
        return;
      }

      const allowed = Number(allowedStateCode);
      if (!Number.isInteger(allowed) || allowed <= 0) {
        setError('Enter a valid allowed state code.');
        return;
      }

      job = {
        credentialId,
        verifierDid,
        purpose,
        nonce: parsedRequest?.nonce ?? nonce(),
        circuitId,
        input: {
          stateCode: subjectValues.stateCode,
          allowedStateCode: allowed
        }
      };
    } else {
      const income = Number(annualIncome);
      const max = Number(maxBracket);

      if (!Number.isInteger(income) || income < 0) {
        setError('Annual income must be a non-negative integer.');
        return;
      }

      if (!Number.isInteger(max) || max < 0) {
        setError('Max bracket must be a non-negative integer.');
        return;
      }

      job = {
        credentialId,
        verifierDid,
        purpose,
        nonce: parsedRequest?.nonce ?? nonce(),
        circuitId,
        input: {
          annualIncome: income,
          maxBracket: max
        }
      };
    }

    setError(null);
    router.push(`/proof-generate?job=${encodeURIComponent(JSON.stringify(job))}`);
  };

  if (!credential) {
    return (
      <ScreenShell>
        <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '800' }}>Credential not found.</Text>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <Text style={[styles.title, { color: colors.textPrimary }]}>ZKP DISCLOSURE OPTIONS</Text>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>CIRCUIT</Text>
        <View style={styles.circuitRow}>
          <Button variant={circuitId === 'age-check' ? 'primary' : 'ghost'} size="sm" label="Age" onPress={() => setCircuitId('age-check')} />
          <Button variant={circuitId === 'state-check' ? 'primary' : 'ghost'} size="sm" label="State" onPress={() => setCircuitId('state-check')} />
          <Button variant={circuitId === 'income-check' ? 'primary' : 'ghost'} size="sm" label="Income" onPress={() => setCircuitId('income-check')} />
        </View>

        <Text style={[styles.label, { color: colors.textMuted, marginTop: 10 }]}>VERIFIER DID</Text>
        <TextInput style={[themeStyles.input, styles.input]} value={verifierDid} onChangeText={setVerifierDid} autoCapitalize="none" />

        <Text style={[styles.label, { color: colors.textMuted, marginTop: 10 }]}>PURPOSE</Text>
        <TextInput style={[themeStyles.input, styles.input]} value={purpose} onChangeText={setPurpose} />

        {circuitId === 'age-check' ? (
          <View style={{ marginTop: 10 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>MIN AGE (YEARS)</Text>
            <TextInput style={[themeStyles.input, styles.input]} value={minAgeYears} onChangeText={setMinAgeYears} keyboardType="number-pad" />
          </View>
        ) : null}

        {circuitId === 'state-check' ? (
          <View style={{ marginTop: 10 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>ALLOWED STATE CODE</Text>
            <TextInput style={[themeStyles.input, styles.input]} value={allowedStateCode} onChangeText={setAllowedStateCode} keyboardType="number-pad" />
          </View>
        ) : null}

        {circuitId === 'income-check' ? (
          <View style={{ marginTop: 10, gap: 8 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>ANNUAL INCOME</Text>
            <TextInput style={[themeStyles.input, styles.input]} value={annualIncome} onChangeText={setAnnualIncome} keyboardType="number-pad" />
            <Text style={[styles.label, { color: colors.textMuted }]}>MAX BRACKET</Text>
            <TextInput style={[themeStyles.input, styles.input]} value={maxBracket} onChangeText={setMaxBracket} keyboardType="number-pad" />
          </View>
        ) : null}
      </Card>

      {error ? <Text style={[styles.error, { color: colors.accentCoral }]}>{error}</Text> : null}

      <Button variant="purple" size="lg" label="Generate Proof" onPress={onContinue} />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 28,
    fontWeight: '900'
  },
  label: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 4
  },
  circuitRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8
  },
  input: {
    minHeight: 48
  },
  error: {
    fontWeight: '700'
  }
});
