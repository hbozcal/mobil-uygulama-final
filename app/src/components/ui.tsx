import { type ReactNode, useMemo } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { colors, elevation, fonts, motion, radii, spacing, touch, typography } from '../theme';

export function AppText({
  variant = 'body',
  style,
  children,
  ...rest
}: {
  variant?: keyof typeof typography;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
} & Omit<React.ComponentProps<typeof Text>, 'style'>) {
  return (
    <Text {...rest} style={[typography[variant], style]}>
      {children}
    </Text>
  );
}

type ButtonTone = 'ink' | 'need' | 'offer';

type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** primary = dolu; secondary = çerçeveli */
  variant?: 'primary' | 'secondary';
  tone?: ButtonTone;
  selected?: boolean;
  danger?: boolean;
  accessibilityHint?: string;
};

/** Tek düğme iskeleti — Primary/Secondary sarmalayıcılar buna delege eder. */
export function Button({
  label,
  onPress,
  disabled,
  variant = 'primary',
  tone = 'ink',
  selected,
  danger,
  accessibilityHint,
}: ButtonProps) {
  const scale = useMemo(() => new Animated.Value(1), []);
  const isPrimary = variant === 'primary';
  const bg = isPrimary
    ? tone === 'need'
      ? colors.need
      : tone === 'offer'
        ? colors.offer
        : colors.ink
    : undefined;

  return (
    <Animated.View
      style={[
        { minWidth: 0, alignSelf: 'stretch' },
        isPrimary ? { transform: [{ scale }] } : undefined,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{
          disabled: !!disabled,
          selected: !isPrimary ? !!selected : undefined,
        }}
        disabled={disabled}
        onPressIn={
          isPrimary
            ? () =>
                Animated.timing(scale, {
                  toValue: 0.98,
                  duration: motion.short,
                  useNativeDriver: true,
                }).start()
            : undefined
        }
        onPressOut={
          isPrimary
            ? () =>
                Animated.timing(scale, {
                  toValue: 1,
                  duration: motion.short,
                  useNativeDriver: true,
                }).start()
            : undefined
        }
        onPress={onPress}
        style={[
          isPrimary ? styles.primaryBtn : styles.secondaryBtn,
          isPrimary && { backgroundColor: bg, opacity: disabled ? 0.5 : 1 },
          !isPrimary && selected && styles.secondarySelected,
          !isPrimary && danger && styles.secondaryDanger,
        ]}
      >
        <Text
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[
            isPrimary ? styles.primaryBtnText : styles.secondaryText,
            !isPrimary && selected && styles.secondaryTextSelected,
            !isPrimary && danger && styles.secondaryTextDanger,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  tone = 'ink',
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: ButtonTone;
  accessibilityHint?: string;
}) {
  return (
    <Button
      variant="primary"
      label={label}
      onPress={onPress}
      disabled={disabled}
      tone={tone}
      accessibilityHint={accessibilityHint}
    />
  );
}

export function SecondaryButton({
  label,
  onPress,
  selected,
  danger,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  danger?: boolean;
}) {
  return (
    <Button
      variant="secondary"
      label={label}
      onPress={onPress}
      selected={selected}
      danger={danger}
    />
  );
}

export function FilterChip({
  label,
  count,
  selected,
  onPress,
}: {
  label: string;
  count?: number;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={count != null ? `${label}, ${count}` : label}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text
        numberOfLines={1}
        style={[styles.chipText, selected && styles.chipTextSelected]}
      >
        {label}
      </Text>
      {count != null ? (
        <View style={[styles.chipBadge, selected && styles.chipBadgeOn]}>
          <Text style={[styles.chipBadgeText, selected && styles.chipBadgeTextOn]}>
            {count}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Surface({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.surface, style]}>{children}</View>;
}

export function Field({
  label,
  ...props
}: { label: string } & TextInputProps) {
  return (
    <View style={{ marginBottom: spacing.sm }}>
      <AppText variant="label" style={{ marginBottom: 6, color: colors.muted }}>
        {label}
      </AppText>
      <TextInput
        {...props}
        placeholderTextColor={colors.mutedSoft}
        accessibilityLabel={label}
        style={[styles.input, props.style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  primaryBtn: {
    minHeight: touch.min,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    ...elevation.card,
  },
  primaryBtnText: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.onPrimary,
    textAlign: 'center',
  },
  secondaryBtn: {
    minHeight: touch.min,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  secondarySelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  secondaryText: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.ink,
    textAlign: 'center',
  },
  secondaryTextSelected: { color: colors.onPrimary },
  secondaryDanger: { borderColor: colors.dangerBg, backgroundColor: colors.dangerBg },
  secondaryTextDanger: { color: colors.danger },
  chip: {
    minHeight: touch.min,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 6,
    flexShrink: 0,
  },
  chipSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.ink,
  },
  chipTextSelected: { color: colors.onPrimary },
  chipBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: radii.full,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  chipBadgeOn: { backgroundColor: 'rgba(255,255,255,0.22)' },
  chipBadgeText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.muted,
  },
  chipBadgeTextOn: { color: colors.onPrimary },
  surface: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
    ...elevation.card,
  },
  input: {
    minHeight: touch.min,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.ink,
  },
});
