import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type ThemeMode = 'dark' | 'light';

export type ThemeId =
  | 'dark'
  | 'light'
  | 'emerald'
  | 'midnight'
  | 'espresso'
  | 'ice'
  | 'tactical'
  | 'parchment';

export interface ThemePalette {
  id: ThemeId;
  mode: ThemeMode;
  background: string;
  surface: string;
  surfaceElevated: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  black: string;
  white: string;
  overlay: string;
  tabBar: string;
}

export const DARK_PALETTE: ThemePalette = {
  id: 'dark',
  mode: 'dark',
  background: '#000000',
  surface: '#121216',
  surfaceElevated: '#1C1C22',
  accent: '#e2bb68',
  accentSoft: 'rgba(226, 187, 104, 0.14)',
  accentBorder: 'rgba(226, 187, 104, 0.38)',
  textPrimary: '#F5F5F7',
  textSecondary: '#8E8E93',
  textTertiary: '#636366',
  border: 'rgba(255, 255, 255, 0.09)',
  success: '#34C759',
  successSoft: 'rgba(52, 199, 89, 0.14)',
  danger: '#FF453A',
  dangerSoft: 'rgba(255, 69, 58, 0.14)',
  black: '#000000',
  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.78)',
  tabBar: '#0A0A0C',
};

export const LIGHT_PALETTE: ThemePalette = {
  id: 'light',
  mode: 'light',
  background: '#F5F5F7',
  surface: '#FFFFFF',
  surfaceElevated: '#EBEBEF',
  accent: '#B5892E',
  accentSoft: 'rgba(181, 137, 46, 0.12)',
  accentBorder: 'rgba(181, 137, 46, 0.35)',
  textPrimary: '#111114',
  textSecondary: '#636366',
  textTertiary: '#8E8E93',
  border: 'rgba(0, 0, 0, 0.08)',
  success: '#28A745',
  successSoft: 'rgba(40, 167, 69, 0.12)',
  danger: '#D93025',
  dangerSoft: 'rgba(217, 48, 37, 0.12)',
  black: '#000000',
  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.55)',
  tabBar: '#FFFFFF',
};

export const EMERALD_PALETTE: ThemePalette = {
  id: 'emerald',
  mode: 'dark',
  background: '#06110C',
  surface: '#0E2118',
  surfaceElevated: '#152E22',
  accent: '#D4AF37',
  accentSoft: 'rgba(212, 175, 55, 0.15)',
  accentBorder: 'rgba(212, 175, 55, 0.40)',
  textPrimary: '#F2F7F4',
  textSecondary: '#94AEA0',
  textTertiary: '#5C7869',
  border: 'rgba(242, 247, 244, 0.10)',
  success: '#34D399',
  successSoft: 'rgba(52, 211, 153, 0.15)',
  danger: '#FB7185',
  dangerSoft: 'rgba(251, 113, 133, 0.15)',
  black: '#000000',
  white: '#FFFFFF',
  overlay: 'rgba(2, 10, 6, 0.80)',
  tabBar: '#081710',
};

export const MIDNIGHT_PALETTE: ThemePalette = {
  id: 'midnight',
  mode: 'dark',
  background: '#060B16',
  surface: '#0F182B',
  surfaceElevated: '#16233D',
  accent: '#60A5FA',
  accentSoft: 'rgba(96, 165, 250, 0.15)',
  accentBorder: 'rgba(96, 165, 250, 0.40)',
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textTertiary: '#64748B',
  border: 'rgba(241, 245, 249, 0.10)',
  success: '#34D399',
  successSoft: 'rgba(52, 211, 153, 0.15)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.15)',
  black: '#000000',
  white: '#FFFFFF',
  overlay: 'rgba(3, 6, 14, 0.80)',
  tabBar: '#080E1C',
};

export const ESPRESSO_PALETTE: ThemePalette = {
  id: 'espresso',
  mode: 'dark',
  background: '#110B09',
  surface: '#1E1411',
  surfaceElevated: '#2A1D18',
  accent: '#DFA28B',
  accentSoft: 'rgba(223, 162, 139, 0.15)',
  accentBorder: 'rgba(223, 162, 139, 0.40)',
  textPrimary: '#F7F1EE',
  textSecondary: '#A8948C',
  textTertiary: '#75625A',
  border: 'rgba(247, 241, 238, 0.10)',
  success: '#4ADE80',
  successSoft: 'rgba(74, 222, 128, 0.14)',
  danger: '#FB7185',
  dangerSoft: 'rgba(251, 113, 133, 0.15)',
  black: '#000000',
  white: '#FFFFFF',
  overlay: 'rgba(10, 6, 4, 0.80)',
  tabBar: '#150E0B',
};

