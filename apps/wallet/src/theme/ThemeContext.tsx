import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { dayColors, nightColors, type ThemeColors } from './index';

type ThemeContextValue = {
  colors: ThemeColors;
  isDark: boolean;
  toggleTheme: () => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_KEY = 'did-vault-theme';

export function ThemeProvider({ children }: { children: React.ReactNode }): JSX.Element {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    void (async () => {
      const stored = await AsyncStorage.getItem(THEME_KEY);
      setIsDark(stored === 'dark');
    })();
  }, []);

  const toggleTheme = async (): Promise<void> => {
    const next = !isDark;
    setIsDark(next);
    await AsyncStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      colors: isDark ? nightColors : dayColors,
      isDark,
      toggleTheme
    }),
    [isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useThemeContext must be used within ThemeProvider.');
  }
  return context;
}
