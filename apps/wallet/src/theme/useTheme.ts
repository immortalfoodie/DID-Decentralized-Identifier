import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { badge, button, card, input } from './index';
import { useThemeContext } from './ThemeContext';

export function useTheme(): {
  colors: ReturnType<typeof useThemeContext>['colors'];
  isDark: boolean;
  toggleTheme: () => Promise<void>;
  styles: {
    card: ReturnType<typeof card>;
    input: ReturnType<typeof input>;
    buttonPrimary: ReturnType<typeof button>;
    buttonPurple: ReturnType<typeof button>;
    buttonDanger: ReturnType<typeof button>;
    buttonGhost: ReturnType<typeof button>;
    badgeValid: ReturnType<typeof badge>;
    badgeRevoked: ReturnType<typeof badge>;
    badgeExpired: ReturnType<typeof badge>;
    badgePending: ReturnType<typeof badge>;
  };
} {
  const { colors, isDark, toggleTheme } = useThemeContext();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: card(colors),
        input: input(colors),
        buttonPrimary: button(colors, 'primary'),
        buttonPurple: button(colors, 'purple'),
        buttonDanger: button(colors, 'danger'),
        buttonGhost: button(colors, 'ghost'),
        badgeValid: badge(colors, 'valid'),
        badgeRevoked: badge(colors, 'revoked'),
        badgeExpired: badge(colors, 'expired'),
        badgePending: badge(colors, 'pending')
      }),
    [colors]
  );

  return {
    colors,
    isDark,
    toggleTheme,
    styles
  };
}
