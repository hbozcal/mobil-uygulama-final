import { View, StyleSheet } from 'react-native';
import type { ListingStatus } from '../types';
import { colors, radii, spacing } from '../theme';
import { AppText } from './ui';

const STEPS: { key: ListingStatus; label: string }[] = [
  { key: 'open', label: 'Açık' },
  { key: 'responded', label: 'Yanıtlandı' },
  { key: 'completed', label: 'Tamamlandı' },
];

function rank(status: ListingStatus): number {
  if (status === 'completed') return 2;
  if (status === 'responded') return 1;
  return 0;
}

export function StatusStepper({ status }: { status: ListingStatus }) {
  const current = rank(status);
  return (
    <View
      style={styles.wrap}
      accessibilityRole="text"
      accessibilityLabel={`Durum: ${STEPS[current]?.label ?? status}`}
    >
      {STEPS.map((step, i) => {
        const done = i <= current;
        const active = i === current;
        return (
          <View key={step.key} style={styles.step}>
            <View
              style={[
                styles.dot,
                done && styles.dotDone,
                active && styles.dotActive,
              ]}
            />
            <AppText
              variant="caption"
              style={{
                ...styles.label,
                ...(done ? { color: colors.ink } : null),
                ...(active
                  ? { fontFamily: 'Inter_600SemiBold', color: colors.offer }
                  : null),
              }}
              numberOfLines={1}
            >
              {step.label}
            </AppText>
            {i < STEPS.length - 1 ? (
              <View style={[styles.line, i < current && styles.lineDone]} />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
    paddingVertical: spacing.sm,
  },
  step: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radii.full,
    backgroundColor: colors.line,
    marginBottom: 6,
  },
  dotDone: { backgroundColor: colors.offer },
  dotActive: {
    width: 12,
    height: 12,
    backgroundColor: colors.offer,
    borderWidth: 2,
    borderColor: colors.offerBg,
  },
  line: {
    position: 'absolute',
    top: 4,
    left: '55%',
    width: '90%',
    height: 2,
    backgroundColor: colors.line,
  },
  lineDone: { backgroundColor: colors.offer },
  label: {
    fontSize: 11,
    color: colors.mutedSoft,
    textAlign: 'center',
  },
});
