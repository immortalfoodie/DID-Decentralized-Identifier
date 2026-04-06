import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenShell } from '../components/layout/ScreenShell';
import { DIDDisplay } from '../components/ui/DIDDisplay';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useIdentityStore } from '../stores/identityStore';
import { useTheme } from '../theme/useTheme';

export function KeyGenerationScreen(): JSX.Element {
  const { colors } = useTheme();
  const { did, isCreatingIdentity, identityError, initIdentity, clearError } = useIdentityStore();

  return (
    <ScreenShell>
      <Text style={[styles.title, { color: colors.textPrimary }]}>GENERATE YOUR DID KEYPAIR</Text>
      <Text style={[styles.copy, { color: colors.textSecondary }]}>A secp256k1 private key is created on-device and stored in secure enclave storage.</Text>

      <Card>
        <View style={styles.statusRow}>
          <Text style={[styles.statusLabel, { color: colors.textMuted }]}>STATUS</Text>
          <Text style={[styles.statusValue, { color: did ? colors.accentGreen : colors.accentOrange }]}>
            {did ? 'READY' : 'NOT GENERATED'}
          </Text>
        </View>

        {did ? (
          <View style={{ marginTop: 12, gap: 8 }}>
            <Text style={[styles.statusLabel, { color: colors.textMuted }]}>DID</Text>
            <DIDDisplay did={did} size="lg" />
          </View>
        ) : null}

        {identityError ? (
          <View style={[styles.errorBox, { borderColor: colors.accentCoral }]}>
            <Text style={{ color: colors.accentCoral, fontWeight: '700' }}>{identityError}</Text>
            <Button variant="ghost" label="Dismiss" onPress={() => clearError()} />
          </View>
        ) : null}
      </Card>

      {!did ? (
        <Button
          variant="purple"
          size="lg"
          label="Generate Keys"
          loading={isCreatingIdentity}
          onPress={() => {
            void initIdentity();
          }}
        />
      ) : (
        <Button
          variant="primary"
          size="lg"
          label="Continue To Wallet"
          onPress={() => {
            router.replace('/(tabs)');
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
  copy: {
    fontSize: 15,
    lineHeight: 22
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2
  },
  statusValue: {
    fontWeight: '900',
    fontSize: 14
  },
  errorBox: {
    marginTop: 14,
    borderWidth: 2,
    padding: 10,
    gap: 8
  }
});
