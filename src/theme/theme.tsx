import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export interface KonevaColors {
  primary: string;
  primaryHover: string;
  primaryLight: string;
  primarySoft: string;
  mint: string;
  danger: string;
  warning: string;
  bg: string;
  card: string;
  inputBg: string;
  border: string;
  text: string;
  textMuted: string;
}

export const LIGHT_COLORS: KonevaColors = {
  primary: '#2355BE',       // Bleu Royal principal (extrait du logo)
  primaryHover: '#203DA3',  // Bleu Royal profond (base du logo)
  primaryLight: '#2765D2',  // Bleu Royal vif (haut du logo)
  primarySoft: 'rgba(35, 85, 190, 0.11)',
  mint: '#10B981',
  danger: '#DC2626',
  warning: '#D97706',
  bg: '#F3F7FD',            // Fond glacé doux assorti à l'animation de lancement
  card: '#FFFFFF',
  inputBg: '#FFFFFF',
  border: '#DCE7F7',
  text: '#0F1C3A',
  textMuted: '#5B6E90',
};

export const DARK_COLORS: KonevaColors = {
  primary: '#2765D2',       // Bleu Royal lumineux pour le contraste en mode sombre
  primaryHover: '#2355BE',
  primaryLight: '#60A5FA',
  primarySoft: 'rgba(39, 101, 210, 0.20)',
  mint: '#10B981',
  danger: '#EF4444',
  warning: '#F59E0B',
  bg: '#0A1020',            // Bleu nuit royal profond
  card: '#121B31',
  inputBg: '#121B31',
  border: 'rgba(255, 255, 255, 0.12)',
  text: '#FFFFFF',
  textMuted: '#94A3B8',
};

export const TYPOGRAPHY = {
  splashTitle: { fontSize: 40, fontWeight: '800' as const, letterSpacing: -0.6 },
  h1: { fontSize: 28, fontWeight: '800' as const, letterSpacing: -0.4 },
  h2: { fontSize: 22, fontWeight: '800' as const },
  h3: { fontSize: 17, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  button: { fontSize: 16, fontWeight: '700' as const },
  caption: { fontSize: 13, fontWeight: '500' as const },
};

export const RADIUS = {
  md: 14,
  lg: 18,
  xl: 24,
  full: 999,
};

interface ThemeContextValue {
  mode: ThemeMode;
  colors: KonevaColors;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const sys = useColorScheme();
  // Mode clair par défaut pour une transition fluide avec la vidéo de lancement glacée
  const [mode, setMode] = useState<ThemeMode>(sys === 'dark' ? 'dark' : 'light');

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      colors: mode === 'dark' ? DARK_COLORS : LIGHT_COLORS,
      toggleTheme: () => setMode((p) => (p === 'dark' ? 'light' : 'dark')),
    }),
    [mode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme doit être utilisé dans ThemeProvider');
  return ctx;
}
