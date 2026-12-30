/**
 * Access the active Lokl Mocha & Sand color palette and scheme metadata.
 * Respects live Warm Cream / Deep Espresso overrides from AppProvider.
 */

import { Colors } from '@/constants/theme';
import { useOptionalThemeMode } from '@/context/app-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useIsDarkTheme() {
  const override = useOptionalThemeMode();
  const systemScheme = useColorScheme();
  return override ? override === 'dark' : systemScheme === 'dark';
}

export function useTheme() {
  const isDark = useIsDarkTheme();
  return Colors[isDark ? 'dark' : 'light'];
}
