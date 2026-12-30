import { SymbolView } from 'expo-symbols';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

export type ListItemProps = {
  title: string;
  subtitle?: string;
  meta?: string;
  leadingIcon?: SymbolName;
  trailing?: ReactNode;
  showChevron?: boolean;
  divider?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
};

export function ListItem({
  title,
  subtitle,
  meta,
  leadingIcon,
  trailing,
  showChevron = false,
  divider = false,
  onPress,
  style,
}: ListItemProps) {
  const theme = useTheme();

  const content = (
    <View
      style={[
        styles.row,
        divider && {
          borderBottomColor: theme.outlineVariant,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
        style,
      ]}>
      {leadingIcon && (
        <View style={[styles.iconTile, { backgroundColor: theme.secondaryContainer }]}>
          <SymbolView name={leadingIcon} size={18} tintColor={theme.primary} />
        </View>
      )}

      <View style={styles.textColumn}>
        <ThemedText type="titleMd" numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle && (
          <ThemedText type="bodySm" themeColor="onSurfaceVariant" numberOfLines={1}>
            {subtitle}
          </ThemedText>
        )}
      </View>

      {meta && (
        <ThemedText type="monoSm" themeColor="onSurfaceVariant">
          {meta}
        </ThemedText>
      )}

      {trailing}

      {showChevron && (
        <SymbolView
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={14}
          tintColor={theme.onSurfaceVariant}
        />
      )}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        pressed && { backgroundColor: theme.surfaceContainerHigh },
      ]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.gutterMd,
    paddingHorizontal: Spacing.gutterLg,
    gap: Spacing.gutterMd,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textColumn: {
    flex: 1,
    gap: 2,
  },
});
