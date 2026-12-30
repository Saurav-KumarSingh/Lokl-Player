import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import {
  SegmentedControl,
  type SegmentedOption,
} from '@/components/settings/segmented-control';
import { SettingsRow } from '@/components/settings/settings-row';
import { ThemedText } from '@/components/themed-text';
import { Card, Screen, ScreenHeader, Section, Toggle, type SymbolName } from '@/components/ui';
import { formatString } from '@/config';
import { useAppTheme, usePreferences, useStrings, type ThemeMode } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { useTheme } from '@/hooks/use-theme';

export default function SettingsScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const { themeMode, setThemeMode } = useAppTheme();
  const { autoResumeVideos, setAutoResumeVideos, backgroundAudio, setBackgroundAudio } =
    usePreferences();
  const { videos, tracks, photos, isScanning, permissionStatus, scanLibrary } =
    useMediaLibrary();

  const handleActionStub = useCallback(() => {}, []);

  const handleScan = useCallback(() => {
    scanLibrary().catch(() => {});
  }, [scanLibrary]);

  const themeOptions = useMemo<SegmentedOption<ThemeMode>[]>(
    () => [
      {
        value: 'light',
        label: strings.settings.themeWarmCream,
        icon: { ios: 'sun.max.fill', android: 'wb_sunny', web: 'wb_sunny' },
      },
      {
        value: 'dark',
        label: strings.settings.themeDeepEspresso,
        icon: { ios: 'moon.fill', android: 'dark_mode', web: 'dark_mode' },
      },
    ],
    [strings.settings.themeWarmCream, strings.settings.themeDeepEspresso]
  );

  const libraryRows = useMemo<{ id: string; label: string; icon: SymbolName }[]>(
    () => [
      {
        id: 'subtitles',
        label: strings.settings.subtitleAppearance,
        icon: { ios: 'captions.bubble', android: 'closed_caption', web: 'closed_caption' },
      },
      {
        id: 'equalizer',
        label: strings.settings.audioEqualizer,
        icon: { ios: 'waveform', android: 'equalizer', web: 'equalizer' },
      },
    ],
    [strings.settings.subtitleAppearance, strings.settings.audioEqualizer]
  );

  return (
    <Screen>
      <ScreenHeader title={strings.settings.title} />

      <Section title={strings.settings.appearance}>
        <SegmentedControl options={themeOptions} value={themeMode} onChange={setThemeMode} />
      </Section>

      <Section title={strings.settings.playback}>
        <Card padded={false} variant="elevated">
          <SettingsRow
            icon={{ ios: 'play.circle', android: 'play_arrow', web: 'play_arrow' }}
            label={strings.settings.autoResumeVideos}
            showDivider
            trailing={<Toggle value={autoResumeVideos} onValueChange={setAutoResumeVideos} />}
          />
          <SettingsRow
            icon={{ ios: 'headphones', android: 'headphones', web: 'headphones' }}
            label={strings.settings.backgroundAudio}
            trailing={<Toggle value={backgroundAudio} onValueChange={setBackgroundAudio} />}
          />
        </Card>
      </Section>

      <Section
        title={strings.settings.libraryAndAudio}
        action={
          <Pressable
            accessibilityRole="button"
            disabled={isScanning}
            onPress={handleScan}
            style={({ pressed }) => [styles.scanLink, pressed && { opacity: 0.7 }]}>
            <SymbolView
              name={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }}
              size={14}
              tintColor={theme.primary}
            />
            <ThemedText type="labelMd" themeColor="primary">
              {isScanning ? strings.common.scanning : strings.settings.rescan}
            </ThemedText>
          </Pressable>
        }>
        <ThemedText type="bodySm" themeColor="onSurfaceVariant">
          {permissionStatus === 'denied'
            ? strings.settings.permissionNeeded
            : formatString(strings.settings.indexedSummary, {
                videos: videos.length,
                tracks: tracks.length,
                photos: photos.length,
              })}
        </ThemedText>

        <Card padded={false} variant="elevated">
          {libraryRows.map((row, idx) => (
            <SettingsRow
              key={row.id}
              icon={row.icon}
              label={row.label}
              showChevron
              showDivider={idx < libraryRows.length - 1}
              onPress={handleActionStub}
            />
          ))}
        </Card>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scanLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
});
