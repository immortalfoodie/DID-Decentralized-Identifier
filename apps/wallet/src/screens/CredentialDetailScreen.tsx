import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { StoredCredential } from '@did-vault/vc-types';

import { getCredential } from '../agent/sqliteStore';
import { ScreenShell } from '../components/layout/ScreenShell';
import { DIDDisplay } from '../components/ui/DIDDisplay';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useCredentialStore } from '../stores/credentialStore';
import { useTheme } from '../theme/useTheme';
import { decodeCredentialJwt } from '../utils/jwt';

function renderClaimEntries(subject: Record<string, unknown>): Array<{ key: string; value: string }> {
  return Object.entries(subject)
    .filter(([key]) => key !== 'id')
    .map(([key, value]) => ({
      key,
      value: typeof value === 'string' ? value : JSON.stringify(value)
    }));
}

export function CredentialDetailScreen(): JSX.Element {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const credentialId = decodeURIComponent(id ?? '');

  const { colors } = useTheme();
  const credentials = useCredentialStore((state) => state.credentials);
  const loadCredentials = useCredentialStore((state) => state.loadCredentials);
  const revokeCredential = useCredentialStore((state) => state.revokeCredential);
  const deleteCredentialFromStore = useCredentialStore((state) => state.deleteCredential);

  const [credential, setCredential] = useState<StoredCredential | null>(null);
  const [busyAction, setBusyAction] = useState<'none' | 'revoke' | 'delete'>('none');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadCredentials();
  }, [loadCredentials]);

  useEffect(() => {
    const fromStore = credentials.find((item) => item.id === credentialId);
    if (fromStore) {
      setCredential(fromStore);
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

  const decodedSubject = useMemo(() => {
    if (!credential) {
      return null;
    }

    try {
      const decoded = decodeCredentialJwt(credential.vcJwt);
      const subject = decoded.vc?.credentialSubject;

      if (!subject || typeof subject !== 'object') {
        return null;
      }

      return subject;
    } catch {
      return null;
    }
  }, [credential]);

  const claimEntries = decodedSubject ? renderClaimEntries(decodedSubject) : [];

  const onRevoke = async (): Promise<void> => {
    if (!credential) {
      return;
    }

    setError(null);
    setBusyAction('revoke');

    try {
      await revokeCredential(credential.id);
      await loadCredentials();
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : 'Revocation failed.');
    } finally {
      setBusyAction('none');
    }
  };

  const onDelete = async (): Promise<void> => {
    if (!credential) {
      return;
    }

    setBusyAction('delete');
    setError(null);

    try {
      await deleteCredentialFromStore(credential.id);
      router.back();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Delete failed.');
    } finally {
      setBusyAction('none');
    }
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
      <Text style={[styles.title, { color: colors.textPrimary }]}>CREDENTIAL DETAIL</Text>

      <Card>
        <View style={styles.headerRow}>
          <Text style={[styles.credentialType, { color: colors.textPrimary }]}>{credential.credentialType}</Text>
          <Badge variant={credential.revoked ? 'revoked' : 'valid'} label={credential.revoked ? 'Revoked' : 'Valid'} />
        </View>
        <Text style={{ color: colors.textSecondary, marginTop: 8 }}>Issued on {new Date(credential.issuedAt).toLocaleString()}</Text>
        <Text style={{ color: colors.textSecondary, marginTop: 4 }}>Status index: {credential.statusListIndex}</Text>
      </Card>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>ISSUER DID</Text>
        <DIDDisplay did={credential.issuerDid} size="lg" />
      </Card>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>CLAIMS</Text>
        <View style={{ gap: 8, marginTop: 8 }}>
          {claimEntries.length === 0 ? (
            <Text style={{ color: colors.textSecondary }}>No structured claim data found.</Text>
          ) : (
            claimEntries.map((entry) => (
              <View key={entry.key} style={styles.claimRow}>
                <Text style={[styles.claimKey, { color: colors.textPrimary }]}>{entry.key}</Text>
                <Text style={[styles.claimValue, { color: colors.textSecondary }]}>{entry.value}</Text>
              </View>
            ))
          )}
        </View>
      </Card>

      {error ? <Text style={[styles.error, { color: colors.accentCoral }]}>{error}</Text> : null}

      <View style={{ gap: 8 }}>
        <Button
          variant="primary"
          label="Share"
          onPress={() => {
            router.push(`/share/${encodeURIComponent(credential.id)}`);
          }}
        />
        <Button
          variant="purple"
          label="Create ZKP Disclosure"
          onPress={() => {
            router.push(`/zkp/${encodeURIComponent(credential.id)}`);
          }}
        />
        <Button
          variant="danger"
          loading={busyAction === 'revoke'}
          label="Revoke"
          onPress={() => {
            void onRevoke();
          }}
        />
        <Button
          variant="ghost"
          loading={busyAction === 'delete'}
          label="Delete Local Copy"
          onPress={() => {
            void onDelete();
          }}
        />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 28,
    fontWeight: '900'
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  credentialType: {
    fontSize: 22,
    fontWeight: '900'
  },
  label: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2
  },
  claimRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#B0B0B0',
    paddingBottom: 6
  },
  claimKey: {
    fontWeight: '800'
  },
  claimValue: {
    marginTop: 2
  },
  error: {
    fontWeight: '700'
  }
});
