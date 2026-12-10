import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { reportSilent } from '../lib/reportError';
import { colors, radii, spacing } from '../theme';
import { AppText } from './ui';

type Props = { children: ReactNode };
type State = { error: Error | null };

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportSilent(error, {
      where: 'AppErrorBoundary',
      silent: false,
      extra: { componentStack: info.componentStack },
    });
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.wrap} accessibilityRole="alert">
          <AppText variant="title" style={{ marginBottom: spacing.sm }}>
            Bir şeyler ters gitti
          </AppText>
          <AppText variant="caption" style={{ marginBottom: spacing.lg, color: colors.muted }}>
            {this.state.error.message || 'Beklenmeyen hata'}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Yeniden dene"
            onPress={() => this.setState({ error: null })}
            style={styles.btn}
          >
            <AppText variant="bodyStrong" style={{ color: colors.white }}>
              Yeniden dene
            </AppText>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.canvas,
  },
  btn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radii.md,
  },
});