export const ICE_PALETTE: ThemePalette = {
  id: 'ice',
  mode: 'dark',
  background: '#080F14',
  surface: '#111C24',
  surfaceElevated: '#192935',
  accent: '#7DD3FC',
  accentSoft: 'rgba(125, 211, 252, 0.15)',
  accentBorder: 'rgba(125, 211, 252, 0.40)',
  textPrimary: '#F0F8FF',
  textSecondary: '#8FA8B8',
  textTertiary: '#5E7788',
  border: 'rgba(240, 248, 255, 0.10)',
  success: '#34D399',
  successSoft: 'rgba(52, 211, 153, 0.15)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.15)',
  black: '#000000',
  white: '#FFFFFF',
  overlay: 'rgba(4, 8, 12, 0.80)',
  tabBar: '#0A131A',
};

export const TACTICAL_PALETTE: ThemePalette = {
  id: 'tactical',
  mode: 'dark',
  background: '#0E100E',
  surface: '#191C19',
  surfaceElevated: '#242924',
  accent: '#F97316',
  accentSoft: 'rgba(249, 115, 22, 0.15)',
  accentBorder: 'rgba(249, 115, 22, 0.42)',
  textPrimary: '#F3F4F2',
  textSecondary: '#9CA39B',
  textTertiary: '#6B726A',
  border: 'rgba(243, 244, 242, 0.10)',
  success: '#4ADE80',
  successSoft: 'rgba(74, 222, 128, 0.14)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.15)',
  black: '#000000',
  white: '#FFFFFF',
  overlay: 'rgba(8, 10, 8, 0.82)',
  tabBar: '#121412',
};

export const PARCHMENT_PALETTE: ThemePalette = {
  id: 'parchment',
  mode: 'light',
  background: '#F3EDE2',
  surface: '#FFFDF8',
  surfaceElevated: '#E8DFCF',
  accent: '#9A6324',
  accentSoft: 'rgba(154, 99, 36, 0.12)',
  accentBorder: 'rgba(154, 99, 36, 0.36)',
  textPrimary: '#1C1917',
  textSecondary: '#57534E',
  textTertiary: '#78716C',
  border: 'rgba(28, 25, 23, 0.10)',
  success: '#15803D',
  successSoft: 'rgba(21, 128, 61, 0.12)',
  danger: '#DC2626',
  dangerSoft: 'rgba(220, 38, 38, 0.12)',
  black: '#000000',
  white: '#FFFFFF',
  overlay: 'rgba(28, 25, 23, 0.55)',
  tabBar: '#FAF6EE',
};

export const PALETTES: Record<ThemeId, ThemePalette> = {
  dark: DARK_PALETTE,
  light: LIGHT_PALETTE,
  emerald: EMERALD_PALETTE,
  midnight: MIDNIGHT_PALETTE,
  espresso: ESPRESSO_PALETTE,
  ice: ICE_PALETTE,
  tactical: TACTICAL_PALETTE,
  parchment: PARCHMENT_PALETTE,
};

export interface ThemeOption {
  id: ThemeId;
  palette: ThemePalette;
  labelKey: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'dark', palette: DARK_PALETTE, labelKey: 'settings.themes.dark' },
  { id: 'emerald', palette: EMERALD_PALETTE, labelKey: 'settings.themes.emerald' },
  { id: 'midnight', palette: MIDNIGHT_PALETTE, labelKey: 'settings.themes.midnight' },
  { id: 'espresso', palette: ESPRESSO_PALETTE, labelKey: 'settings.themes.espresso' },
  { id: 'ice', palette: ICE_PALETTE, labelKey: 'settings.themes.ice' },
  { id: 'tactical', palette: TACTICAL_PALETTE, labelKey: 'settings.themes.tactical' },
  { id: 'parchment', palette: PARCHMENT_PALETTE, labelKey: 'settings.themes.parchment' },
  { id: 'light', palette: LIGHT_PALETTE, labelKey: 'settings.themes.light' },
];

const THEME_STORAGE_KEY = 'bilek.themeMode';

function isValidThemeId(val: string | null): val is ThemeId {
  return val !== null && val in PALETTES;
}

interface ThemeContextValue {
  themeId: ThemeId;
  mode: ThemeMode;
  palette: ThemePalette;
  toggleTheme: () => Promise<void>;
  setThemeMode: (next: ThemeId) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeId: 'dark',
  mode: 'dark',
  palette: DARK_PALETTE,
  toggleTheme: async () => {},
  setThemeMode: async () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<ThemeId>('dark');

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (isValidThemeId(saved)) {
          setThemeId(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setThemeMode = useCallback(async (next: ThemeId) => {
    setThemeId(next);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // AsyncStorage yazılamasa da oturum içi tema değişir
    }
  }, []);

  const toggleTheme = useCallback(async () => {
    const idx = THEME_OPTIONS.findIndex((o) => o.id === themeId);
    const nextOption = THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length];
    await setThemeMode(nextOption.id);
  }, [themeId, setThemeMode]);

  const palette = PALETTES[themeId] ?? DARK_PALETTE;
  const mode = palette.mode;

  return (
    <ThemeContext.Provider
      value={{ themeId, mode, palette, toggleTheme, setThemeMode }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
