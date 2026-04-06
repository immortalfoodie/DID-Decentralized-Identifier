import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { restoreIdentityFromPrivateKey } from '../../agent';
import { ScreenShell } from '../../components/layout/ScreenShell';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useIdentityStore } from '../../stores/identityStore';
import { useRecoveryStore } from '../../stores/recoveryStore';
import { useTheme } from '../../theme/useTheme';

export function RecoveryRestoreScreen(): JSX.Element {
  const { colors, styles: themeStyles } = useTheme();

  const config = useRecoveryStore((state) => state.config);
  const isConfigured = useRecoveryStore((state) => state.isConfigured);
  const isRestoring = useRecoveryStore((state) => state.isRestoring);
  const restoreFromShares = useRecoveryStore((state) => state.restoreFromShares);
  const loadRecoveryConfig = useRecoveryStore((state) => state.loadRecoveryConfig);

  const setDid = useIdentityStore((state) => state.setDid);

  const [sharesInput, setSharesInput] = useState('');
  const [restoredDid, setRestoredDid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadRecoveryConfig();
  }, [loadRecoveryConfig]);

  const onRestore = async (): Promise<void> => {
    setError(null);
    setRestoredDid(null);

    try {
      const shares = sharesInput
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      const recoveredKey = await restoreFromShares(shares);
      const did = await restoreIdentityFromPrivateKey(recoveredKey);
      setDid(did);
      setRestoredDid(did);
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : 'Recovery restore failed.');
    }
  };

  return (
    <ScreenShell>
      <Text style={[styles.title, { color: colors.textPrimary }]}>RECOVERY RESTORE</Text>

      <Card>
        <Text style={{ color: colors.textSecondary }}>
          Paste decrypted guardian shares (one per line). Wallet will recombine the private key locally.
        </Text>

        {isConfigured && config ? (
          <Text style={{ color: colors.textSecondary, marginTop: 6 }}>
            Configured threshold: {config.threshold} of {config.totalShares}
          </Text>
        ) : (
          <Text style={{ color: colors.accentOrange, marginTop: 6 }}>No recovery configuration found on this device.</Text>
        )}
      </Card>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>SHARES</Text>
        <TextInput
          value={sharesInput}
          onChangeText={setSharesInput}
          multiline
          style={[themeStyles.input, styles.textarea]}
          placeholder="Share 1\nShare 2\nShare 3"
          placeholderTextColor={colors.textMuted}
        />
      </Card>

      {error ? <Text style={[styles.error, { color: colors.accentCoral }]}>{error}</Text> : null}

      {restoredDid ? (
        <Card>
          <Text style={[styles.label, { color: colors.textMuted }]}>RESTORED DID</Text>
          <Text style={{ color: colors.accentGreen, fontWeight: '800' }}>{restoredDid}</Text>
        </Card>
      ) : null}

      <View style={{ gap: 8 }}>
        <Button
          variant="primary"
          size="lg"
          label="Restore Wallet"
          loading={isRestoring}
          onPress={() => {
            void onRestore();
          }}
        />
        {restoredDid ? (
          <Button
            variant="purple"
            label="Go To Home"
            onPress={() => {
              router.replace('/(tabs)');
            }}
          />
        ) : null}
      </View>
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
  textarea: {
    minHeight: 140,
    textAlignVertical: 'top'
  },
  error: {
    fontWeight: '700'
  }
});
