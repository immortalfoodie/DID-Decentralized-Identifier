import { Tabs } from 'expo-router';

import { useTheme } from '../../src/theme/useTheme';

export default function TabsLayout(): JSX.Element {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.textPrimary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.bgCard,
          borderTopColor: colors.border,
          borderTopWidth: 3,
          height: 68,
          paddingBottom: 8,
          paddingTop: 8
        },
        tabBarLabelStyle: {
          fontWeight: '800',
          fontSize: 11,
          letterSpacing: 0.8
        }
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'HOME' }} />
      <Tabs.Screen name="scan" options={{ title: 'SCAN' }} />
      <Tabs.Screen name="audit" options={{ title: 'AUDIT' }} />
      <Tabs.Screen name="settings" options={{ title: 'SETTINGS' }} />
    </Tabs>
  );
}
