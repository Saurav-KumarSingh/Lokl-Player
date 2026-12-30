import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { getCardShadow, Radii, Spacing } from '@/constants/theme';
import { useIsDarkTheme, useTheme } from '@/hooks/use-theme';

export type CardVariant = 'elevated' | 'tonal' | 'outlined';

export type CardProps = {
  children: ReactNode;
  variant?: CardVariant;
  padded?: boolean;
  onPress?: PressableProps['onPress'];
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Card({
  children,
  variant = 'elevated',
  padded = true,
  onPress,
  accessibilityLabel,
  style,
}: CardProps) {
  const theme = useTheme();
  const isDark = useIsDarkTheme();

  const surfaceStyle: ViewStyle = {
    backgroundColor:
      variant === 'tonal' ? theme.surfaceContainer : theme.surfaceContainerLow,
    borderColor: theme.outlineVariant,
    borderWidth: variant === 'tonal' ? 0 : StyleSheet.hairlineWidth,
  };

  const shadowStyle = variant === 'elevated' ? getCardShadow(isDark) : undefined;
  const paddingStyle = padded ? styles.padded : undefined;

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          surfaceStyle,
          shadowStyle,
          paddingStyle,
          pressed && {
            backgroundColor:
              variant === 'tonal' ? theme.surfaceContainerHigh : theme.surfaceContainer,
            transform: [{ scale: 0.99 }],
          },
          style,
        ]}>
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, surfaceStyle, shadowStyle, paddingStyle, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  padded: {
    padding: Spacing.gutterLg,
  },
});
