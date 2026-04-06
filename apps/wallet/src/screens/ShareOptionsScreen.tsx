import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import type { ShareRequest, ShareResponse, StoredCredential } from '@did-vault/vc-types';

import { signPresentation } from '../agent';
import { getCredential } from '../agent/sqliteStore';
import { ScreenShell } from '../components/layout/ScreenShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { QRDisplay } from '../components/ui/QRDisplay';
import { useCredentialStore } from '../stores/credentialStore';
import { useIdentityStore } from '../stores/identityStore';
import { useTheme } from '../theme/useTheme';
import { nonce } from '../utils/time';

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

export function ShareOptionsScreen(): JSX.Element {
  const { id, request } = useLocalSearchParams<{ id?: string; request?: string }>();
  const credentialId = decodeURIComponent(id ?? '');
  const parsedRequest = useMemo(() => parseRequest(request), [request]);

  const { colors, styles: themeStyles } = useTheme();

  const did = useIdentityStore((state) => state.did);
  const credentials = useCredentialStore((state) => state.credentials);
  const loadCredentials = useCredentialStore((state) => state.loadCredentials);

  const [credential, setCredential] = useState<StoredCredential | null>(null);
  const [verifierDid, setVerifierDid] = useState(parsedRequest?.verifierDid ?? 'did:ethr:sepolia:0x1111111111111111111111111111111111111111');
  const [purpose, setPurpose] = useState(parsedRequest?.purpose ?? 'KYC verification');
  const [isGenerating, setIsGenerating] = useState(false);
  const [qrPayload, setQrPayload] = useState<string | null>(null);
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

  const onGenerateFullShare = async (): Promise<void> => {
    if (!credential || !did) {
      setError('Credential or DID unavailable.');
      return;
    }

    setError(null);
    setIsGenerating(true);

    try {
      const vpPayload = await signPresentation([{ vcJwt: credential.vcJwt, id: credential.id }], did);
      const response: ShareResponse = {
        version: 1,
        nonce: parsedRequest?.nonce ?? nonce(),
        disclosureType: 'full',
        payload: vpPayload,
        holderDid: did
      };

      setQrPayload(JSON.stringify(response));
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : 'Failed to generate share payload.');
    } finally {
      setIsGenerating(false);
    }
  };

  const onContinueToZkp = (): void => {
    const requestPayload: ShareRequest = {
      version: parsedRequest?.version ?? 1,
      credentialId,
      credentialType: credential?.credentialType ?? 'AadhaarVC',
      disclosureType: parsedRequest?.disclosureType ?? 'zkp-age',
      verifierDid,
      purpose,
      nonce: parsedRequest?.nonce ?? nonce(),
      expiresAt: parsedRequest?.expiresAt ?? Date.now() + 5 * 60 * 1000
    };

    router.push(`/zkp/${encodeURIComponent(credentialId)}?request=${encodeURIComponent(JSON.stringify(requestPayload))}`);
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
      <Text style={[styles.title, { color: colors.textPrimary }]}>SHARE OPTIONS</Text>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>VERIFIER DID</Text>
        <TextInput
          value={verifierDid}
          onChangeText={setVerifierDid}
          autoCapitalize="none"
          style={[themeStyles.input, styles.input]}
        />

        <Text style={[styles.label, { color: colors.textMuted, marginTop: 10 }]}>PURPOSE</Text>
        <TextInput value={purpose} onChangeText={setPurpose} style={[themeStyles.input, styles.input]} />
      </Card>

      {error ? <Text style={[styles.error, { color: colors.accentCoral }]}>{error}</Text> : null}

      <View style={{ gap: 8 }}>
        <Button
          variant="primary"
          label="Generate Full VC Share"
          loading={isGenerating}
          onPress={() => {
            void onGenerateFullShare();
          }}
        />
        <Button
          variant="purple"
          label="Generate ZKP Share"
          onPress={() => {
            onContinueToZkp();
          }}
        />
      </View>

      {qrPayload ? <QRDisplay title="Scan Full VC Share" value={qrPayload} /> : null}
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
  input: {
    minHeight: 48
  },
  error: {
    fontWeight: '700'
  }
});
