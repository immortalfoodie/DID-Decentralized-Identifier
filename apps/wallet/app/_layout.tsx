import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider } from '../src/theme/ThemeContext';

export default function RootLayout(): JSX.Element {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="key-generation" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="credential/[id]" />
          <Stack.Screen name="share/[id]" />
          <Stack.Screen name="zkp/[id]" />
          <Stack.Screen name="proof-generate" />
          <Stack.Screen name="recovery/setup" />
          <Stack.Screen name="recovery/restore" />
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
