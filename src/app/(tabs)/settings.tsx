import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  SegmentedControl,
  type SegmentedOption,
} from '@/components/settings/segmented-control';
import { SettingsRow } from '@/components/settings/settings-row';
import { Button, Card, Screen, ScreenHeader, Section, Toggle } from '@/components/ui';
import { formatString } from '@/config';
import { useAppTheme, usePreferences, useStrings, type ThemeMode } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { clearVideoThumbnailCache } from '@/services/video-thumbnails';

export default function SettingsScreen() {
  const strings = useStrings();
  const { themeMode, setThemeMode } = useAppTheme();
  const { autoResumeVideos, setAutoResumeVideos, backgroundAudio, setBackgroundAudio } =
    usePreferences();
  const { videos, tracks, photos, isScanning, permissionStatus, scanLibrary } =
    useMediaLibrary();

  const [cacheCleared, setCacheCleared] = useState(false);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    };
  }, []);

  const handleActionStub = useCallback(() => {}, []);

  const handleScan = useCallback(() => {
    scanLibrary().catch(() => {});
  }, [scanLibrary]);

  const handleClearCache = useCallback(async () => {
    clearVideoThumbnailCache();
    await Promise.allSettled([Image.clearMemoryCache(), Image.clearDiskCache()]);
    setCacheCleared(true);
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    clearTimerRef.current = setTimeout(() => setCacheCleared(false), 2000);
  }, []);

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

  const librarySummary =
    permissionStatus === 'denied'
      ? strings.settings.permissionNeeded
      : formatString(strings.settings.indexedSummary, {
          videos: videos.length,
          tracks: tracks.length,
          photos: photos.length,
        });

  return (
    <Screen contentStyle={styles.content}>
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

      <Section title={strings.settings.library}>
        <Card padded={false} variant="elevated">
          <SettingsRow
            icon={{ ios: 'folder', android: 'perm_media', web: 'perm_media' }}
            label={strings.settings.localLibrary}
            description={librarySummary}
            showDivider
            trailing={
              <Button
                label={isScanning ? strings.common.scanning : strings.settings.rescan}
                size="sm"
                variant="tonal"
                disabled={isScanning}
                icon={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }}
                onPress={handleScan}
              />
            }
          />
          <SettingsRow
            icon={{ ios: 'trash', android: 'delete_outline', web: 'delete_outline' }}
            label={strings.settings.clearCache}
            description={strings.settings.clearCacheDesc}
            showDivider
            trailing={
              <Button
                label={cacheCleared ? strings.settings.cacheCleared : strings.settings.clear}
                size="sm"
                variant="tonal"
                disabled={cacheCleared}
                onPress={handleClearCache}
              />
            }
          />
          <SettingsRow
            icon={{ ios: 'captions.bubble', android: 'closed_caption', web: 'closed_caption' }}
            label={strings.settings.subtitleAppearance}
            showChevron
            onPress={handleActionStub}
          />
        </Card>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
  },
});
