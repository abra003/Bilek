import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { SupportedLanguage } from '../types';
import en from './locales/en.json';
import tr from './locales/tr.json';

const LANGUAGE_STORAGE_KEY = 'bilek.language';

function getDeviceLanguage(): SupportedLanguage {
  const locales = Localization.getLocales();
  const code = locales[0]?.languageCode?.toLowerCase();
  return code === 'tr' ? 'tr' : 'en';
}

const initialLanguage = getDeviceLanguage();

i18n.use(initReactI18next).init({
  resources: {
    tr: { translation: tr },
    en: { translation: en },
  },
  lng: initialLanguage,
  fallbackLng: 'tr',
  interpolation: {
    escapeValue: false,
  },
});

export async function hydrateLanguage(): Promise<SupportedLanguage> {
  try {
    const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'tr' || saved === 'en') {
      if (i18n.language !== saved) {
        await i18n.changeLanguage(saved);
      }
      return saved;
    }
  } catch {
    // AsyncStorage okunamazsa cihaz dilinde kal
  }
  return (i18n.language === 'tr' ? 'tr' : 'en') as SupportedLanguage;
}

export async function setAppLanguage(language: SupportedLanguage): Promise<void> {
  await i18n.changeLanguage(language);
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Tercih yazılamasa da oturum içinde anlık geçiş aktif kalır
  }
}

export function getCurrentLanguage(): SupportedLanguage {
  return i18n.language?.startsWith('en') ? 'en' : 'tr';
}

export default i18n;
