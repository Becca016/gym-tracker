/**
 * Tema de la app. La app usa siempre modo oscuro con la paleta definida en colors.ts.
 */

import '@/global.css';

import { Platform } from 'react-native';

import { Colores } from './colors';

const temaOscuro = {
  text: Colores.texto,
  background: Colores.fondo,
  backgroundElement: Colores.tarjetas,
  backgroundSelected: Colores.bordes,
  textSecondary: Colores.textoSecundario,
  primary: Colores.principal,
  border: Colores.bordes,
} as const;

export const Colors = {
  light: temaOscuro,
  dark: temaOscuro,
} as const;

export type ThemeColor = keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
