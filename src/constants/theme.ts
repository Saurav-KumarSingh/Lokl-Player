/**
 * Lokl — Mocha & Sand Design System
 * Tokens for light (warm cream) and dark (deep espresso) modes.
 */

import '@/global.css';

import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const BrandColors = {
  accent: '#8F7159',
  mocha: '#8F7159',
  sand: '#C3A78D',
  success: '#5E7B5E',
  warning: '#B46927',
} as const;

export const Colors = {
  light: {
    ...BrandColors,
    primary: '#745942',
    onPrimary: '#FFFFFF',
    primaryContainer: '#8F7159',
    onPrimaryContainer: '#060606',
    secondary: '#6A5C51',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#EFE5DA',
    onSecondaryContainer: '#4D4037',
    tertiary: '#8F7159',
    onTertiary: '#060606',
    tertiaryContainer: '#F2ECE4',
    onTertiaryContainer: '#4D4037',
    error: '#BA1A1A',
    onError: '#FFFFFF',
    errorContainer: '#FFDAD6',
    onErrorContainer: '#93000A',
    background: '#F7F3EE',
    onBackground: '#4D4037',
    surface: '#F7F3EE',
    surfaceDim: '#E8E0D6',
    surfaceBright: '#FFFFFF',
    surfaceContainerLowest: '#FFFFFF',
    surfaceContainerLow: '#FFFFFF',
    surfaceContainer: '#F2ECE4',
    surfaceContainerHigh: '#EAE2D8',
    surfaceContainerHighest: '#E2D8CC',
    onSurface: '#4D4037',
    surfaceVariant: '#EFE7DD',
    onSurfaceVariant: '#675C54',
    outline: '#81756C',
    outlineVariant: '#E4DDD4',
    inverseSurface: '#29221E',
    inverseOnSurface: '#F7F3EE',
    inversePrimary: '#C3A78D',
    // Convenient semantic aliases
    text: '#4D4037',
    textSecondary: '#675C54',
    backgroundElement: '#F2ECE4',
    backgroundSelected: '#EAE2D8',
    accent: '#745942',
  },
  dark: {
    ...BrandColors,
    primary: '#C3A78D',
    onPrimary: '#241912',
    primaryContainer: '#8F7159',
    onPrimaryContainer: '#070606',
    secondary: '#D6C3B5',
    onSecondary: '#29221E',
    secondaryContainer: '#3B312B',
    onSecondaryContainer: '#F3EDE7',
    tertiary: '#C3A78D',
    onTertiary: '#241912',
    tertiaryContainer: '#322A25',
    onTertiaryContainer: '#F3EDE7',
    error: '#FFB4AB',
    onError: '#690005',
    errorContainer: '#93000A',
    onErrorContainer: '#FFDAD6',
    background: '#1D1916',
    onBackground: '#F3EDE7',
    surface: '#1D1916',
    surfaceDim: '#171311',
    surfaceBright: '#3C322C',
    surfaceContainerLowest: '#171311',
    surfaceContainerLow: '#29221E',
    surfaceContainer: '#322A25',
    surfaceContainerHigh: '#3C322C',
    surfaceContainerHighest: '#473B34',
    onSurface: '#F3EDE7',
    surfaceVariant: '#3C322C',
    onSurfaceVariant: '#CBBFB5',
    outline: '#9B8E85',
    outlineVariant: '#3C322C',
    inverseSurface: '#F7F3EE',
    inverseOnSurface: '#29221E',
    inversePrimary: '#745942',
    // Convenient semantic aliases
    text: '#F3EDE7',
    textSecondary: '#CBBFB5',
    backgroundElement: '#29221E',
    backgroundSelected: '#3C322C',
    accent: '#C3A78D',
  },
} as const;

export type ThemePalette = (typeof Colors)['light'] | (typeof Colors)['dark'];
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const FontFamilies = {
  nunitoSemiBold: 'NunitoSans_600SemiBold',
  nunitoBold: 'NunitoSans_700Bold',
  nunitoExtraBold: 'NunitoSans_800ExtraBold',
  openSansRegular: 'OpenSans_400Regular',
  openSansSemiBold: 'OpenSans_600SemiBold',
  sourceCodeMedium: 'SourceCodePro_500Medium',
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: FontFamilies.openSansRegular,
    display: FontFamilies.nunitoBold,
    serif: 'ui-serif',
    rounded: FontFamilies.nunitoSemiBold,
    mono: FontFamilies.sourceCodeMedium,
  },
  default: {
    sans: FontFamilies.openSansRegular,
    display: FontFamilies.nunitoBold,
    serif: 'serif',
    rounded: FontFamilies.nunitoSemiBold,
    mono: FontFamilies.sourceCodeMedium,
  },
  web: {
    sans: 'var(--font-body)',
    display: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-display)',
    mono: 'var(--font-mono)',
  },
});

