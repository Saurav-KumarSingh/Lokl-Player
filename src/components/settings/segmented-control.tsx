import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { SymbolName } from '@/components/ui';
import { getCardShadow, Radii } from '@/constants/theme';
import { useIsDarkTheme, useTheme } from '@/hooks/use-theme';

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  icon: SymbolName;
};

type SegmentedControlProps<T extends string> = {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const isDark = useIsDarkTheme();

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: theme.surfaceContainer,
          borderColor: theme.outlineVariant,
        },
      ]}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.value)}
            style={[
              styles.btn,
              active && [getCardShadow(isDark), { backgroundColor: theme.surfaceContainerLow }],
            ]}>
            <SymbolView
              name={opt.icon}
              size={15}
              tintColor={active ? theme.primary : theme.onSurfaceVariant}
            />
            <ThemedText
              type="labelLg"
              style={{ color: active ? theme.onSurface : theme.onSurfaceVariant }}>
              {opt.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: Radii.md,
    gap: 7,
  },
});
