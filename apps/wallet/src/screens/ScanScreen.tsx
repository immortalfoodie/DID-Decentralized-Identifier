import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';

import type { ShareRequest } from '@did-vault/vc-types';

import { ScreenShell } from '../components/layout/ScreenShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useTheme } from '../theme/useTheme';

function isShareRequest(input: unknown): input is ShareRequest {
  if (!input || typeof input !== 'object') {
    return false;
  }

  const value = input as Partial<ShareRequest>;

  return (
    typeof value.credentialId === 'string' &&
    typeof value.verifierDid === 'string' &&
    typeof value.purpose === 'string' &&
    typeof value.nonce === 'string'
  );
}

export function ScanScreen(): JSX.Element {
  const { colors, styles: themeStyles } = useTheme();

  const [permission, requestPermission] = useCameraPermissions();
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualPayload, setManualPayload] = useState('');

  const handleRequestPayload = (payloadRaw: string): void => {
    try {
      const parsed = JSON.parse(payloadRaw);
      if (!isShareRequest(parsed)) {
        setError('QR payload is not a valid share request object.');
        return;
      }

      setError(null);
      setLocked(true);
      router.push(
        `/share/${encodeURIComponent(parsed.credentialId)}?request=${encodeURIComponent(JSON.stringify(parsed))}`
      );
    } catch {
      setError('Failed to parse scanned payload as JSON.');
    }
  };

  const onBarcodeScanned = ({ data }: BarcodeScanningResult): void => {
    if (locked) {
      return;
    }
    handleRequestPayload(data);
  };

  if (!permission) {
    return (
      <ScreenShell>
        <Text style={{ color: colors.textPrimary }}>Loading camera permissions...</Text>
      </ScreenShell>
    );
  }

  if (!permission.granted) {
    return (
      <ScreenShell>
        <Card>
          <Text style={[styles.title, { color: colors.textPrimary }]}>CAMERA ACCESS REQUIRED</Text>
          <Text style={{ color: colors.textSecondary, marginTop: 8 }}>
            Scan a verifier disclosure request QR to start selective sharing.
          </Text>
          <View style={{ marginTop: 12 }}>
            <Button
              variant="primary"
              label="Grant Camera Permission"
              onPress={() => {
                void requestPermission();
              }}
            />
          </View>
        </Card>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell scroll={false} style={styles.shell}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>SCAN VERIFIER REQUEST</Text>

      <View style={[styles.cameraFrame, { borderColor: colors.border }]}> 
        <CameraView style={styles.camera} facing="back" onBarcodeScanned={locked ? undefined : onBarcodeScanned} />
      </View>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>MANUAL PAYLOAD</Text>
        <TextInput
          style={[themeStyles.input, styles.payloadInput]}
          value={manualPayload}
          onChangeText={setManualPayload}
          multiline
          placeholder="Paste request JSON here"
          placeholderTextColor={colors.textMuted}
        />
        <View style={styles.buttonRow}>
          <Button
            variant="ghost"
            label="Reset Scanner"
            onPress={() => {
              setLocked(false);
              setError(null);
            }}
          />
          <Button
            variant="primary"
            label="Use Payload"
            onPress={() => {
              handleRequestPayload(manualPayload);
            }}
          />
        </View>
      </Card>

      {error ? <Text style={[styles.error, { color: colors.accentCoral }]}>{error}</Text> : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  shell: {
    gap: 12
  },
  title: {
    fontSize: 28,
    fontWeight: '900'
  },
  cameraFrame: {
    borderWidth: 4,
    overflow: 'hidden',
    height: 280
  },
  camera: {
    flex: 1
  },
  label: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 4
  },
  payloadInput: {
    minHeight: 110,
    textAlignVertical: 'top'
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8
  },
  error: {
    fontWeight: '700'
  }
});
