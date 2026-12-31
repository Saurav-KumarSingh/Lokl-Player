import { NunitoSans_600SemiBold } from '@expo-google-fonts/nunito-sans/600SemiBold';
import { NunitoSans_700Bold } from '@expo-google-fonts/nunito-sans/700Bold';
import { OpenSans_400Regular } from '@expo-google-fonts/open-sans/400Regular';
import { OpenSans_600SemiBold } from '@expo-google-fonts/open-sans/600SemiBold';
import { SourceCodePro_500Medium } from '@expo-google-fonts/source-code-pro/500Medium';
import { useFonts } from 'expo-font';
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

const FONT_ASSETS = {
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
  OpenSans_400Regular,
  OpenSans_600SemiBold,
  SourceCodePro_500Medium,
};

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
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);

  useEffect(() => {
    if (fontError || (fontsLoaded && Platform.OS === 'web')) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <AppProvider>
      <RootNavigator />
    </AppProvider>
  );
}
