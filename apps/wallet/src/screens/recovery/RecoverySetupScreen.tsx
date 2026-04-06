import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenShell } from '../../components/layout/ScreenShell';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useRecoveryStore } from '../../stores/recoveryStore';
import { useTheme } from '../../theme/useTheme';

type GuardianInput = {
  guardianDid: string;
  guardianPublicKeyHex: string;
};

function emptyGuardian(): GuardianInput {
  return {
    guardianDid: '',
    guardianPublicKeyHex: ''
  };
}

export function RecoverySetupScreen(): JSX.Element {
  const { colors, styles: themeStyles } = useTheme();

  const config = useRecoveryStore((state) => state.config);
  const isConfigured = useRecoveryStore((state) => state.isConfigured);
  const setupRecovery = useRecoveryStore((state) => state.setupRecovery);
  const loadRecoveryConfig = useRecoveryStore((state) => state.loadRecoveryConfig);

  const [guardians, setGuardians] = useState<GuardianInput[]>([emptyGuardian(), emptyGuardian(), emptyGuardian()]);
  const [threshold, setThreshold] = useState('2');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadRecoveryConfig();
  }, [loadRecoveryConfig]);

  const onSetGuardian = (index: number, field: keyof GuardianInput, value: string): void => {
    setGuardians((previous) =>
      previous.map((guardian, i) => (i === index ? { ...guardian, [field]: value } : guardian))
    );
  };

  const onConfigure = async (): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const clean = guardians
        .map((guardian) => ({
          guardianDid: guardian.guardianDid.trim(),
          guardianPublicKeyHex: guardian.guardianPublicKeyHex.trim().replace(/^0x/, '')
        }))
        .filter((guardian) => guardian.guardianDid.length > 0 && guardian.guardianPublicKeyHex.length > 0);

      if (clean.length < 2) {
        throw new Error('At least 2 guardians are required.');
      }

      await setupRecovery(clean, Number(threshold));
      void loadRecoveryConfig();
    } catch (setupError) {
      setError(setupError instanceof Error ? setupError.message : 'Recovery setup failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenShell>
      <Text style={[styles.title, { color: colors.textPrimary }]}>RECOVERY SETUP</Text>

      <Card>
        <Text style={{ color: colors.textSecondary }}>
          Configure guardian encrypted shares. Your private key is split with Shamir secret sharing.
        </Text>
      </Card>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>THRESHOLD</Text>
        <TextInput
          value={threshold}
          onChangeText={setThreshold}
          keyboardType="number-pad"
          style={[themeStyles.input, styles.input]}
        />

        <View style={styles.guardianList}>
          {guardians.map((guardian, index) => (
            <View key={`guardian-${index}`} style={styles.guardianRow}>
              <Text style={[styles.guardianTitle, { color: colors.textPrimary }]}>Guardian {index + 1}</Text>
              <TextInput
                value={guardian.guardianDid}
                onChangeText={(value) => onSetGuardian(index, 'guardianDid', value)}
                autoCapitalize="none"
                placeholder="did:ethr:sepolia:0x..."
                placeholderTextColor={colors.textMuted}
                style={[themeStyles.input, styles.input]}
              />
              <TextInput
                value={guardian.guardianPublicKeyHex}
                onChangeText={(value) => onSetGuardian(index, 'guardianPublicKeyHex', value)}
                autoCapitalize="none"
                placeholder="secp256k1 public key hex"
                placeholderTextColor={colors.textMuted}
                style={[themeStyles.input, styles.input]}
              />
            </View>
          ))}
        </View>

        <Button
          variant="ghost"
          label="Add Guardian"
          onPress={() => {
            setGuardians((previous) => [...previous, emptyGuardian()]);
          }}
        />
      </Card>

      {error ? <Text style={[styles.error, { color: colors.accentCoral }]}>{error}</Text> : null}

      <Button
        variant="purple"
        size="lg"
        loading={loading}
        label="Configure Recovery"
        onPress={() => {
          void onConfigure();
        }}
      />

      {isConfigured && config ? (
        <Card>
          <Text style={[styles.label, { color: colors.textMuted }]}>ENCRYPTED SHARES</Text>
          <Text style={{ color: colors.textSecondary, marginBottom: 8 }}>
            Threshold {config.threshold} of {config.totalShares}
          </Text>

          <View style={{ gap: 10 }}>
            {config.guardianShares.map((share) => (
              <View key={`${share.guardianDid}-${share.shareIndex}`} style={styles.shareRow}>
                <Text style={[styles.guardianTitle, { color: colors.textPrimary }]}>{share.guardianDid}</Text>
                <Text style={[styles.shareText, { color: colors.textSecondary }]}>{share.encryptedShare}</Text>
                <Button
                  variant="ghost"
                  size="sm"
                  label="Copy Share"
                  onPress={() => {
                    void Clipboard.setStringAsync(share.encryptedShare);
                  }}
                />
              </View>
            ))}
          </View>
        </Card>
      ) : null}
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
  guardianList: {
    gap: 10,
    marginTop: 10,
    marginBottom: 10
  },
  guardianRow: {
    gap: 8,
    borderWidth: 2,
    borderColor: '#8E8E8E',
    padding: 8
  },
  guardianTitle: {
    fontWeight: '800'
  },
  shareRow: {
    borderWidth: 2,
    borderColor: '#8E8E8E',
    padding: 8,
    gap: 8
  },
  shareText: {
    fontFamily: 'monospace',
    fontSize: 12
  },
  error: {
    fontWeight: '700'
  }
});
