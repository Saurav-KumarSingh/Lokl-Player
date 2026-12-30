import { Image } from 'expo-image';
import {
  TabList,
  TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';

import { getCardShadow, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useIsDarkTheme, useTheme } from '@/hooks/use-theme';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton>Library</TabButton>
          </TabTrigger>
          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton>Explore</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'>;

export function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  const theme = useTheme();

  return (
    <Pressable {...props} style={({ pressed }) => pressed && styles.pressed}>
      <View
        style={[
          styles.tabButtonView,
          {
            backgroundColor: isFocused ? theme.primary : 'transparent',
          },
        ]}>
        <ThemedText
          type="labelLg"
          style={{ color: isFocused ? theme.onPrimary : theme.onSurfaceVariant }}>
          {children}
        </ThemedText>
      </View>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  const theme = useTheme();
  const isDark = useIsDarkTheme();

  return (
    <View {...props} style={styles.tabListContainer}>
      <View
        style={[
          styles.innerContainer,
          getCardShadow(isDark),
          {
            backgroundColor: theme.surfaceContainerLow,
            borderColor: theme.outlineVariant,
          },
        ]}>
        <View style={styles.brandRow}>
          <Image source={require('@/assets/images/favicon.png')} style={styles.brandIcon} />
          <ThemedText type="titleLg">Lokl</ThemedText>
        </View>

        <View style={styles.tabsRow}>{props.children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    top: 0,
    width: '100%',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterMd,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    zIndex: 100,
  },
  innerContainer: {
    paddingVertical: Spacing.gutterSm,
    paddingHorizontal: Spacing.gutterLg,
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexGrow: 1,
    gap: Spacing.gutterMd,
    maxWidth: MaxContentWidth,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  brandIcon: {
    width: 24,
    height: 24,
    borderRadius: Radii.sm,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
  pressed: {
    opacity: 0.82,
  },
  tabButtonView: {
    paddingVertical: 7,
    paddingHorizontal: Spacing.gutterLg,
    borderRadius: Radii.full,
  },
});
