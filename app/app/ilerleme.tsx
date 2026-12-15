import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Surface } from '../src/components/ui';
import { getOverallProgress, getPhaseProgress, PHASES } from '../src/data/phases';
import { t } from '../src/i18n';
import { colors, radii, spacing } from '../src/theme';

function CheckRow({ label, done }: { label: string; done: boolean }) {
  return (
    <View style={styles.itemRow}>
      <Ionicons
        name={done ? 'checkmark-circle' : 'ellipse-outline'}
        size={20}
        color={done ? colors.offer : colors.mutedSoft}
        accessibilityElementsHidden
      />
      <AppText variant="body" style={done ? styles.itemLabelDone : styles.itemLabel}>
        {label}
      </AppText>
    </View>
  );
}

export default function IlerlemeScreen() {
  const overall = getOverallProgress();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={styles.wrap}
    >
      <AppText variant="caption" style={styles.lead}>
        {t('ilerleme.lead')}
      </AppText>

      <Surface style={styles.summary}>
        <AppText variant="label">{t('ilerleme.summaryLabel')}</AppText>
        <AppText variant="title" style={{ marginTop: 6 }}>
          %{overall.percent}
        </AppText>
        <AppText variant="caption" style={{ marginTop: 4 }}>
          {t('ilerleme.summaryCount', { done: overall.done, total: overall.total })}
        </AppText>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${overall.percent}%` }]} />
        </View>
      </Surface>

      {PHASES.map((phase) => {
        const p = getPhaseProgress(phase);
        const active = phase.id === 'faz1';
        return (
          <Surface key={phase.id} style={active ? styles.phaseActiveCard : styles.phaseCard}>
            <View style={styles.phaseHeader}>
              <AppText variant="headline">{phase.title}</AppText>
              <AppText variant="caption" style={{ color: colors.mutedSoft }}>
                {p.done}/{p.total}
              </AppText>
            </View>
            {active ? (
              <AppText variant="caption" style={styles.nowBadge}>
                {t('ilerleme.currentPhase')}
              </AppText>
            ) : null}
            <View style={{ marginTop: spacing.sm, gap: 8 }}>
              {phase.items.map((item) => (
                <CheckRow key={item.id} label={item.label} done={item.status === 'done'} />
              ))}
            </View>
          </Surface>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, paddingBottom: 48, gap: spacing.md },
  lead: { lineHeight: 20, marginBottom: spacing.xs },
  summary: { paddingVertical: spacing.lg },
  barTrack: {
    marginTop: spacing.md,
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.line,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: colors.offer,
    borderRadius: radii.full,
  },
  phaseCard: { paddingVertical: spacing.md },
  phaseActiveCard: {
    paddingVertical: spacing.md,
    borderColor: colors.offer,
    backgroundColor: colors.offerBg,
  },
  phaseHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  nowBadge: {
    marginTop: 6,
    color: colors.offer,
    fontFamily: 'Inter_600SemiBold',
  },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  itemLabel: { flex: 1, lineHeight: 22 },
  itemLabelDone: { flex: 1, lineHeight: 22, color: colors.muted },
});