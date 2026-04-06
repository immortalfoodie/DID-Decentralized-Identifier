import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { resolveDID } from '../api/issuerClient';
import { ScreenShell } from '../components/layout/ScreenShell';
import { DIDDisplay } from '../components/ui/DIDDisplay';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useIdentityStore } from '../stores/identityStore';
import { useTheme } from '../theme/useTheme';

export function SettingsScreen(): JSX.Element {
  const { colors } = useTheme();
  const did = useIdentityStore((state) => state.did);
  const [didHealth, setDidHealth] = useState<'idle' | 'checking' | 'ok' | 'fail'>('idle');

  const checkDidResolution = async (): Promise<void> => {
    if (!did) {
      return;
    }

    setDidHealth('checking');

    try {
      await resolveDID(did);
      setDidHealth('ok');
    } catch {
      setDidHealth('fail');
    }
  };

  return (
    <ScreenShell>
      <View style={styles.headingRow}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>SETTINGS</Text>
        <ThemeToggle />
      </View>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>WALLET DID</Text>
        {did ? <DIDDisplay did={did} size="lg" /> : <Text style={{ color: colors.textSecondary }}>No DID found.</Text>}

        <View style={{ marginTop: 12 }}>
          <Button
            variant="ghost"
            label={didHealth === 'checking' ? 'Checking DID...' : 'Resolve DID Document'}
            loading={didHealth === 'checking'}
            onPress={() => {
              void checkDidResolution();
            }}
          />
          {didHealth === 'ok' ? <Text style={[styles.ok, { color: colors.accentGreen }]}>DID resolution successful.</Text> : null}
          {didHealth === 'fail' ? <Text style={[styles.error, { color: colors.accentCoral }]}>DID resolution failed.</Text> : null}
        </View>
      </Card>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>RECOVERY</Text>
        <View style={{ gap: 8, marginTop: 8 }}>
          <Button
            variant="purple"
            label="Configure Guardians"
            onPress={() => {
              router.push('/recovery/setup');
            }}
          />
          <Button
            variant="primary"
            label="Restore From Shares"
            onPress={() => {
              router.push('/recovery/restore');
            }}
          />
        </View>
      </Card>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  title: {
    fontSize: 30,
    fontWeight: '900'
  },
  label: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.2
  },
  ok: {
    marginTop: 8,
    fontWeight: '700'
  },
  error: {
    marginTop: 8,
    fontWeight: '700'
  }
});