export const Typography = {
  displayLg: {
    fontFamily: FontFamilies.nunitoExtraBold,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -0.5,
  },
  displayLgMobile: {
    fontFamily: FontFamilies.nunitoExtraBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.25,
  },
  headlineLg: {
    fontFamily: FontFamilies.nunitoBold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.25,
  },
  headlineLgMobile: {
    fontFamily: FontFamilies.nunitoBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.2,
  },
  headlineMd: {
    fontFamily: FontFamilies.nunitoBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.1,
  },
  headlineSm: {
    fontFamily: FontFamilies.nunitoBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 0,
  },
  titleLg: {
    fontFamily: FontFamilies.nunitoBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0,
  },
  titleMd: {
    fontFamily: FontFamilies.nunitoSemiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0,
  },
  titleSm: {
    fontFamily: FontFamilies.nunitoSemiBold,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0,
  },
  bodyLg: {
    fontFamily: FontFamilies.openSansRegular,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: FontFamilies.openSansRegular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  bodySm: {
    fontFamily: FontFamilies.openSansRegular,
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 0.1,
  },
  labelLg: {
    fontFamily: FontFamilies.openSansSemiBold,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  labelMd: {
    fontFamily: FontFamilies.openSansSemiBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  labelSm: {
    fontFamily: FontFamilies.openSansSemiBold,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.25,
  },
  monoSm: {
    fontFamily: FontFamilies.sourceCodeMedium,
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0,
    fontVariant: ['tabular-nums'],
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof Typography;

export const Spacing = {
  // Design system tokens
  gutterXs: 4,
  gutterSm: 8,
  gutterMd: 12,
  gutterLg: 16,
  gutterXl: 24,
  section: 28,
  pageMargin: 16,
  // Scale aliases
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radii = {
  sm: 6,
  default: 10,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
} as const;

export const Motion = {
  stateChange: {
    duration: 100,
    delay: 0,
  },
  surfaceEnter: {
    duration: 220,
    delay: 0,
    bezier: [0.2, 0, 0, 1] as const,
  },
  surfaceExit: {
    duration: 150,
    delay: 0,
    bezier: [0.3, 0, 1, 1] as const,
  },
} as const;

export function getCardShadow(isDark: boolean): ViewStyle {
  return Platform.select({
    ios: {
      shadowColor: isDark ? '#000000' : '#4D4037',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.28 : 0.06,
      shadowRadius: 8,
    },
    android: {
      elevation: isDark ? 2 : 1,
    },
    web: {
      boxShadow: isDark
        ? '0px 2px 10px rgba(0, 0, 0, 0.28)'
        : '0px 2px 10px rgba(77, 64, 55, 0.06)',
    },
    default: {},
  }) as ViewStyle;
}

export function getDockedBarShadow(isDark: boolean): ViewStyle {
  return Platform.select({
    ios: {
      shadowColor: isDark ? '#000000' : '#4D4037',
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: isDark ? 0.35 : 0.08,
      shadowRadius: 12,
    },
    android: {
      elevation: 6,
    },
    web: {
      boxShadow: isDark
        ? '0px -4px 16px rgba(0, 0, 0, 0.32)'
        : '0px -4px 16px rgba(77, 64, 55, 0.07)',
    },
    default: {},
  }) as ViewStyle;
}

export const NavigationThemes: { light: Theme; dark: Theme } = {
  light: {
    ...DefaultTheme,
    dark: false,
    colors: {
      ...DefaultTheme.colors,
      primary: Colors.light.primary,
      background: Colors.light.background,
      card: Colors.light.surfaceContainerLow,
      text: Colors.light.onSurface,
      border: Colors.light.outlineVariant,
      notification: Colors.light.mocha,
    },
  },
  dark: {
    ...DarkTheme,
    dark: true,
    colors: {
      ...DarkTheme.colors,
      primary: Colors.dark.primary,
      background: Colors.dark.background,
      card: Colors.dark.surfaceContainerLow,
      text: Colors.dark.onSurface,
      border: Colors.dark.outlineVariant,
      notification: Colors.dark.sand,
    },
  },
};

export const BottomTabInset = Platform.select({ ios: 56, android: 80 }) ?? 0;
export const MaxContentWidth = 840;
