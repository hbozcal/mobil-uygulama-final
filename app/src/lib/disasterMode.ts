/**
 * Faz 12 — mahalle afet / acil yardım modu (yerel bayrak).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { reportSilent } from './reportError';
import { updateSession } from './session';

export const DISASTER_MODE_STORAGE_KEY = 'komsukapisi.disasterMode';

export type DisasterTemplate = {
  id: string;
  /** i18n title key under disaster.templates.* */
  titleKey: string;
  descriptionKey: string;
};

/** Hazır ihtiyaç şablonları — ilan-ver’e query ile taşınır. */
export const DISASTER_NEED_TEMPLATES: DisasterTemplate[] = [
  {
    id: 'water',
    titleKey: 'disaster.templates.waterTitle',
    descriptionKey: 'disaster.templates.waterBody',
  },
  {
    id: 'shelter',
    titleKey: 'disaster.templates.shelterTitle',
    descriptionKey: 'disaster.templates.shelterBody',
  },
  {
    id: 'medicine',
    titleKey: 'disaster.templates.medicineTitle',
    descriptionKey: 'disaster.templates.medicineBody',
  },
  {
    id: 'food',
    titleKey: 'disaster.templates.foodTitle',
    descriptionKey: 'disaster.templates.foodBody',
  },
];

export async function readDisasterModeFlag(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(DISASTER_MODE_STORAGE_KEY);
    return raw === '1' || raw === 'true';
  } catch (e) {
    reportSilent(e, { where: 'disasterMode.read' });
    return false;
  }
}

export async function setDisasterMode(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(DISASTER_MODE_STORAGE_KEY, enabled ? '1' : '0');
  } catch (e) {
    reportSilent(e, { where: 'disasterMode.write' });
  }
  try {
    await updateSession({ disasterMode: enabled });
  } catch (e) {
    reportSilent(e, { where: 'disasterMode.session' });
  }
}
