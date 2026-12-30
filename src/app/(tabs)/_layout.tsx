import { Tabs } from 'expo-router';
import { useCallback, useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { BottomDock } from '@/components/bottom-dock';
import { SearchOverlay } from '@/components/search-overlay';
import { useStrings } from '@/context/app-context';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export default function TabsLayout() {
  const strings = useStrings();
  const [headerHeight, setHeaderHeight] = useState(0);

  const renderHeader = useCallback(
    () => <AppHeader onHeightChange={setHeaderHeight} />,
    []
  );
  const renderTabBar = useCallback((props: TabBarProps) => <BottomDock {...props} />, []);

  return (
    <View style={styles.root}>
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

      {headerHeight > 0 && (
        <View pointerEvents="box-none" style={[styles.overlaySlot, { top: headerHeight }]}>
          <SearchOverlay />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlaySlot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
});
