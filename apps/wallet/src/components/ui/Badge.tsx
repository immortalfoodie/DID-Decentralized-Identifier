import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../theme/useTheme';

type BadgeProps = {
  variant: 'valid' | 'revoked' | 'expired' | 'pending';
  label: string;
};

export function Badge({ variant, label }: BadgeProps): JSX.Element {
  const { colors, styles: themeStyles } = useTheme();

  const backgroundColor =
    variant === 'valid'
      ? colors.accentGreen
      : variant === 'revoked'
        ? colors.accentCoral
        : variant === 'expired'
          ? colors.accentOrange
          : colors.accentYellow;

  const textColor = variant === 'revoked' ? '#FFFFFF' : colors.textPrimary;

  return (
    <View style={[themeStyles.badgePending, { backgroundColor }]}> 
      <Text style={[styles.text, { color: textColor }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase'
  }
});
