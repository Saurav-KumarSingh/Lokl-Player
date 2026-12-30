import { StyleSheet, Text, type TextProps } from 'react-native';

import {
  ThemeColor,
  Typography,
  type TypographyVariant,
} from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type LegacyTextType =
  | 'default'
  | 'title'
  | 'small'
  | 'smallBold'
  | 'subtitle'
  | 'link'
  | 'linkPrimary'
  | 'code';

export type ThemedTextProps = TextProps & {
  type?: TypographyVariant | LegacyTextType;
  themeColor?: ThemeColor;
};

const variantMap: Record<TypographyVariant | LegacyTextType, TypographyVariant> = {
  // Exact Lokl design system variants
  displayLg: 'displayLg',
  displayLgMobile: 'displayLgMobile',
  headlineLg: 'headlineLg',
  headlineLgMobile: 'headlineLgMobile',
  headlineMd: 'headlineMd',
  headlineSm: 'headlineSm',
  titleLg: 'titleLg',
  titleMd: 'titleMd',
  titleSm: 'titleSm',
  bodyLg: 'bodyLg',
  bodyMd: 'bodyMd',
  bodySm: 'bodySm',
  labelLg: 'labelLg',
  labelMd: 'labelMd',
  labelSm: 'labelSm',
  monoSm: 'monoSm',
  // Backwards-compatible aliases
  default: 'bodyLg',
  title: 'displayLgMobile',
  subtitle: 'headlineMd',
  small: 'bodyMd',
  smallBold: 'labelLg',
  link: 'labelLg',
  linkPrimary: 'labelLg',
  code: 'monoSm',
};

export function ThemedText({ style, type = 'bodyMd', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const resolvedVariant = variantMap[type];
  const defaultColor: ThemeColor =
    type === 'linkPrimary' ? 'primary' : type === 'code' || type === 'monoSm' ? 'onSurfaceVariant' : 'onSurface';

  return (
    <Text
      style={[
        { color: theme[themeColor ?? defaultColor] },
        Typography[resolvedVariant],
        type === 'link' && styles.link,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  link: {
    textDecorationLine: 'underline',
  },
});
