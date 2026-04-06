import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from 'react-native-reanimated';

import type { StoredCredential } from '@did-vault/vc-types';

import { Badge } from './Badge';
import { Card } from './Card';
import { useTheme } from '../../theme/useTheme';

type CredentialCardProps = {
  credential: StoredCredential;
  index: number;
  onPress: () => void;
};

export function CredentialCard({ credential, index, onPress }: CredentialCardProps): JSX.Element {
  const { colors } = useTheme();
  const offset = useSharedValue(0);

  const stripeColor =
    credential.credentialType === 'AadhaarVC' ? colors.accentPurple : colors.accentCyan;

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }]
  }));

  const isRevoked = credential.revoked;

  return (
    <Animated.View entering={FadeInDown.delay(index * 80)} style={pressStyle}>
      <Card
        pressable
        onPress={() => {
          offset.value = withSpring(-2, { damping: 15, stiffness: 180 }, () => {
            offset.value = withSpring(0);
          });
          onPress();
        }}
        style={styles.card}
      >
        <View style={[styles.stripe, { backgroundColor: stripeColor }]} />
        <View style={styles.content}>
          <View style={styles.topRow}>
            <View style={[styles.iconSquare, { backgroundColor: stripeColor }]}>
              <Text style={{ fontWeight: '900' }}>{credential.credentialType === 'AadhaarVC' ? 'A' : 'P'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{credential.credentialType}</Text>
              <Text style={{ color: colors.textSecondary }}>{credential.issuerDid.slice(0, 24)}...</Text>
            </View>
            <Badge variant={isRevoked ? 'revoked' : 'valid'} label={isRevoked ? 'Revoked' : 'Valid'} />
          </View>

          <View style={styles.bottomRow}>
            <Text style={{ color: colors.textMuted }}>Issued: {new Date(credential.issuedAt).toDateString()}</Text>
            <Text style={{ color: colors.textMuted }}>#{credential.statusListIndex}</Text>
          </View>
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    paddingLeft: 0,
    paddingVertical: 0
  },
  stripe: {
    width: 6,
    height: '100%',
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0
  },
  content: {
    marginLeft: 12,
    padding: 12,
    gap: 10
  },
  topRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center'
  },
  iconSquare: {
    width: 34,
    height: 34,
    borderWidth: 2,
    borderColor: '#000',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: 16,
    fontWeight: '800'
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  }
});
