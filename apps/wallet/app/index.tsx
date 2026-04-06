import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { getPrimaryDID } from '../src/agent';
import { useTheme } from '../src/theme/useTheme';

export default function IndexRoute(): JSX.Element {
  const { colors } = useTheme();
  const [target, setTarget] = useState<'/onboarding' | '/(tabs)' | null>(null);

  useEffect(() => {
    void (async () => {
      const did = await getPrimaryDID();
      setTarget(did ? '/(tabs)' : '/onboarding');
    })();
  }, []);

  if (!target) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bgPrimary,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8
        }}
      >
        <ActivityIndicator size="small" color={colors.accentPurple} />
        <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>Bootstrapping wallet...</Text>
      </View>
    );
  }

  return <Redirect href={target} />;
}
