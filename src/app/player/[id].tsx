import { requireOptionalNativeModule, useEvent } from 'expo';
import { NavigationBar } from 'expo-navigation-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import {
  useVideoPlayer,
  VideoView,
  type AudioTrack,
  type SubtitleTrack,
  type VideoContentFit,
  type VideoPlayer,
} from 'expo-video';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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

import { ThemedText } from '@/components/themed-text';
import { Button, Chip, Toggle } from '@/components/ui';
import { formatString } from '@/config';
import { Colors, Radii, Spacing } from '@/constants/theme';
import { usePreferences, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { formatDuration, type MediaRecord } from '@/types/media';

const PLAYER_COLORS = Colors.dark;
const GLASS_BG = 'rgba(41, 34, 30, 0.65)';
const OVERLAY_BADGE_BG = 'rgba(23, 19, 17, 0.8)';

const ASPECT_CYCLE: readonly VideoContentFit[] = ['contain', 'cover', 'fill'];
const SPEED_OPTIONS: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2];

const ICON_BACK = { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' } as const;
const ICON_ROTATE = { ios: 'rotate.right', android: 'screen_rotation', web: 'screen_rotation' } as const;
const ICON_MUTE = { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' } as const;
const ICON_UNMUTE = { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' } as const;
const ICON_PLAY = { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' } as const;
const ICON_PAUSE = { ios: 'pause.fill', android: 'pause', web: 'pause' } as const;
const ICON_ASPECT = { ios: 'aspectratio', android: 'aspect_ratio', web: 'aspect_ratio' } as const;
const ICON_MORE = { ios: 'ellipsis', android: 'more_vert', web: 'more_vert' } as const;
const ICON_PIP = {
  ios: 'pip.enter',
  android: 'picture_in_picture_alt',
  web: 'picture_in_picture_alt',
} as const;
const ICON_ERROR = {
  ios: 'exclamationmark.triangle',
  android: 'error_outline',
  web: 'error_outline',
} as const;

// Match expo-screen-orientation OrientationLock enum values without crashing on un-rebuilt APKs.
const ORIENTATION_LOCK_PORTRAIT_UP = 3;
const ORIENTATION_LOCK_LANDSCAPE = 5;

const screenOrientationModule =
  Platform.OS === 'web'
    ? null
    : requireOptionalNativeModule<{
        lockAsync: (orientationLock: number) => Promise<void>;
      }>('ExpoScreenOrientation');

function lockScreenOrientation(lock: number) {
  if (!screenOrientationModule?.lockAsync) return false;
  screenOrientationModule.lockAsync(lock).catch(() => {});
  return true;
}

function seekPlayer(player: VideoPlayer, seconds: number) {
  player.currentTime = seconds;
}

function setPlayerMuted(player: VideoPlayer, muted: boolean) {
  player.muted = muted;
}

function setPlayerRate(player: VideoPlayer, rate: number) {
  player.playbackRate = rate;
}

function setPlayerLoop(player: VideoPlayer, loop: boolean) {
  player.loop = loop;
}

function setPlayerSubtitleTrack(player: VideoPlayer, track: SubtitleTrack | null) {
  player.subtitleTrack = track;
}

function setPlayerAudioTrack(player: VideoPlayer, track: AudioTrack | null) {
  player.audioTrack = track;
}

function setPlayerScrubbing(player: VideoPlayer, enabled: boolean) {
  player.scrubbingModeOptions = { scrubbingModeEnabled: enabled };
}

const ControlCircle = memo(function ControlCircle({
  icon,
  label,
  onPress,
}: {
  icon: Parameters<typeof SymbolView>[0]['name'];
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.controlCircle, pressed && styles.controlPressed]}>
      <SymbolView name={icon} size={18} tintColor={PLAYER_COLORS.onSurface} />
    </Pressable>
  );
});

/**
 * Isolated scrubber & timestamp bar: subscribes to `timeUpdate` locally so
 * VideoView, Header, Controls, and the Options modal do zero re-renders per tick.
 */
const PlayerScrubberBar = memo(function PlayerScrubberBar({
  player,
  initialTimeSec,
  initialDurationSec,
  onScrubActiveChange,
}: {
  player: VideoPlayer;
  initialTimeSec: number;
  initialDurationSec: number;
  onScrubActiveChange: (active: boolean) => void;
}) {
  const trackWidthRef = useRef(0);
  const [currentTimeSec, setCurrentTimeSec] = useState(initialTimeSec);
  const [durationSec, setDurationSec] = useState(initialDurationSec);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);

  useEffect(() => {
    const timeSub = player.addListener('timeUpdate', ({ currentTime }) => {
      setCurrentTimeSec(currentTime);
      if (player.duration > 0) {
        setDurationSec(player.duration);
      }
    });
    const sourceSub = player.addListener('sourceLoad', ({ duration }) => {
      if (duration > 0) {
        setDurationSec(duration);
      }
    });
    return () => {
      timeSub.remove();
      sourceSub.remove();
    };
  }, [player]);

  // Ensure scrubbing mode is disabled if the scrubber unmounts mid-drag.
  useEffect(() => {
    return () => {
      setPlayerScrubbing(player, false);
    };
  }, [player]);

  const computeRatio = useCallback((evt: GestureResponderEvent) => {
    const innerWidth = trackWidthRef.current - 12;
    if (innerWidth <= 0) return 0;
    return Math.min(1, Math.max(0, (evt.nativeEvent.locationX - 6) / innerWidth));
  }, []);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    trackWidthRef.current = e.nativeEvent.layout.width;
  }, []);

  const handleGrant = useCallback(
    (evt: GestureResponderEvent) => {
      onScrubActiveChange(true);
      setPlayerScrubbing(player, true);
      setScrubRatio(computeRatio(evt));
    },
    [computeRatio, onScrubActiveChange, player]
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
      onScrubActiveChange(false);
      if (durationSec > 0) {
        const targetSec = ratio * durationSec;
        setCurrentTimeSec(targetSec);
        seekPlayer(player, targetSec);
      }
      setPlayerScrubbing(player, false);
    },
    [computeRatio, durationSec, onScrubActiveChange, player]
  );

  const handleTerminate = useCallback(() => {
    setScrubRatio(null);
    onScrubActiveChange(false);
    setPlayerScrubbing(player, false);
  }, [onScrubActiveChange, player]);

  const displayTimeSec =
    scrubRatio !== null && durationSec > 0 ? scrubRatio * durationSec : currentTimeSec;
  const progress =
    scrubRatio !== null
      ? scrubRatio
      : durationSec > 0
        ? Math.min(1, Math.max(0, currentTimeSec / durationSec))
        : 0;
  const pct = Math.min(100, Math.max(0, progress * 100));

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
        <View style={styles.scrubberTrack}>
          <View style={[styles.scrubberFill, { width: `${pct}%` }]} />
          <View style={[styles.scrubberThumb, { left: `${pct}%` }]} />
        </View>
      </View>

      <View style={styles.timeRow}>
        <ThemedText type="monoSm" style={styles.timeText}>
          {formatDuration(displayTimeSec * 1000)}
        </ThemedText>
        <ThemedText type="monoSm" style={styles.timeText}>
          {formatDuration(durationSec * 1000)}
        </ThemedText>
      </View>
    </View>
  );
});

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
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const strings = useStrings();
  const videoViewRef = useRef<VideoView | null>(null);
  const lastSavedSecRef = useRef(-1);
  const endedRef = useRef(false);
  const badgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [contentFit, setContentFit] = useState<VideoContentFit>('contain');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [hintBadge, setHintBadge] = useState<string | null>(null);
  const [landscapeHudVisible, setLandscapeHudVisible] = useState(true);

  const initialTimeSec =
    autoResume && record.lastPositionMs > 3000 ? record.lastPositionMs / 1000 : 0;
  const initialDurationSec = record.durationMs > 0 ? record.durationMs / 1000 : 0;

  const player = useVideoPlayer(
    { uri: record.uri, contentType: 'progressive' },
    (instance) => {
      instance.timeUpdateEventInterval = 1;
      instance.loop = false;
      // Local file buffer tuning: lower RAM (6s / 16MB vs 20s default) and faster startup/seek resume.
      instance.bufferOptions = {
        preferredForwardBufferDuration: 6,
        minBufferForPlayback: 0.5,
        maxBufferBytes: 16 * 1024 * 1024,
        prioritizeTimeOverSizeThreshold: false,
      };
      instance.seekTolerance = {
        toleranceBefore: 0.5,
        toleranceAfter: 0.5,
      };
      if (initialTimeSec > 0) {
        instance.currentTime = initialTimeSec;
      }
      instance.play();
    }
  );

  const { status, error } = useEvent(player, 'statusChange', {
    status: player.status,
  });
  const { isPlaying } = useEvent(player, 'playingChange', {
    isPlaying: player.playing,
  });
  const { muted } = useEvent(player, 'mutedChange', {
    muted: player.muted,
  });
  const { playbackRate } = useEvent(player, 'playbackRateChange', {
    playbackRate: player.playbackRate,
  });
  const { availableSubtitleTracks } = useEvent(player, 'availableSubtitleTracksChange', {
    availableSubtitleTracks: player.availableSubtitleTracks,
  });
  const { subtitleTrack } = useEvent(player, 'subtitleTrackChange', {
    subtitleTrack: player.subtitleTrack,
  });
  const { availableAudioTracks } = useEvent(player, 'availableAudioTracksChange', {
    availableAudioTracks: player.availableAudioTracks,
  });
  const { audioTrack } = useEvent(player, 'audioTrackChange', {
    audioTrack: player.audioTrack,
  });

  const showHint = useCallback((text: string) => {
    if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
    setHintBadge(text);
    badgeTimerRef.current = setTimeout(() => {
      setHintBadge(null);
    }, 1400);
  }, []);

  // Auto-hide floating HUD after 3.5s when playing in landscape.
  useEffect(() => {
    if (!isLandscape || !isPlaying || optionsOpen || isScrubbing || !landscapeHudVisible) {
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
      return;
    }
    hudTimerRef.current = setTimeout(() => {
      setLandscapeHudVisible(false);
    }, 3500);
    return () => {
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    };
  }, [isLandscape, isPlaying, optionsOpen, isScrubbing, landscapeHudVisible]);

  // Restore portrait orientation whenever leaving the player screen.
  useEffect(() => {
    return () => {
      if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
      if (Platform.OS !== 'web') {
        lockScreenOrientation(ORIENTATION_LOCK_PORTRAIT_UP);
      }
    };
  }, []);

  // Persist playback position every 5s, reset on playToEnd, and save cleanly on unmount.
  useEffect(() => {
    const persistFinalPosition = () => {
      const durationMs = Math.floor((player.duration || 0) * 1000);
      const finalMs = Math.floor((player.currentTime || 0) * 1000);
      if (endedRef.current || (durationMs > 0 && finalMs >= durationMs - 2000)) {
        onSavePosition(record.id, 0).catch(() => {});
      } else if (finalMs > 1000) {
        onSavePosition(record.id, finalMs).catch(() => {});
      }
    };

    const timeSub = player.addListener('timeUpdate', ({ currentTime }) => {
      if (endedRef.current && player.duration > 0 && currentTime < player.duration - 1) {
        endedRef.current = false;
      }
      const rounded = Math.floor(currentTime);
      if (rounded > 0 && rounded !== lastSavedSecRef.current && rounded % 5 === 0) {
        lastSavedSecRef.current = rounded;
        const durationSec = player.duration || 0;
        if (!(durationSec > 0 && currentTime >= durationSec - 2)) {
          onSavePosition(record.id, rounded * 1000).catch(() => {});
        }
      }
    });

    const endSub = player.addListener('playToEnd', () => {
      endedRef.current = true;
      lastSavedSecRef.current = -1;
      onSavePosition(record.id, 0).catch(() => {});
    });

    return () => {
      timeSub.remove();
      endSub.remove();
      persistFinalPosition();
    };
  }, [player, record.id, onSavePosition]);

  const handleBack = useCallback(() => {
    const durationMs = Math.floor((player.duration || 0) * 1000);
    const finalMs = Math.floor((player.currentTime || 0) * 1000);
    if (endedRef.current || (durationMs > 0 && finalMs >= durationMs - 2000)) {
      onSavePosition(record.id, 0).catch(() => {});
    } else if (finalMs > 1000) {
      onSavePosition(record.id, finalMs).catch(() => {});
    }
    if (Platform.OS !== 'web' && isLandscape) {
      lockScreenOrientation(ORIENTATION_LOCK_PORTRAIT_UP);
    }
    router.back();
  }, [player, record.id, onSavePosition, isLandscape]);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      player.pause();
    } else if (endedRef.current || (player.duration > 0 && player.currentTime >= player.duration - 0.5)) {
      endedRef.current = false;
      player.replay();
    } else {
      player.play();
    }
  }, [player, isPlaying]);

  const handleStagePress = useCallback(() => {
    if (isLandscape) {
      setLandscapeHudVisible((prev) => !prev);
    } else {
      handleTogglePlay();
    }
  }, [isLandscape, handleTogglePlay]);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setPlayerMuted(player, next);
    showHint(next ? strings.player.mute : strings.player.unmute);
  }, [player, muted, showHint, strings.player.mute, strings.player.unmute]);

  const handleCycleAspect = useCallback(() => {
    setContentFit((prev) => {
      const idx = ASPECT_CYCLE.indexOf(prev);
      const next = ASPECT_CYCLE[(idx + 1) % ASPECT_CYCLE.length] ?? 'contain';
      const label =
        next === 'contain'
          ? strings.player.aspectContain
          : next === 'cover'
            ? strings.player.aspectCover
            : strings.player.aspectFill;
      showHint(label);
      return next;
    });
  }, [showHint, strings.player.aspectContain, strings.player.aspectCover, strings.player.aspectFill]);

  const handleToggleOrientation = useCallback(() => {
    if (Platform.OS === 'web') return;
    const nextLock = isLandscape ? ORIENTATION_LOCK_PORTRAIT_UP : ORIENTATION_LOCK_LANDSCAPE;
    setLandscapeHudVisible(true);
    if (!lockScreenOrientation(nextLock)) {
      showHint('Rebuild app to enable rotation');
    }
  }, [isLandscape, showHint]);

  const handleOpenOptions = useCallback(() => setOptionsOpen(true), []);
  const handleCloseOptions = useCallback(() => setOptionsOpen(false), []);

  const handleSelectSpeed = useCallback(
    (rate: number) => {
      setPlayerRate(player, rate);
      showHint(`${rate}×`);
    },
    [player, showHint]
  );

  const handleToggleLoop = useCallback(
    (next: boolean) => {
      setIsLooping(next);
      setPlayerLoop(player, next);
    },
    [player]
  );

  const handleSelectSubtitle = useCallback(
    (track: SubtitleTrack | null) => {
      setPlayerSubtitleTrack(player, track);
    },
    [player]
  );

  const handleSelectAudio = useCallback(
    (track: AudioTrack | null) => {
      setPlayerAudioTrack(player, track);
    },
    [player]
  );

  const handleOpenPiP = useCallback(() => {
    setOptionsOpen(false);
    videoViewRef.current?.startPictureInPicture().catch(() => {});
  }, []);

  const aspectRatio = useMemo(() => {
    if (record.width > 0 && record.height > 0) {
      return Math.max(0.56, Math.min(2.4, record.width / record.height));
    }
    return 16 / 9;
  }, [record.width, record.height]);

  const showHud = !isLandscape || landscapeHudVisible;

  return (
    <View style={[styles.container, isLandscape && styles.containerLandscape]}>
      <StatusBar style="light" hidden={isLandscape} />
      <NavigationBar style="dark" hidden={isLandscape} />

      {/* Header (Top in Portrait, Floating Scrim in Landscape) */}
      {showHud && (
        <View
          style={[
            styles.header,
            isLandscape
              ? [
                  styles.headerLandscape,
                  {
                    paddingTop: Math.max(insets.top, 12),
                    paddingHorizontal: Math.max(insets.left, insets.right, Spacing.pageMargin),
                  },
                ]
              : { paddingTop: Math.max(insets.top, 16) },
          ]}>
          <ControlCircle icon={ICON_BACK} label={strings.common.back} onPress={handleBack} />

          <ThemedText type="titleMd" style={styles.headerTitle} numberOfLines={1}>
            {record.filename}
          </ThemedText>

          <View style={styles.headerSpacer} />
        </View>
      )}

      {/* Main Video Stage */}
      <Pressable
        onPress={handleStagePress}
        style={[styles.stage, isLandscape && styles.stageLandscape]}>
        <View style={[styles.viewport, isLandscape ? styles.viewportLandscape : { aspectRatio }]}>
          <VideoView
            ref={videoViewRef}
            player={player}
            style={styles.video}
            contentFit={contentFit}
            surfaceType="surfaceView"
            useExoShutter={false}
            nativeControls={false}
            allowsPictureInPicture
            startsPictureInPictureAutomatically={false}
          />

          {status === 'loading' && (
            <View style={styles.centerOverlay} pointerEvents="none">
              <ActivityIndicator size="large" color={PLAYER_COLORS.sand} />
            </View>
          )}

          {hintBadge ? (
            <View
              style={[styles.badgeAnchor, isLandscape && styles.badgeAnchorLandscape]}
              pointerEvents="none">
              <View style={styles.overlayBadge}>
                <ThemedText type="bodySm" style={styles.badgeText}>
                  {hintBadge}
                </ThemedText>
              </View>
            </View>
          ) : null}
        </View>
      </Pressable>

      {/* Scrubber & Transport Controls (Inline in Portrait, Floating Scrim in Landscape) */}
      {showHud && (
        <View
          style={[
            styles.footer,
            isLandscape
              ? [
                  styles.footerLandscape,
                  {
                    paddingBottom: Math.max(insets.bottom, 12),
                    paddingHorizontal: Math.max(insets.left, insets.right, Spacing.pageMargin),
                  },
                ]
              : { paddingBottom: Math.max(insets.bottom, 12) },
          ]}>
          <PlayerScrubberBar
            player={player}
            initialTimeSec={initialTimeSec}
            initialDurationSec={initialDurationSec}
            onScrubActiveChange={setIsScrubbing}
          />

          <View style={styles.controlsRow}>
            <ControlCircle
              icon={ICON_ROTATE}
              label={
                isLandscape
                  ? strings.player.rotateToPortrait
                  : strings.player.rotateToLandscape
              }
              onPress={handleToggleOrientation}
            />

            <ControlCircle
              icon={muted ? ICON_MUTE : ICON_UNMUTE}
              label={muted ? strings.player.unmute : strings.player.mute}
              onPress={handleToggleMute}
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? strings.common.pause : strings.common.play}
              onPress={handleTogglePlay}
              style={({ pressed }) => [styles.playHero, pressed && styles.playHeroPressed]}>
              <SymbolView
                name={isPlaying ? ICON_PAUSE : ICON_PLAY}
                size={24}
                tintColor={PLAYER_COLORS.onPrimary}
              />
            </Pressable>

            <ControlCircle
              icon={ICON_ASPECT}
              label={strings.player.aspectRatio}
              onPress={handleCycleAspect}
            />

            <ControlCircle
              icon={ICON_MORE}
              label={strings.player.options}
              onPress={handleOpenOptions}
            />
          </View>
        </View>
      )}

      {status === 'error' && (
        <View style={styles.errorOverlay}>
          <SymbolView name={ICON_ERROR} size={36} tintColor={PLAYER_COLORS.sand} />
          <ThemedText type="bodyMd" style={[styles.lightText, styles.centeredText]}>
            {formatString(strings.player.unsupportedError, { format: record.format })}
          </ThemedText>
          {error?.message ? (
            <ThemedText type="monoSm" style={[styles.subtleText, styles.centeredText]}>
              {error.message}
            </ThemedText>
          ) : null}
          <Button label={strings.player.goBack} variant="primary" onPress={handleBack} />
        </View>
      )}

      {/* Video Options Sheet (mounted only when open) */}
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
                { paddingBottom: Math.max(insets.bottom, Spacing.gutterLg) },
              ]}>
              <View style={styles.sheetHeader}>
                <ThemedText type="titleLg" style={styles.lightText}>
                  {strings.player.options}
                </ThemedText>
                <Button
                  label={strings.player.done}
                  size="sm"
                  variant="tonal"
                  onPress={handleCloseOptions}
                />
              </View>

              <ScrollView
                contentContainerStyle={styles.sheetContent}
                showsVerticalScrollIndicator={false}>
                <View style={styles.optionGroup}>
                  <ThemedText type="labelMd" style={styles.subtleText}>
                    {strings.player.speed}
                  </ThemedText>
                  <View style={styles.chipWrap}>
                    {SPEED_OPTIONS.map((rate) => (
                      <Chip
                        key={rate}
                        label={`${rate}×`}
                        selected={Math.abs(playbackRate - rate) < 0.01}
                        onPress={() => handleSelectSpeed(rate)}
                      />
                    ))}
                  </View>
                </View>

                {availableSubtitleTracks.length > 0 && (
                  <View style={styles.optionGroup}>
                    <ThemedText type="labelMd" style={styles.subtleText}>
                      {strings.player.subtitles}
                    </ThemedText>
                    <View style={styles.chipWrap}>
                      <Chip
                        label={strings.player.off}
                        selected={subtitleTrack === null}
                        onPress={() => handleSelectSubtitle(null)}
                      />
                      {availableSubtitleTracks.map((track, idx) => (
                        <Chip
                          key={track.id ?? `sub-${idx}`}
                          label={track.label || track.language || `Sub ${idx + 1}`}
                          selected={subtitleTrack?.id === track.id}
                          onPress={() => handleSelectSubtitle(track)}
                        />
                      ))}
                    </View>
                  </View>
                )}

                {availableAudioTracks.length > 1 && (
                  <View style={styles.optionGroup}>
                    <ThemedText type="labelMd" style={styles.subtleText}>
                      {strings.player.audioTrack}
                    </ThemedText>
                    <View style={styles.chipWrap}>
                      {availableAudioTracks.map((track, idx) => (
                        <Chip
                          key={track.id ?? `aud-${idx}`}
                          label={track.label || track.language || `Audio ${idx + 1}`}
                          selected={audioTrack?.id === track.id}
                          onPress={() => handleSelectAudio(track)}
                        />
                      ))}
                    </View>
                  </View>
                )}

                <Toggle
                  label={strings.player.loop}
                  value={isLooping}
                  onValueChange={handleToggleLoop}
                />

                {Platform.OS !== 'web' && (
                  <Button
                    label={strings.player.pip}
                    variant="secondary"
                    icon={ICON_PIP}
                    fullWidth
                    onPress={handleOpenPiP}
                  />
                )}

                <View style={styles.infoFooter}>
                  <ThemedText type="monoSm" style={styles.subtleText}>
                    {record.format} • {record.folder}
                    {record.width > 0 && record.height > 0
                      ? ` • ${record.width}×${record.height}`
                      : ''}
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

