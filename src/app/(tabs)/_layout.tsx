import { Tabs } from 'expo-router';
import { useCallback, type ComponentProps } from 'react';

import { AppHeader } from '@/components/app-header';
import { BottomDock } from '@/components/bottom-dock';
import { useStrings } from '@/context/app-context';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export default function TabsLayout() {
  const strings = useStrings();

  const renderHeader = useCallback(() => <AppHeader />, []);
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
