import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

export type ChipProps = {
  label: string;
  selected?: boolean;
  icon?: SymbolName;
  removable?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
};

export function Chip({
  label,
  selected = false,
  icon,
  removable = false,
  onPress,
  style,
}: ChipProps) {
  const theme = useTheme();

  const backgroundColor = selected ? theme.primary : theme.surfaceContainer;
  const borderColor = selected ? theme.primary : theme.outlineVariant;
  const foregroundColor = selected ? theme.onPrimary : theme.onSurfaceVariant;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor,
          borderColor,
          opacity: pressed ? 0.84 : 1,
        },
        style,
      ]}>
      {icon && <SymbolView name={icon} size={14} tintColor={foregroundColor} />}
      <ThemedText type="labelMd" style={{ color: foregroundColor }} numberOfLines={1}>
        {label}
      </ThemedText>
      {removable && (
        <SymbolView
          name={{ ios: 'xmark', android: 'close', web: 'close' }}
          size={12}
          tintColor={foregroundColor}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.gutterMd,
    paddingVertical: 7,
    gap: 6,
    alignSelf: 'flex-start',
  },
});
