import { Animated, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../theme/useTheme';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

type ToastProps = {
  visible: boolean;
  message: string;
  variant: ToastVariant;
  offset: Animated.Value;
};

export function Toast({ visible, message, variant, offset }: ToastProps): JSX.Element | null {
  const { colors } = useTheme();

  if (!visible) {
    return null;
  }

  const borderColor =
    variant === 'success'
      ? colors.accentGreen
      : variant === 'error'
        ? colors.accentCoral
        : variant === 'warning'
          ? colors.accentYellow
          : colors.accentCyan;

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY: offset }] }]}>
      <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.bgCard }]}> 
        <View style={[styles.leftStripe, { backgroundColor: borderColor }]} />
        <Text style={[styles.text, { color: colors.textPrimary }]}>{message}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    zIndex: 100
  },
  card: {
    borderWidth: 3,
    flexDirection: 'row',
    alignItems: 'center'
  },
  leftStripe: {
    width: 8,
    alignSelf: 'stretch'
  },
  text: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontWeight: '700'
  }
});
