import * as Clipboard from 'expo-clipboard';
import { Share, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Button } from './Button';
import { Card } from './Card';
import { useTheme } from '../../theme/useTheme';

type QRDisplayProps = {
  value: string;
  title: string;
  size?: number;
};

export function QRDisplay({ value, title, size = 220 }: QRDisplayProps): JSX.Element {
  const { colors } = useTheme();

  return (
    <Card style={{ alignItems: 'center', gap: 12 }}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title.toUpperCase()}</Text>
      <View style={[styles.qrFrame, { borderColor: colors.border, backgroundColor: '#FFFFFF' }]}>
        <QRCode value={value} size={size} />
      </View>
      <View style={{ width: '100%', gap: 8 }}>
        <Button
          variant="ghost"
          label="Copy"
          onPress={() => {
            void Clipboard.setStringAsync(value);
          }}
        />
        <Button
          variant="primary"
          label="Share"
          onPress={() => {
            void Share.share({ message: value });
          }}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: {
    fontWeight: '800',
    letterSpacing: 1.2
  },
  qrFrame: {
    borderWidth: 4,
    padding: 10
  }
});
