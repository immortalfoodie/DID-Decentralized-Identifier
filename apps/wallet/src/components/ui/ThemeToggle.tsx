import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from '../../theme/useTheme';

export function ThemeToggle(): JSX.Element {
  const { isDark, toggleTheme, colors } = useTheme();

  return (
    <Pressable
      onPress={() => {
        void toggleTheme();
      }}
      style={[styles.button, { borderColor: colors.border, backgroundColor: colors.bgCard }]}
    >
      <Text style={{ color: colors.textPrimary, fontSize: 16 }}>{isDark ? 'SUN' : 'MOON'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
