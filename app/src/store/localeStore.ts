import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export type AppLocale = 'tr' | 'en' | 'ar';

export const APP_LOCALES: readonly AppLocale[] = ['tr', 'en', 'ar'] as const;

const STORAGE_KEY = 'komsukapisi:app-locale:v1';

function isAppLocale(v: string): v is AppLocale {
  return (APP_LOCALES as readonly string[]).includes(v);
}

type LocaleStore = {
  locale: AppLocale;
  hydrated: boolean;
  setLocale: (locale: AppLocale) => void;
  hydrate: () => Promise<void>;
};

export const useLocaleStore = create<LocaleStore>((set, get) => ({
  locale: 'tr',
  hydrated: false,
  setLocale: (locale) => {
    set({ locale });
    void AsyncStorage.setItem(STORAGE_KEY, locale);
  },
  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw && isAppLocale(raw)) {
        set({ locale: raw, hydrated: true });
        return;
      }
    } catch {
      /* varsayılan tr */
    }
    set({ hydrated: true });
  },
}));

/** Hook alias — brief `useUiLocale`. */
export const useUiLocale = useLocaleStore;

export function getLocale(): AppLocale {
  return useLocaleStore.getState().locale;
}

export function setLocale(locale: AppLocale): void {
  useLocaleStore.getState().setLocale(locale);
}