export default function VideoPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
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
      <View style={styles.loadingScreen}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={PLAYER_COLORS.sand} />
      </View>
    );
  }

  if (!record) {
    return (
      <View style={styles.loadingScreen}>
        <StatusBar style="light" />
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
    backgroundColor: PLAYER_COLORS.background,
    justifyContent: 'space-between',
    gap: 12,
  },
  containerLandscape: {
    backgroundColor: '#000000',
    gap: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    gap: Spacing.gutterMd,
  },
  headerLandscape: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingBottom: 12,
    backgroundColor: 'rgba(18, 16, 14, 0.55)',
    zIndex: 10,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    color: PLAYER_COLORS.onSurface,
  },
  headerSpacer: {
    width: 40,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageLandscape: {
    ...StyleSheet.absoluteFill,
  },
  viewport: {
    width: '100%',
    maxHeight: '100%',
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000000',
  },
  viewportLandscape: {
    width: '100%',
    height: '100%',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  centerOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeAnchor: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 8,
    alignItems: 'center',
  },
  badgeAnchorLandscape: {
    bottom: 112,
  },
  overlayBadge: {
    backgroundColor: OVERLAY_BADGE_BG,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeText: {
    color: PLAYER_COLORS.onSurface,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: Spacing.pageMargin,
    gap: 8,
  },
  footerLandscape: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 10,
    backgroundColor: 'rgba(18, 16, 14, 0.55)',
    zIndex: 10,
  },
  scrubberSection: {
    gap: 4,
  },
  scrubberTouch: {
    height: 30,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  scrubberTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: PLAYER_COLORS.surfaceContainerHighest,
    position: 'relative',
    justifyContent: 'center',
  },
  scrubberFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: PLAYER_COLORS.sand,
  },
  scrubberThumb: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: -6,
    backgroundColor: PLAYER_COLORS.sand,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeText: {
    color: PLAYER_COLORS.onSurfaceVariant,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  controlCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: GLASS_BG,
    borderWidth: 1,
    borderColor: PLAYER_COLORS.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlPressed: {
    opacity: 0.78,
  },
  playHero: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: PLAYER_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
      },
      android: { elevation: 4 },
      default: {},
    }),
  },
  playHeroPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.96 }],
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: PLAYER_COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.pageMargin,
    gap: Spacing.gutterLg,
  },
  errorOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(23, 19, 17, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.pageMargin * 1.5,
    gap: Spacing.gutterMd,
  },
  lightText: {
    color: PLAYER_COLORS.onSurface,
  },
  subtleText: {
    color: PLAYER_COLORS.onSurfaceVariant,
  },
  centeredText: {
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 14, 0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: PLAYER_COLORS.surfaceContainerLow,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: PLAYER_COLORS.outlineVariant,
    maxHeight: '72%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.gutterMd,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: PLAYER_COLORS.outlineVariant,
  },
  sheetContent: {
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
  infoFooter: {
    paddingTop: Spacing.gutterXs,
    alignItems: 'center',
  },
});

