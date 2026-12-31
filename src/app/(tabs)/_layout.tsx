import { Tabs, useSegments } from 'expo-router';
import { useCallback, useEffect, type ComponentProps } from 'react';

import { AppHeader } from '@/components/app-header';
import { BottomDock } from '@/components/bottom-dock';
import { useSearch, useStrings } from '@/context/app-context';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const SEARCH_TABS = new Set(['index', 'music']);

export default function TabsLayout() {
  const strings = useStrings();
  const segments = useSegments();
  const { setSearchOpen, setSearchQuery } = useSearch();

  const activeTab = segments[1] ?? 'index';

  // Reset search when switching tabs so each tab only filters its own items.
  useEffect(() => {
    setSearchOpen(false);
    setSearchQuery('');
  }, [activeTab, setSearchOpen, setSearchQuery]);

  const renderHeader = useCallback(
    ({ route }: { route: { name: string } }) => (
      <AppHeader
        showSearch={SEARCH_TABS.has(route.name)}
        searchPlaceholder={
          route.name === 'music'
            ? strings.app.searchMusicPlaceholder
            : strings.app.searchVideosPlaceholder
        }
      />
    ),
    [strings.app.searchMusicPlaceholder, strings.app.searchVideosPlaceholder]
  );
  const renderTabBar = useCallback((props: TabBarProps) => <BottomDock {...props} />, []);

  return (
    <Tabs
      screenOptions={{
        header: renderHeader,
      }}
      tabBar={renderTabBar}>
      <Tabs.Screen name="index" options={{ title: strings.tabs.video }} />
      <Tabs.Screen name="music" options={{ title: strings.tabs.music }} />
      <Tabs.Screen name="photos" options={{ title: strings.tabs.photos }} />
      <Tabs.Screen name="playlist" options={{ title: strings.tabs.playlist }} />
      <Tabs.Screen name="settings" options={{ title: strings.tabs.settings }} />
    </Tabs>
  );
}
