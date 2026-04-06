import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from './Card';
import { useTheme } from '../../theme/useTheme';

type ProofProgressBarProps = {
  progress: number;
};

const steps = [
  'LOADING CIRCUIT WASM',
  'PREPARING WITNESS',
  'GENERATING GROTH16 PROOF',
  'FINALIZING PAYLOAD'
];

export function ProofProgressBar({ progress }: ProofProgressBarProps): JSX.Element {
  const { colors } = useTheme();
  const [elapsedMs, setElapsedMs] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedMs(Date.now() - start);
      setStepIndex((value) => (value + 1) % steps.length);
    }, 700);

    return () => clearInterval(timer);
  }, []);

  return (
    <Card style={[styles.card, { borderColor: colors.accentPurple }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>GENERATING ZERO-KNOWLEDGE PROOF</Text>
      <Text style={{ color: colors.textSecondary, marginTop: 6 }}>{steps[stepIndex]}</Text>
      <View style={[styles.track, { borderColor: colors.border, backgroundColor: colors.bgSecondary }]}>
        <View style={[styles.fill, { width: `${Math.max(0, Math.min(100, progress * 100))}%`, backgroundColor: colors.accentYellow }]} />
      </View>
      <Text style={{ color: colors.textMuted, marginTop: 8 }}>Elapsed: {(elapsedMs / 1000).toFixed(1)}s</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8
  },
  title: {
    fontWeight: '800'
  },
  track: {
    height: 20,
    borderWidth: 3,
    marginTop: 6
  },
  fill: {
    height: '100%'
  }
});
