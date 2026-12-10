import { create } from 'zustand';

type UiToastStore = {
  message: string | null;
  show: (message: string) => void;
  clear: () => void;
};

export const useUiToastStore = create<UiToastStore>((set) => ({
  message: null,
  show: (message) => set({ message }),
  clear: () => set({ message: null }),
}));