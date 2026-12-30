import { useEvent } from 'expo';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { formatString } from '@/config';
import { Radii, Spacing } from '@/constants/theme';
import { usePreferences, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { useTheme } from '@/hooks/use-theme';
import type { MediaRecord } from '@/types/media';

function VideoPlayerStage({
  record,
  autoResume,
  onSavePosition,
}: {
  record: MediaRecord;
  autoResume: boolean;
  onSavePosition: (id: string, positionMs: number) => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const strings = useStrings();
  const lastSavedSecRef = useRef(-1);

  const player = useVideoPlayer({ uri: record.uri }, (instance) => {
    instance.timeUpdateEventInterval = 1;
    instance.loop = false;
    if (autoResume && record.lastPositionMs > 3000) {
      instance.currentTime = record.lastPositionMs / 1000;
    }
    instance.play();
  });

  const { status, error } = useEvent(player, 'statusChange', {
    status: player.status,
  });

  useEffect(() => {
    const subscription = player.addListener('timeUpdate', ({ currentTime }) => {
      const rounded = Math.floor(currentTime);
      if (rounded > 0 && rounded !== lastSavedSecRef.current && rounded % 5 === 0) {
        lastSavedSecRef.current = rounded;
        onSavePosition(record.id, rounded * 1000).catch(() => {});
      }
    });

    return () => {
      subscription.remove();
      const finalMs = Math.floor((player.currentTime || 0) * 1000);
      if (finalMs > 1000) {
        onSavePosition(record.id, finalMs).catch(() => {});
      }
    };
  }, [player, record.id, onSavePosition]);

  const handleBack = useCallback(() => {
    const finalMs = Math.floor((player.currentTime || 0) * 1000);
    if (finalMs > 1000) {
      onSavePosition(record.id, finalMs).catch(() => {});
    }
    router.back();
  }, [player, record.id, onSavePosition]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <VideoView
        player={player}
        style={styles.video}
        contentFit="contain"
        nativeControls
        allowsPictureInPicture
        startsPictureInPictureAutomatically={false}
      />

      <View
        style={[
          styles.topBar,
          { paddingTop: Math.max(insets.top, 12) },
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.common.back}
          onPress={handleBack}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.75 }]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={20}
            tintColor="#F7F3EE"
          />
        </Pressable>

        <View style={styles.titleBlock}>
          <ThemedText type="titleMd" style={styles.lightText} numberOfLines={1}>
            {record.title}
          </ThemedText>
          <ThemedText type="monoSm" style={styles.subtleLightText} numberOfLines={1}>
            {record.format} • {record.folder}
          </ThemedText>
        </View>
      </View>

      {status === 'loading' && (
        <View style={styles.centerOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color="#F7F3EE" />
          <ThemedText type="bodySm" style={styles.lightText}>
            {strings.player.loading}
          </ThemedText>
        </View>
      )}

      {status === 'error' && (
        <View style={styles.errorOverlay}>
          <SymbolView
            name={{ ios: 'exclamationmark.triangle', android: 'error_outline', web: 'error_outline' }}
            size={36}
            tintColor="#E4B58D"
          />
          <ThemedText type="bodyMd" style={[styles.lightText, styles.centeredText]}>
            {formatString(strings.player.unsupportedError, { format: record.format })}
          </ThemedText>
          {error?.message ? (
            <ThemedText type="monoSm" style={[styles.subtleLightText, styles.centeredText]}>
              {error.message}
            </ThemedText>
          ) : null}
          <Button label={strings.player.goBack} variant="primary" onPress={handleBack} />
        </View>
      )}
    </View>
  );
}

export default function VideoPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const strings = useStrings();
  const { autoResumeVideos } = usePreferences();
  const { getRecordById, saveVideoPosition } = useMediaLibrary();

  const decodedId = id ? decodeURIComponent(id) : '';
  const [record, setRecord] = useState<MediaRecord | null>(null);
  const [loaded, setLoaded] = useState(!decodedId);

  useEffect(() => {
    if (!decodedId) return;
    let active = true;

    getRecordById(decodedId)
      .then((found) => {
        if (active) setRecord(found);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [decodedId, getRecordById]);

  if (!loaded) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: '#12100E' }]}>
        <ActivityIndicator size="large" color={theme.sand} />
      </View>
    );
  }

  if (!record) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: '#12100E' }]}>
        <ThemedText type="titleMd" style={[styles.lightText, styles.centeredText]}>
          {strings.player.notFound}
        </ThemedText>
        <Button label={strings.player.goBack} variant="primary" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <VideoPlayerStage
      record={record}
      autoResume={autoResumeVideos}
      onSavePosition={saveVideoPosition}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  video: {
    flex: 1,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.pageMargin,
    gap: Spacing.gutterLg,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: 14,
    gap: Spacing.gutterMd,
    backgroundColor: 'rgba(18, 16, 14, 0.55)',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  lightText: {
    color: '#F7F3EE',
  },
  subtleLightText: {
    color: 'rgba(247, 243, 238, 0.72)',
  },
  centeredText: {
    textAlign: 'center',
  },
  centerOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.gutterSm,
  },
  errorOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(18, 16, 14, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.pageMargin * 1.5,
    gap: Spacing.gutterMd,
  },
});
