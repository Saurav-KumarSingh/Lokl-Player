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
      <View style={[styles.outer, shadowStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          onPress={onPress}
          style={({ pressed }) => [
            styles.inner,
            surfaceStyle,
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
      </View>
    );
  }

  return (
    <View style={[styles.outer, shadowStyle]}>
      <View style={[styles.inner, surfaceStyle, paddingStyle, style]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderRadius: Radii.lg,
  },
  inner: {
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  padded: {
    padding: Spacing.gutterLg,
  },
});
