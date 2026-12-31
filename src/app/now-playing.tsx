import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MediaImage } from '@/components/media/media-image';
import { ThemedText } from '@/components/themed-text';
import { Button, Chip, EmptyState } from '@/components/ui';
import { getCardShadow, Radii, Spacing } from '@/constants/theme';
import { usePlayback, usePlaybackProgress, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { usePlaylists } from '@/context/playlist-context';
import { useIsDarkTheme, useTheme } from '@/hooks/use-theme';
import { formatDuration, type TrackItem } from '@/types/media';

const SPEED_CYCLE: readonly number[] = [0.75, 1, 1.25, 1.5, 2];
const SPEED_OPTIONS: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2];

const ICON_DISMISS = {
  ios: 'chevron.down',
  android: 'keyboard_arrow_down',
  web: 'keyboard_arrow_down',
} as const;
const ICON_MORE = { ios: 'ellipsis', android: 'more_vert', web: 'more_vert' } as const;
const ICON_MUSIC = { ios: 'music.note', android: 'music_note', web: 'music_note' } as const;
const ICON_HEART = { ios: 'heart', android: 'favorite_border', web: 'favorite_border' } as const;
const ICON_HEART_FILL = { ios: 'heart.fill', android: 'favorite', web: 'favorite' } as const;
const ICON_SHUFFLE = { ios: 'shuffle', android: 'shuffle', web: 'shuffle' } as const;
const ICON_PREV = {
  ios: 'backward.end.fill',
  android: 'skip_previous',
  web: 'skip_previous',
} as const;
const ICON_NEXT = { ios: 'forward.end.fill', android: 'skip_next', web: 'skip_next' } as const;
const ICON_PLAY = { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' } as const;
const ICON_PAUSE = { ios: 'pause.fill', android: 'pause', web: 'pause' } as const;
const ICON_REPEAT = { ios: 'repeat', android: 'repeat', web: 'repeat' } as const;
const ICON_REPEAT_ONE = { ios: 'repeat.1', android: 'repeat_one', web: 'repeat_one' } as const;
const ICON_QUEUE = {
  ios: 'music.note.list',
  android: 'queue_music',
  web: 'queue_music',
} as const;
const ICON_CHECK = {
  ios: 'checkmark.circle.fill',
  android: 'check_circle',
  web: 'check_circle',
} as const;
const ICON_WAVEFORM = { ios: 'waveform', android: 'equalizer', web: 'equalizer' } as const;

const trackKeyExtractor = (item: TrackItem) => item.id;

/**
 * Isolated audio scrubber so 500ms playback progress ticks only re-render the bar
 * and timestamps, leaving the header, artwork, and transport buttons untouched.
 */
const AudioScrubberBar = memo(function AudioScrubberBar({
  onSeek,
}: {
  onSeek: (seconds: number) => void;
}) {
  const theme = useTheme();
  const { elapsed, duration, positionSeconds, durationSeconds } = usePlaybackProgress();

  const trackWidthRef = useRef(0);
  const seekTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);
  const [pendingSeekSec, setPendingSeekSec] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (seekTimerRef.current) clearTimeout(seekTimerRef.current);
    };
  }, []);

  const computeRatio = useCallback((evt: GestureResponderEvent) => {
    const innerWidth = trackWidthRef.current - 14;
    if (innerWidth <= 0) return 0;
    return Math.min(1, Math.max(0, (evt.nativeEvent.locationX - 7) / innerWidth));
  }, []);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    trackWidthRef.current = e.nativeEvent.layout.width;
  }, []);

  const handleGrant = useCallback(
    (evt: GestureResponderEvent) => {
      setScrubRatio(computeRatio(evt));
    },
    [computeRatio]
  );

  const handleMove = useCallback(
    (evt: GestureResponderEvent) => {
      setScrubRatio(computeRatio(evt));
    },
    [computeRatio]
  );

  const handleRelease = useCallback(
    (evt: GestureResponderEvent) => {
      const ratio = computeRatio(evt);
      setScrubRatio(null);
      if (durationSeconds > 0) {
        const targetSec = ratio * durationSeconds;
        setPendingSeekSec(targetSec);
        if (seekTimerRef.current) clearTimeout(seekTimerRef.current);
        seekTimerRef.current = setTimeout(() => {
          setPendingSeekSec(null);
        }, 800);
        onSeek(targetSec);
      }
    },
    [computeRatio, durationSeconds, onSeek]
  );

  const handleTerminate = useCallback(() => {
    setScrubRatio(null);
  }, []);

  const effectiveSec = pendingSeekSec ?? positionSeconds;
  const progress =
    scrubRatio !== null
      ? scrubRatio
      : durationSeconds > 0
        ? Math.min(1, Math.max(0, effectiveSec / durationSeconds))
        : 0;
  const pct = Math.round(Math.min(100, Math.max(0, progress * 100)) * 10) / 10;
  const displayElapsed =
    scrubRatio !== null && durationSeconds > 0
      ? formatDuration(scrubRatio * durationSeconds * 1000)
      : pendingSeekSec !== null
        ? formatDuration(pendingSeekSec * 1000)
        : elapsed;

  return (
    <View style={styles.scrubberSection}>
      <View
        onLayout={handleLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleGrant}
        onResponderMove={handleMove}
        onResponderRelease={handleRelease}
        onResponderTerminate={handleTerminate}
        style={styles.scrubberTouch}>
        {/* pointerEvents="none" keeps locationX relative to scrubberTouch on Android. */}
        <View
          style={[
            styles.scrubberTrack,
            { backgroundColor: theme.surfaceContainerHighest },
          ]}
          pointerEvents="none">
          <View
            style={[
              styles.scrubberFill,
              { width: `${pct}%`, backgroundColor: theme.primary },
            ]}
          />
          <View
            style={[
              styles.scrubberThumb,
              { left: `${pct}%`, backgroundColor: theme.primary },
            ]}
          />
        </View>
      </View>

      <View style={styles.timeRow}>
        <ThemedText type="monoSm" themeColor="onSurfaceVariant">
          {displayElapsed}
        </ThemedText>
        <ThemedText type="monoSm" themeColor="onSurfaceVariant">
          {duration}
        </ThemedText>
      </View>
    </View>
  );
});

