import { useEffect, useMemo } from 'react';
import { Animated, StyleSheet, type ViewStyle } from 'react-native';
import { colors } from '../theme';

export function Skeleton({ style }: { style?: ViewStyle }) {
  const opacity = useMemo(() => new Animated.Value(0.45), []);

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 800, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[styles.bone, style, { opacity }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

const styles = StyleSheet.create({
  bone: {
    backgroundColor: colors.line,
    borderRadius: 6,
  },
});