import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

export const dayColors = {
  bgPrimary: '#FFFEF0',
  bgSecondary: '#F5F0E8',
  bgCard: '#FFFFFF',
  accentPurple: '#7B2FBE',
  accentYellow: '#FFD60A',
  accentCyan: '#00E5FF',
  accentCoral: '#FF6B6B',
  accentGreen: '#06D6A0',
  accentOrange: '#FF9F1C',
  textPrimary: '#0A0A0A',
  textSecondary: '#3D3D3D',
  textMuted: '#6B6B6B',
  border: '#0A0A0A',
  shadow: '#0A0A0A'
};

export const nightColors = {
  bgPrimary: '#0D0D0D',
  bgSecondary: '#1A1A1A',
  bgCard: '#141414',
  accentPurple: '#B66FFF',
  accentYellow: '#FFE566',
  accentCyan: '#00E5FF',
  accentCoral: '#FF6B6B',
  accentGreen: '#06D6A0',
  accentOrange: '#FF9F1C',
  textPrimary: '#F5F5F0',
  textSecondary: '#CCCCCC',
  textMuted: '#888888',
  border: '#F5F5F0',
  shadow: '#7B2FBE'
};

export type ThemeColors = typeof dayColors;

export function card(colors: ThemeColors): ViewStyle {
  return {
    backgroundColor: colors.bgCard,
    borderWidth: 3,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 0
  };
}

export function button(
  colors: ThemeColors,
  variant: 'primary' | 'purple' | 'danger' | 'ghost'
): ViewStyle {
  const base: ViewStyle = {
    borderWidth: 3,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 0
  };

  const backgroundByVariant: Record<'primary' | 'purple' | 'danger' | 'ghost', string> = {
    primary: colors.accentYellow,
    purple: colors.accentPurple,
    danger: colors.accentCoral,
    ghost: 'transparent'
  };

  return {
    ...base,
    backgroundColor: backgroundByVariant[variant]
  };
}

export function input(colors: ThemeColors): TextStyle {
  return {
    borderWidth: 3,
    borderColor: colors.border,
    backgroundColor: colors.bgCard,
    color: colors.textPrimary,
    padding: 12,
    fontSize: 16,
    shadowColor: colors.shadow,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 0
  };
}

export function badge(
  colors: ThemeColors,
  variant: 'valid' | 'revoked' | 'expired' | 'pending'
): ViewStyle {
  const backgroundByVariant: Record<'valid' | 'revoked' | 'expired' | 'pending', string> = {
    valid: colors.accentGreen,
    revoked: colors.accentCoral,
    expired: colors.accentOrange,
    pending: colors.accentYellow
  };

  return {
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: backgroundByVariant[variant],
    paddingHorizontal: 10,
    paddingVertical: 4,
    shadowColor: colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 0
  };
}

export const commonStyles = StyleSheet.create({
  heading: {
    fontSize: 32,
    fontWeight: '900'
  },
  label: {
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontWeight: '700'
  },
  mono: {
    fontFamily: 'monospace',
    fontSize: 14
  }
});
