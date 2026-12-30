import type { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { memo, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MiniPlayer } from '@/components/media/mini-player';
import { ThemedText } from '@/components/themed-text';
import type { SymbolName } from '@/components/ui';
import { getDockedBarShadow, Radii, Spacing } from '@/constants/theme';
import { useStrings } from '@/context/app-context';
import { useIsDarkTheme, useTheme } from '@/hooks/use-theme';

type TabConfig = {
  routeName: string;
  labelKey: 'video' | 'music' | 'photos' | 'playlist' | 'settings';
  icon: SymbolName;
  activeIcon: SymbolName;
};

const TAB_CONFIGS: TabConfig[] = [
  {
    routeName: 'index',
    labelKey: 'video',
    icon: { ios: 'film', android: 'movie', web: 'movie' },
    activeIcon: { ios: 'film.fill', android: 'movie', web: 'movie' },
  },
  {
    routeName: 'music',
    labelKey: 'music',
    icon: { ios: 'music.note', android: 'music_note', web: 'music_note' },
    activeIcon: { ios: 'music.note', android: 'music_note', web: 'music_note' },
  },
  {
    routeName: 'photos',
    labelKey: 'photos',
    icon: { ios: 'photo.on.rectangle', android: 'photo_library', web: 'photo_library' },
    activeIcon: {
      ios: 'photo.fill.on.rectangle.fill',
      android: 'photo_library',
      web: 'photo_library',
    },
  },
  {
    routeName: 'playlist',
    labelKey: 'playlist',
    icon: { ios: 'music.note.list', android: 'queue_music', web: 'queue_music' },
    activeIcon: { ios: 'music.note.list', android: 'queue_music', web: 'queue_music' },
  },
  {
    routeName: 'settings',
    labelKey: 'settings',
    icon: { ios: 'gearshape', android: 'settings', web: 'settings' },
    activeIcon: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
  },
];

type DockTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export const BottomDock = memo(function BottomDock({
  state,
  emitter,
  navigateToTab,
}: DockTabBarProps) {
  const theme = useTheme();
  const isDark = useIsDarkTheme();
  const insets = useSafeAreaInsets();
  const strings = useStrings();
  const showMiniPlayer = state.routes[state.index]?.name === 'music';

  return (
    <View
      style={[
        styles.dock,
        getDockedBarShadow(isDark),
        {
          backgroundColor: theme.surfaceContainerLow,
          borderTopColor: theme.outlineVariant,
          paddingBottom: Math.max(insets.bottom, 6),
        },
      ]}>
      {showMiniPlayer && <MiniPlayer />}

      <View
        style={[
          styles.tabBar,
          showMiniPlayer && {
            borderTopColor: theme.outlineVariant,
            borderTopWidth: StyleSheet.hairlineWidth,
          },
        ]}>
        {TAB_CONFIGS.map((tab) => {
          const routeIndex = state.routes.findIndex((r) => r.name === tab.routeName);
          const route = routeIndex >= 0 ? state.routes[routeIndex] : null;
          const isFocused = routeIndex === state.index;

          const onPress = () => {
            if (!route) return;
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const label = strings.tabs[tab.labelKey];

          return (
            <Pressable
              key={tab.routeName}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
              onPress={onPress}
              style={({ pressed }) => [styles.tabItem, pressed && { opacity: 0.78 }]}>
              <View
                style={[
                  styles.tabPill,
                  { backgroundColor: isFocused ? theme.secondaryContainer : 'transparent' },
                ]}>
                <SymbolView
                  name={isFocused ? tab.activeIcon : tab.icon}
                  size={19}
                  tintColor={isFocused ? theme.primary : theme.onSurfaceVariant}
                />
              </View>
              <ThemedText
                type="labelSm"
                style={[
                  styles.tabLabel,
                  { color: isFocused ? theme.primary : theme.onSurfaceVariant },
                ]}
                numberOfLines={1}>
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  dock: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 6,
    paddingBottom: 4,
    paddingHorizontal: Spacing.gutterXs,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  tabPill: {
    width: 50,
    height: 28,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
  },
});
