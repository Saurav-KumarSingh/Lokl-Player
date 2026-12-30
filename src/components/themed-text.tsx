import { Text, type TextProps } from 'react-native';

import { ThemeColor, Typography, type TypographyVariant } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: TypographyVariant;
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'bodyMd', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const defaultColor: ThemeColor = type === 'monoSm' ? 'onSurfaceVariant' : 'onSurface';

  return (
    <Text
      style={[{ color: theme[themeColor ?? defaultColor] }, Typography[type], style]}
      {...rest}
    />
  );
}
