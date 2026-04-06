import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../theme/useTheme';

type DIDDisplayProps = {
  did: string;
  size: 'sm' | 'lg';
};

function truncateDid(did: string): string {
  if (did.length <= 28) {
    return did;
  }
  return `${did.slice(0, 16)}...${did.slice(-8)}`;
}

export function DIDDisplay({ did, size }: DIDDisplayProps): JSX.Element {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);

  const onCopy = async (): Promise<void> => {
    await Clipboard.setStringAsync(did);
    setCopied(true);
    setTimeout(() => setCopied(false), 400);
  };

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.text,
          {
            color: copied ? colors.accentGreen : colors.textPrimary,
            fontSize: size === 'lg' ? 14 : 12
          }
        ]}
      >
        {size === 'lg' ? did : truncateDid(did)}
      </Text>
      <Pressable style={[styles.copyButton, { borderColor: colors.border }]} onPress={onCopy}>
        <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>COPY</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap'
  },
  text: {
    fontFamily: 'monospace',
    flexShrink: 1
  },
  copyButton: {
    borderWidth: 2,
    paddingHorizontal: 10,
    paddingVertical: 4
  }
});
