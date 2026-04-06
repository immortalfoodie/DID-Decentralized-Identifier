import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { hashCredentialId } from '@did-vault/crypto';
import type { AuditLogEntry } from '@did-vault/vc-types';

import { getAuditLogs } from '../api/contractClient';
import { ScreenShell } from '../components/layout/ScreenShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useCredentialStore } from '../stores/credentialStore';
import { useTheme } from '../theme/useTheme';

export function AuditScreen(): JSX.Element {
  const { colors } = useTheme();

  const loadCredentials = useCredentialStore((state) => state.loadCredentials);

  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = async (): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      await loadCredentials();
      const latest = useCredentialStore.getState().credentials;
      const hashes = latest.map((credential) => hashCredentialId(credential.id));
      const rows = await getAuditLogs(hashes);
      const sorted = [...rows].sort((a, b) => b.timestamp - a.timestamp);
      setEntries(sorted);
    } catch (auditError) {
      setError(auditError instanceof Error ? auditError.message : 'Failed to fetch audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <ScreenShell>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>AUDIT TRAIL</Text>
        <Button variant="ghost" size="sm" label="Refresh" loading={loading} onPress={() => void refresh()} />
      </View>

      {error ? <Text style={[styles.error, { color: colors.accentCoral }]}>{error}</Text> : null}

      <View style={{ gap: 10 }}>
        {entries.length === 0 ? (
          <Card>
            <Text style={{ color: colors.textSecondary }}>No on-chain access logs found for current credentials.</Text>
          </Card>
        ) : (
          entries.map((entry) => (
            <Card key={`${entry.txHash}-${entry.blockNumber}`}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Credential Hash</Text>
              <Text style={[styles.mono, { color: colors.textPrimary }]}>{entry.credentialIdHash}</Text>

              <Text style={[styles.label, { color: colors.textMuted, marginTop: 8 }]}>Verifier Hash</Text>
              <Text style={[styles.mono, { color: colors.textPrimary }]}>{entry.verifierDidHash}</Text>

              <Text style={[styles.meta, { color: colors.textSecondary, marginTop: 8 }]}>Block: {entry.blockNumber}</Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>Tx: {entry.txHash}</Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>Time: {new Date(entry.timestamp * 1000).toLocaleString()}</Text>
            </Card>
          ))
        )}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  title: {
    fontSize: 28,
    fontWeight: '900'
  },
  error: {
    fontWeight: '700'
  },
  label: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2
  },
  mono: {
    fontFamily: 'monospace',
    fontSize: 12,
    marginTop: 2
  },
  meta: {
    fontWeight: '600'
  }
});
