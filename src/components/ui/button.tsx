import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type PressableProps, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { SymbolName } from '@/components/ui/types';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'ghost' | 'icon';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: SymbolName;
  trailingIcon?: SymbolName;
  accessibilityLabel?: string;
  fullWidth?: boolean;
  style?: ViewStyle;
  children?: ReactNode;
};

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  icon,
  trailingIcon,
  accessibilityLabel,
  fullWidth = false,
  disabled = false,
  style,
  children,
  ...rest
}: ButtonProps) {
  const theme = useTheme();

  const backgroundColor = {
    primary: theme.primary,
    secondary: theme.surfaceContainerLow,
    tonal: theme.secondaryContainer,
    ghost: 'transparent',
    icon: theme.secondaryContainer,
  }[variant];

  const foregroundColor = {
    primary: theme.onPrimary,
    secondary: theme.onSurface,
    tonal: theme.onSecondaryContainer,
    ghost: theme.primary,
    icon: theme.onSecondaryContainer,
  }[variant];

  const borderColor = variant === 'secondary' ? theme.outlineVariant : 'transparent';

  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 18 : 16;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        variant === 'icon' ? styles[`icon_${size}`] : styles[`size_${size}`],
        {
          backgroundColor,
          borderColor,
          borderWidth: variant === 'secondary' ? StyleSheet.hairlineWidth * 2 : 0,
          opacity: disabled ? 0.45 : pressed ? 0.86 : 1,
          transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
      {...rest}>
      {icon && <SymbolView name={icon} size={iconSize} tintColor={foregroundColor} />}
      {label ? (
        <ThemedText
          type={size === 'sm' ? 'labelMd' : 'labelLg'}
          style={{ color: foregroundColor }}
          numberOfLines={1}>
          {label}
        </ThemedText>
      ) : (
        children
      )}
      {trailingIcon && (
        <SymbolView name={trailingIcon} size={iconSize} tintColor={foregroundColor} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.full,
    overflow: 'hidden',
    gap: Spacing.gutterSm,
  },
  size_sm: {
    minHeight: 34,
    paddingHorizontal: Spacing.gutterMd,
    paddingVertical: 6,
  },
  size_md: {
    minHeight: 42,
    paddingHorizontal: Spacing.gutterLg,
    paddingVertical: 10,
  },
  size_lg: {
    minHeight: 50,
    paddingHorizontal: Spacing.gutterXl,
    paddingVertical: 12,
  },
  icon_sm: {
    width: 34,
    height: 34,
  },
  icon_md: {
    width: 42,
    height: 42,
  },
  icon_lg: {
    width: 50,
    height: 50,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
});