export default function NowPlayingScreen() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const theme = useTheme();
  const isDark = useIsDarkTheme();
  const strings = useStrings();
  const { tracks } = useMediaLibrary();
  const { playlists, addTrackToPlaylist } = usePlaylists();
  const {
    currentTrack,
    isPlaying,
    shuffleEnabled,
    repeatMode,
    playbackRate,
    favoriteIds,
    playTrack,
    togglePlay,
    nextTrack,
    previousTrack,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    setPlaybackRate,
    toggleFavorite,
  } = usePlayback();

  const [queueOpen, setQueueOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);

  const artworkSize = useMemo(() => {
    const maxByWidth = width - Spacing.pageMargin * 2 - 12;
    const maxByHeight = Math.max(200, Math.floor(height * 0.42));
    return Math.max(200, Math.min(340, maxByWidth, maxByHeight));
  }, [width, height]);

  const handleDismiss = useCallback(() => {
    router.back();
  }, []);

  const handleCycleSpeed = useCallback(() => {
    const idx = SPEED_CYCLE.findIndex((s) => Math.abs(s - playbackRate) < 0.01);
    const next = SPEED_CYCLE[(idx + 1) % SPEED_CYCLE.length] ?? 1;
    setPlaybackRate(next);
  }, [playbackRate, setPlaybackRate]);

  const handleToggleFavorite = useCallback(() => {
    if (!currentTrack) return;
    toggleFavorite(currentTrack.id);
  }, [currentTrack, toggleFavorite]);

  const handleOpenQueue = useCallback(() => setQueueOpen(true), []);
  const handleCloseQueue = useCallback(() => setQueueOpen(false), []);
  const handleOpenOptions = useCallback(() => setOptionsOpen(true), []);
  const handleCloseOptions = useCallback(() => setOptionsOpen(false), []);

  const handleSelectQueueTrack = useCallback(
    (track: TrackItem) => {
      playTrack(track.id, track);
      setQueueOpen(false);
    },
    [playTrack]
  );

  const handleAddToPlaylist = useCallback(
    (playlistId: string) => {
      if (!currentTrack) return;
      addTrackToPlaylist(playlistId, currentTrack.id).catch(() => {});
    },
    [currentTrack, addTrackToPlaylist]
  );

  const renderQueueItem = useCallback(
    ({ item }: { item: TrackItem }) => {
      const active = currentTrack?.id === item.id;
      return (
        <Pressable
          onPress={() => handleSelectQueueTrack(item)}
          style={({ pressed }) => [
            styles.queueRow,
            active && { backgroundColor: theme.secondaryContainer },
            pressed && !active && { backgroundColor: theme.surfaceContainerHigh },
          ]}>
          <View
            style={[
              styles.queueArt,
              { backgroundColor: theme.surfaceContainerHigh },
            ]}>
            {item.image ? (
              <MediaImage source={item.image} recyclingKey={item.id} style={styles.fill} />
            ) : (
              <SymbolView name={ICON_MUSIC} size={16} tintColor={theme.primary} />
            )}
          </View>
          <View style={styles.queueMeta}>
            <ThemedText type="titleSm" numberOfLines={1}>
              {item.title}
            </ThemedText>
            <ThemedText type="monoSm" themeColor="onSurfaceVariant" numberOfLines={1}>
              {item.artist} • {item.duration}
            </ThemedText>
          </View>
          {active && <SymbolView name={ICON_WAVEFORM} size={17} tintColor={theme.primary} />}
        </Pressable>
      );
    },
    [currentTrack?.id, handleSelectQueueTrack, theme]
  );

  if (!currentTrack) {
    return (
      <View
        style={[
          styles.screen,
          styles.emptyCenter,
          { backgroundColor: theme.surface, paddingTop: insets.top },
        ]}>
        <EmptyState
          icon={ICON_MUSIC}
          message={strings.nowPlaying.noTrack}
          action={
            <Button
              label={strings.common.back}
              size="sm"
              variant="primary"
              onPress={handleDismiss}
            />
          }
        />
      </View>
    );
  }

  const isFavorite = favoriteIds.has(currentTrack.id);
  const repeatLabel =
    repeatMode === 'one'
      ? strings.nowPlaying.repeatOne
      : repeatMode === 'all'
        ? strings.nowPlaying.repeatAll
        : strings.nowPlaying.repeatOff;
  const speedLabel = `${Number.isInteger(playbackRate) ? `${playbackRate}.0` : playbackRate}×`;
  const cardShadow = getCardShadow(isDark);

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: theme.surface,
          paddingTop: Math.max(insets.top, 12),
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.nowPlaying.dismiss}
          onPress={handleDismiss}
          style={({ pressed }) => [
            styles.headerCircle,
            cardShadow,
            {
              backgroundColor: theme.surfaceContainerLowest,
              borderColor: theme.outlineVariant,
            },
            pressed && styles.pressedFade,
          ]}>
          <SymbolView name={ICON_DISMISS} size={20} tintColor={theme.onSurface} />
        </Pressable>

        <ThemedText type="titleMd" style={styles.headerTitle} numberOfLines={1}>
          {strings.nowPlaying.title}
        </ThemedText>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.nowPlaying.options}
          onPress={handleOpenOptions}
          style={({ pressed }) => [
            styles.headerCircle,
            cardShadow,
            {
              backgroundColor: theme.surfaceContainerLowest,
              borderColor: theme.outlineVariant,
            },
            pressed && styles.pressedFade,
          ]}>
          <SymbolView name={ICON_MORE} size={18} tintColor={theme.onSurface} />
        </Pressable>
      </View>

      {/* Center Artwork Frame */}
      <View style={styles.artworkStage}>
        <View
          style={[
            styles.artworkOuter,
            cardShadow,
            {
              width: artworkSize,
              height: artworkSize,
              backgroundColor: theme.surfaceContainerLowest,
              borderColor: theme.outlineVariant,
            },
          ]}>
          <View
            style={[
              styles.artworkInner,
              { backgroundColor: theme.surfaceContainerHigh },
            ]}>
            {currentTrack.image ? (
              <MediaImage
                source={currentTrack.image}
                recyclingKey={currentTrack.id}
                style={styles.fill}
              />
            ) : (
              <SymbolView name={ICON_MUSIC} size={64} tintColor={theme.primary} />
            )}
          </View>
        </View>
      </View>

      {/* Metadata + Controls */}
      <View style={styles.bottomSection}>
        <View style={styles.trackHeader}>
          <View style={styles.trackMeta}>
            <ThemedText type="headlineLgMobile" numberOfLines={1}>
              {currentTrack.title}
            </ThemedText>
            <ThemedText type="bodyMd" themeColor="onSurfaceVariant" numberOfLines={1}>
              {currentTrack.artist} • {currentTrack.format}
            </ThemedText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isFavorite ? strings.nowPlaying.unfavorite : strings.nowPlaying.favorite
            }
            hitSlop={10}
            onPress={handleToggleFavorite}
            style={({ pressed }) => [styles.iconHit, pressed && styles.pressedFade]}>
            <SymbolView
              name={isFavorite ? ICON_HEART_FILL : ICON_HEART}
              size={22}
              tintColor={isFavorite ? theme.primary : theme.onSurfaceVariant}
            />
          </Pressable>
        </View>

        <AudioScrubberBar onSeek={seekTo} />

        {/* Transport Row */}
        <View style={styles.transportRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.nowPlaying.shuffle}
            accessibilityState={{ selected: shuffleEnabled }}
            hitSlop={10}
            onPress={toggleShuffle}
            style={({ pressed }) => [styles.transportIcon, pressed && styles.pressedFade]}>
            <SymbolView
              name={ICON_SHUFFLE}
              size={20}
              tintColor={shuffleEnabled ? theme.primary : theme.onSurfaceVariant}
            />
            {shuffleEnabled && (
              <View style={[styles.activeDot, { backgroundColor: theme.primary }]} />
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.nowPlaying.previousTrack}
            hitSlop={10}
            onPress={previousTrack}
            style={({ pressed }) => [styles.transportIcon, pressed && styles.pressedFade]}>
            <SymbolView name={ICON_PREV} size={26} tintColor={theme.onSurface} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? strings.common.pause : strings.common.play}
            onPress={togglePlay}
            style={({ pressed }) => [
              styles.playHero,
              { backgroundColor: theme.primary },
              pressed && styles.playHeroPressed,
            ]}>
            <SymbolView
              name={isPlaying ? ICON_PAUSE : ICON_PLAY}
              size={28}
              tintColor={theme.onPrimary}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.common.nextTrack}
            hitSlop={10}
            onPress={nextTrack}
            style={({ pressed }) => [styles.transportIcon, pressed && styles.pressedFade]}>
            <SymbolView name={ICON_NEXT} size={26} tintColor={theme.onSurface} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={repeatLabel}
            accessibilityState={{ selected: repeatMode !== 'off' }}
            hitSlop={10}
            onPress={cycleRepeat}
            style={({ pressed }) => [styles.transportIcon, pressed && styles.pressedFade]}>
            <SymbolView
              name={repeatMode === 'one' ? ICON_REPEAT_ONE : ICON_REPEAT}
              size={20}
              tintColor={repeatMode !== 'off' ? theme.primary : theme.onSurfaceVariant}
            />
            {repeatMode !== 'off' && (
              <View style={[styles.activeDot, { backgroundColor: theme.primary }]} />
            )}
          </Pressable>
        </View>

        {/* Bottom Utility Pills */}
        <View style={styles.footerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.nowPlaying.speed}
            onPress={handleCycleSpeed}
            style={({ pressed }) => [
              styles.pill,
              {
                backgroundColor: theme.surfaceContainerLowest,
                borderColor: theme.outlineVariant,
              },
              pressed && styles.pressedFade,
            ]}>
            <ThemedText type="monoSm" style={{ color: theme.onSurface }}>
              {speedLabel}
            </ThemedText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.nowPlaying.upNext}
            onPress={handleOpenQueue}
            style={({ pressed }) => [
              styles.pill,
              {
                backgroundColor: theme.surfaceContainerLowest,
                borderColor: theme.outlineVariant,
              },
              pressed && styles.pressedFade,
            ]}>
            <SymbolView name={ICON_QUEUE} size={16} tintColor={theme.onSurface} />
            <ThemedText type="labelMd" style={{ color: theme.onSurface }}>
              {strings.nowPlaying.upNext}
            </ThemedText>
          </Pressable>
        </View>
      </View>

      {/* Up Next Sheet */}
      {queueOpen && (
        <Modal
          visible
          transparent
          animationType="slide"
          onRequestClose={handleCloseQueue}>
          <View style={styles.modalBackdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={handleCloseQueue} />
            <View
              style={[
                styles.sheet,
                {
                  backgroundColor: theme.surfaceContainerLow,
                  borderTopColor: theme.outlineVariant,
                  paddingBottom: Math.max(insets.bottom, Spacing.gutterLg),
                },
              ]}>
              <View style={[styles.sheetHeader, { borderBottomColor: theme.outlineVariant }]}>
                <ThemedText type="titleLg">{strings.nowPlaying.upNext}</ThemedText>
                <Button
                  label={strings.nowPlaying.done}
                  size="sm"
                  variant="tonal"
                  onPress={handleCloseQueue}
                />
              </View>

              <FlatList
                data={tracks}
                keyExtractor={trackKeyExtractor}
                renderItem={renderQueueItem}
                contentContainerStyle={styles.sheetList}
                initialNumToRender={12}
                maxToRenderPerBatch={12}
                windowSize={5}
                ListEmptyComponent={
                  <EmptyState
                    centered
                    icon={ICON_MUSIC}
                    message={strings.nowPlaying.emptyQueue}
                  />
                }
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Track Options Sheet */}
      {optionsOpen && (
        <Modal
          visible
          transparent
          animationType="slide"
          onRequestClose={handleCloseOptions}>
          <View style={styles.modalBackdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={handleCloseOptions} />
            <View
              style={[
                styles.sheet,
                {
                  backgroundColor: theme.surfaceContainerLow,
                  borderTopColor: theme.outlineVariant,
                  paddingBottom: Math.max(insets.bottom, Spacing.gutterLg),
                },
              ]}>
              <View style={[styles.sheetHeader, { borderBottomColor: theme.outlineVariant }]}>
                <ThemedText type="titleLg">{strings.nowPlaying.options}</ThemedText>
                <Button
                  label={strings.nowPlaying.done}
                  size="sm"
                  variant="tonal"
                  onPress={handleCloseOptions}
                />
              </View>

              <ScrollView
                contentContainerStyle={styles.optionsContent}
                showsVerticalScrollIndicator={false}>
                <View style={styles.optionGroup}>
                  <ThemedText type="labelMd" themeColor="onSurfaceVariant">
                    {strings.nowPlaying.speed}
                  </ThemedText>
                  <View style={styles.chipWrap}>
                    {SPEED_OPTIONS.map((rate) => (
                      <Chip
                        key={rate}
                        label={`${rate}×`}
                        selected={Math.abs(playbackRate - rate) < 0.01}
                        onPress={() => setPlaybackRate(rate)}
                      />
                    ))}
                  </View>
                </View>

                {playlists.length > 0 && (
                  <View style={styles.optionGroup}>
                    <ThemedText type="labelMd" themeColor="onSurfaceVariant">
                      {strings.nowPlaying.addToPlaylist}
                    </ThemedText>
                    <View style={styles.playlistList}>
                      {playlists.map((pl) => {
                        const added = pl.trackIds.includes(currentTrack.id);
                        return (
                          <Pressable
                            key={pl.id}
                            disabled={added}
                            onPress={() => handleAddToPlaylist(pl.id)}
                            style={({ pressed }) => [
                              styles.playlistRow,
                              {
                                backgroundColor: added
                                  ? theme.secondaryContainer
                                  : theme.surfaceContainerLowest,
                                borderColor: theme.outlineVariant,
                              },
                              pressed && !added && styles.pressedFade,
                            ]}>
                            <ThemedText type="titleSm" numberOfLines={1} style={styles.flexOne}>
                              {pl.name}
                            </ThemedText>
                            {added && (
                              <SymbolView name={ICON_CHECK} size={18} tintColor={theme.primary} />
                            )}
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                )}

                <View style={styles.infoFooter}>
                  <ThemedText type="monoSm" themeColor="onSurfaceVariant">
                    {currentTrack.format} • {currentTrack.folder} • {currentTrack.duration}
                  </ThemedText>
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: Spacing.pageMargin,
    justifyContent: 'space-between',
  },
  emptyCenter: {
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterMd,
  },
  headerCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  artworkStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.gutterLg,
  },
  artworkOuter: {
    borderRadius: Radii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 6,
  },
  artworkInner: {
    flex: 1,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  bottomSection: {
    gap: Spacing.gutterLg,
  },
  trackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  trackMeta: {
    flex: 1,
    gap: 2,
  },
  iconHit: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrubberSection: {
    gap: 4,
  },
  scrubberTouch: {
    height: 30,
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  scrubberTrack: {
    height: 6,
    borderRadius: 3,
    position: 'relative',
    justifyContent: 'center',
  },
  scrubberFill: {
    height: '100%',
    borderRadius: 3,
  },
  scrubberThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  transportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.gutterXs,
    paddingVertical: Spacing.gutterXs,
  },
  transportIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    bottom: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  playHero: {
    width: 68,
    height: 68,
    borderRadius: 34,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#4D4037',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.22,
        shadowRadius: 10,
      },
      android: { elevation: 5 },
      default: {},
    }),
  },
  playHeroPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.gutterXs,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressedFade: {
    opacity: 0.72,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 14, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    maxHeight: '72%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.gutterMd,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetList: {
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.gutterSm,
  },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: Radii.md,
    gap: Spacing.gutterMd,
  },
  queueArt: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueMeta: {
    flex: 1,
    gap: 2,
  },
  optionsContent: {
    padding: Spacing.pageMargin,
    gap: Spacing.gutterLg,
  },
  optionGroup: {
    gap: Spacing.gutterSm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.gutterSm,
  },
  playlistList: {
    gap: Spacing.gutterSm,
  },
  playlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.gutterMd,
  },
  flexOne: {
    flex: 1,
  },
  infoFooter: {
    paddingTop: Spacing.gutterXs,
    alignItems: 'center',
  },
});
