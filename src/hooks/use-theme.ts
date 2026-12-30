/**
 * Access the active Lokl Mocha & Sand color palette and scheme metadata.
 */

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return Colors[isDark ? 'dark' : 'light'];
}

export function useIsDarkTheme() {
  return useColorScheme() === 'dark';
}
