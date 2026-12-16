import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Header'lı sahnede KeyboardAvoidingView offset'i.
 * Sahne layout'u ebeveyne göredir; klavye çerçevesi ekran koordinatındadır.
 * Android'de edge-to-edge adjustResize yetmeyebilir — içerik alt boşluğu klavye kadar artar.
 */
export function useFormKeyboard(opts?: { header?: boolean }) {
  const header = opts?.header !== false;
  const insets = useSafeAreaInsets();
  const [androidInset, setAndroidInset] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      setAndroidInset(e.endCoordinates?.height ?? 0);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setAndroidInset(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const bar = Platform.OS === 'ios' ? 44 : 56;
  return {
    behavior: Platform.OS === 'ios' ? ('padding' as const) : undefined,
    keyboardVerticalOffset: header ? insets.top + bar : 0,
    androidInset,
  };
}
