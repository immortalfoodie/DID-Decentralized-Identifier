import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenShell } from '../components/layout/ScreenShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useTheme } from '../theme/useTheme';

export function OnboardingScreen(): JSX.Element {
  const { colors } = useTheme();

  return (
    <ScreenShell>
      <View style={styles.hero}> 
        <Text style={[styles.kicker, { color: colors.accentPurple }]}>DID VAULT WALLET</Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>YOUR IDENTITY, YOUR KEYS</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Issue, store, selectively disclose, and recover credentials with sovereign key custody.</Text>
      </View>

      <Card>
        <View style={styles.points}>
          <Text style={[styles.point, { color: colors.textPrimary }]}>1. Generate an on-device did:ethr identity.</Text>
          <Text style={[styles.point, { color: colors.textPrimary }]}>2. Receive encrypted credentials from issuer services.</Text>
          <Text style={[styles.point, { color: colors.textPrimary }]}>3. Share full VC or produce zero-knowledge proofs.</Text>
          <Text style={[styles.point, { color: colors.textPrimary }]}>4. Configure guardian-based Shamir recovery.</Text>
        </View>
      </Card>

      <Button
        variant="primary"
        size="lg"
        label="Start Setup"
        onPress={() => {
          router.push('/key-generation');
        }}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: 8
  },
  kicker: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.4
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 40
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22
  },
  points: {
    gap: 10
  },
  point: {
    fontWeight: '700',
    lineHeight: 20
  }
});
