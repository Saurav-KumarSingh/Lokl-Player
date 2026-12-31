import { SymbolView } from 'expo-symbols';
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { SymbolName } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type SettingsRowProps = {
  icon: SymbolName;
  label: string;
  description?: string;
  trailing?: ReactNode;
  showChevron?: boolean;
  showDivider?: boolean;
  onPress?: () => void;
};

export const SettingsRow = memo(function SettingsRow({
  icon,
  label,
  description,
  trailing,
  showChevron = false,
  showDivider = false,
  onPress,
}: SettingsRowProps) {
  const theme = useTheme();

  const rowContent = (
    <View
      style={[
        styles.row,
        showDivider && {
          borderBottomColor: theme.outlineVariant,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}>
      <SymbolView name={icon} size={18} tintColor={theme.primary} />
      <View style={styles.labelWrap}>
        <ThemedText type="bodyMd">{label}</ThemedText>
        {description ? (
          <ThemedText type="bodySm" themeColor="onSurfaceVariant" numberOfLines={2}>
            {description}
          </ThemedText>
        ) : null}
      </View>
      {trailing}
      {showChevron && (
        <SymbolView
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={15}
          tintColor={theme.onSurfaceVariant}
        />
      )}
    </View>
  );

  if (!onPress) {
    return rowContent;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [pressed && { backgroundColor: theme.surfaceContainerHigh }]}>
      {rowContent}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: Spacing.gutterLg,
    gap: Spacing.gutterMd,
  },
  labelWrap: {
    flex: 1,
    gap: 2,
  },
});
