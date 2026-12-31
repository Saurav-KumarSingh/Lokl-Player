import { NavigationBar } from 'expo-navigation-bar';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { NavigationThemes } from '@/constants/theme';
import { AppProvider, useAppTheme } from '@/context/app-context';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { themeMode } = useAppTheme();
  const isDark = themeMode === 'dark';

  return (
    <ThemeProvider value={isDark ? NavigationThemes.dark : NavigationThemes.light}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationBar style={isDark ? 'dark' : 'light'} />
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="now-playing" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="player/[id]" options={{ animation: 'fade' }} />
        <Stack.Screen name="photo/[id]" options={{ animation: 'fade' }} />
        <Stack.Screen name="playlist/[id]" />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === 'web') {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, []);

  return (
    <AppProvider>
      <RootNavigator />
    </AppProvider>
  );
}
