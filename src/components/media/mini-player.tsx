import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { memo, useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MediaImage } from '@/components/media/media-image';
import { ThemedText } from '@/components/themed-text';
import { formatString } from '@/config';
import { Radii, Spacing } from '@/constants/theme';
import { usePlayback, usePlaybackProgress, useStrings } from '@/context/app-context';
import { useTheme } from '@/hooks/use-theme';

export const MiniPlayer = memo(function MiniPlayer() {
  const theme = useTheme();
  const strings = useStrings();
  const { currentTrack, isPlaying, togglePlay, nextTrack } = usePlayback();
  const { elapsed, duration, progress } = usePlaybackProgress();

  const handleOpenNowPlaying = useCallback(() => {
    router.push('/now-playing');
  }, []);

  if (!currentTrack) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={[styles.progressTrack, { backgroundColor: theme.surfaceContainerHigh }]}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.round(progress * 100)}%`,
              backgroundColor: theme.primary,
            },
          ]}
        />
      </View>

      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.nowPlaying.title}
          onPress={handleOpenNowPlaying}
          style={({ pressed }) => [styles.trackTap, pressed && { opacity: 0.78 }]}>
          {currentTrack.image ? (
            <MediaImage source={currentTrack.image} recyclingKey={currentTrack.id} style={styles.art} />
          ) : (
            <View style={[styles.art, styles.artFallback, { backgroundColor: theme.surfaceContainerHigh }]}>
              <SymbolView
                name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }}
                size={18}
                tintColor={theme.primary}
              />
            </View>
          )}

          <View style={styles.meta}>
            <ThemedText type="titleSm" numberOfLines={1}>
              {currentTrack.title}
            </ThemedText>
            <ThemedText
              type="monoSm"
              themeColor="onSurfaceVariant"
              style={styles.subtitle}
              numberOfLines={1}>
              {formatString(strings.music.nowPlayingMeta, {
                elapsed,
                duration,
              })}
            </ThemedText>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? strings.common.pause : strings.common.play}
          onPress={togglePlay}
          style={({ pressed }) => [
            styles.playBtn,
            {
              backgroundColor: theme.primary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <SymbolView
            name={
              isPlaying
                ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
                : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
            }
            size={18}
            tintColor={theme.onPrimary}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.common.nextTrack}
          onPress={nextTrack}
          style={({ pressed }) => [styles.nextBtn, { opacity: pressed ? 0.65 : 1 }]}>
          <SymbolView
            name={{ ios: 'forward.end.fill', android: 'skip_next', web: 'skip_next' }}
            size={20}
            tintColor={theme.onSurface}
          />
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  progressTrack: {
    height: 3,
    width: '100%',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: 10,
    gap: 10,
  },
  trackTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  art: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
  },
  artFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  subtitle: {
    fontSize: 11,
    letterSpacing: -0.2,
  },
  playBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtn: {
    width: 30,
    height: 30,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
