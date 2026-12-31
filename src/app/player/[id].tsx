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
import { memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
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

// Tuned for local progressive files: fast start/seek resume with bounded native buffer memory.
const LOCAL_BUFFER_OPTIONS = {
  preferredForwardBufferDuration: 15,
  minBufferForPlayback: 0.25,
  maxBufferBytes: 16 * 1024 * 1024,
  prioritizeTimeOverSizeThreshold: false,
} as const;

const LOCAL_SEEK_TOLERANCE = {
  toleranceBefore: 0.5,
  toleranceAfter: 0.5,
} as const;

const ASPECT_CYCLE: readonly VideoContentFit[] = ['contain', 'cover', 'fill'];
const SPEED_OPTIONS: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2];

const SKIP_SECONDS = 10;

const ICON_BACK = { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' } as const;
const ICON_REPLAY_10 = { ios: 'gobackward.10', android: 'replay_10', web: 'replay_10' } as const;
const ICON_FORWARD_10 = { ios: 'goforward.10', android: 'forward_10', web: 'forward_10' } as const;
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

interface PlayerScrubberHandle {
  notifySeek: (targetSec: number) => void;
}

/**
 * Isolated scrubber & timestamp bar: subscribes to `timeUpdate` locally so
 * VideoView, Header, Controls, and the Options modal do zero re-renders per tick.
 */
const PlayerScrubberBar = memo(function PlayerScrubberBar({
  ref,
  player,
  initialTimeSec,
  initialDurationSec,
  onScrubActiveChange,
}: {
  ref?: Ref<PlayerScrubberHandle>;
  player: VideoPlayer;
  initialTimeSec: number;
  initialDurationSec: number;
  onScrubActiveChange: (active: boolean) => void;
}) {
  const trackWidthRef = useRef(0);
  const seekGuardUntilRef = useRef(0);
  const isDraggingRef = useRef(false);

  const [currentTimeSec, setCurrentTimeSec] = useState(() => {
    const live = player.currentTime;
    return live > 0 ? live : initialTimeSec;
  });
  const [durationSec, setDurationSec] = useState(() => {
    const live = player.duration;
    return live > 0 ? live : initialDurationSec;
  });
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      notifySeek(targetSec: number) {
        seekGuardUntilRef.current = Date.now() + 800;
        setCurrentTimeSec(targetSec);
        if (player.duration > 0) {
          setDurationSec(player.duration);
        }
      },
    }),
    [player]
  );

  useEffect(() => {
    const timeSub = player.addListener('timeUpdate', ({ currentTime }) => {
      if (isDraggingRef.current) return;
      if (Date.now() < seekGuardUntilRef.current) return;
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
    const endSub = player.addListener('playToEnd', () => {
      if (player.duration > 0) {
        setCurrentTimeSec(player.duration);
        setDurationSec(player.duration);
      }
    });
    return () => {
      timeSub.remove();
      sourceSub.remove();
      endSub.remove();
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
      isDraggingRef.current = true;
      onScrubActiveChange(true);
      setScrubRatio(computeRatio(evt));
    },
    [computeRatio, onScrubActiveChange]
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
      isDraggingRef.current = false;
      setScrubRatio(null);
      onScrubActiveChange(false);

      const effectiveDuration = durationSec > 0 ? durationSec : player.duration;
      if (effectiveDuration > 0) {
        const targetSec = ratio * effectiveDuration;
        // Ignore stale pre-seek timeUpdate ticks for 800ms so the bar doesn't bounce back.
        seekGuardUntilRef.current = Date.now() + 800;
        setCurrentTimeSec(targetSec);
        if (durationSec <= 0) setDurationSec(effectiveDuration);
        seekPlayer(player, targetSec);
      }
    },
    [computeRatio, durationSec, onScrubActiveChange, player]
  );

  const handleTerminate = useCallback(() => {
    isDraggingRef.current = false;
    setScrubRatio(null);
    onScrubActiveChange(false);
  }, [onScrubActiveChange]);

  const displayTimeSec =
    scrubRatio !== null && durationSec > 0 ? scrubRatio * durationSec : currentTimeSec;
  const progress =
    scrubRatio !== null
      ? scrubRatio
      : durationSec > 0
        ? Math.min(1, Math.max(0, currentTimeSec / durationSec))
        : 0;
  const pct = Math.round(Math.min(100, Math.max(0, progress * 100)) * 10) / 10;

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
        {/* pointerEvents="none" ensures locationX is always relative to scrubberTouch on Android. */}
        <View style={styles.scrubberTrack} pointerEvents="none">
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
  onSavePosition: (id: string, positionMs: number, syncUi?: boolean) => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const strings = useStrings();
  const videoViewRef = useRef<VideoView | null>(null);
  const scrubberRef = useRef<PlayerScrubberHandle | null>(null);
  const lastSeekRef = useRef<{ targetSec: number; untilMs: number }>({ targetSec: 0, untilMs: 0 });
  const lastSavedSecRef = useRef(-1);
  const endedRef = useRef(false);
  const savedOnExitRef = useRef(false);
  const badgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [contentFit, setContentFit] = useState<VideoContentFit>('contain');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [hintBadge, setHintBadge] = useState<string | null>(null);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [hudActivitySeq, setHudActivitySeq] = useState(0);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);

  const initialTimeSec =
    autoResume && record.lastPositionMs > 3000 ? record.lastPositionMs / 1000 : 0;
  const initialDurationSec = record.durationMs > 0 ? record.durationMs / 1000 : 0;

  const videoSource = useMemo(
    () => ({ uri: record.uri, contentType: 'progressive' as const }),
    [record.uri]
  );

  const player = useVideoPlayer(videoSource, (instance) => {
    instance.bufferOptions = LOCAL_BUFFER_OPTIONS;
    instance.seekTolerance = LOCAL_SEEK_TOLERANCE;
    instance.timeUpdateEventInterval = 0.5;
    instance.loop = false;
    if (initialTimeSec > 0) {
      instance.currentTime = initialTimeSec;
    }
    instance.play();
  });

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

  // Auto-hide floating controls after 3.5s while playing (center cluster in portrait, full HUD in landscape).
  useEffect(() => {
    if (!isPlaying || optionsOpen || isScrubbing || !controlsVisible) {
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
      return;
    }
    hudTimerRef.current = setTimeout(() => {
      setControlsVisible(false);
    }, 3500);
    return () => {
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    };
  }, [isPlaying, optionsOpen, isScrubbing, controlsVisible, hudActivitySeq]);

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

  // Persist playback position every 5s, reset on playToEnd, and save once on exit/unmount.
  useEffect(() => {
    const persistFinalPosition = () => {
      if (savedOnExitRef.current) return;
      savedOnExitRef.current = true;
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
          onSavePosition(record.id, rounded * 1000, false).catch(() => {});
        }
      }
    });

    const endSub = player.addListener('playToEnd', () => {
      endedRef.current = true;
      lastSavedSecRef.current = -1;
      onSavePosition(record.id, 0, false).catch(() => {});
    });

    return () => {
      timeSub.remove();
      endSub.remove();
      persistFinalPosition();
    };
  }, [player, record.id, onSavePosition]);

  const handleBack = useCallback(() => {
    if (!savedOnExitRef.current) {
      savedOnExitRef.current = true;
      const durationMs = Math.floor((player.duration || 0) * 1000);
      const finalMs = Math.floor((player.currentTime || 0) * 1000);
      if (endedRef.current || (durationMs > 0 && finalMs >= durationMs - 2000)) {
        onSavePosition(record.id, 0).catch(() => {});
      } else if (finalMs > 1000) {
        onSavePosition(record.id, finalMs).catch(() => {});
      }
    }
    if (Platform.OS !== 'web' && isLandscape) {
      lockScreenOrientation(ORIENTATION_LOCK_PORTRAIT_UP);
    }
    router.back();
  }, [player, record.id, onSavePosition, isLandscape]);

  const handleTogglePlay = useCallback(() => {
    setControlsVisible(true);
    setHudActivitySeq((n) => n + 1);
    const effectiveTime =
      Date.now() < lastSeekRef.current.untilMs ? lastSeekRef.current.targetSec : player.currentTime;
    const effectiveDuration = player.duration > 0 ? player.duration : initialDurationSec;
    if (isPlaying) {
      player.pause();
    } else if (
      endedRef.current ||
      (effectiveDuration > 0 && effectiveTime >= effectiveDuration - 0.5)
    ) {
      endedRef.current = false;
      lastSeekRef.current = { targetSec: 0, untilMs: Date.now() + 800 };
      scrubberRef.current?.notifySeek(0);
      player.replay();
    } else {
      player.play();
    }
  }, [player, isPlaying, initialDurationSec]);

  const handleSkipBy = useCallback(
    (deltaSec: number) => {
      const now = Date.now();
      const baseSec = now < lastSeekRef.current.untilMs ? lastSeekRef.current.targetSec : player.currentTime;
      const duration = player.duration > 0 ? player.duration : initialDurationSec;
      const rawTarget = baseSec + deltaSec;
      const target =
        duration > 0 ? Math.min(duration, Math.max(0, rawTarget)) : Math.max(0, rawTarget);
      if (endedRef.current && deltaSec < 0) {
        endedRef.current = false;
      }
      lastSeekRef.current = { targetSec: target, untilMs: now + 800 };
      seekPlayer(player, target);
      scrubberRef.current?.notifySeek(target);
      setControlsVisible(true);
      setHudActivitySeq((n) => n + 1);
      showHint(deltaSec > 0 ? `+${deltaSec}s` : `${deltaSec}s`);
    },
    [player, initialDurationSec, showHint]
  );

  const handleSkipBack = useCallback(() => {
    handleSkipBy(-SKIP_SECONDS);
  }, [handleSkipBy]);

  const handleSkipForward = useCallback(() => {
    handleSkipBy(SKIP_SECONDS);
  }, [handleSkipBy]);

  const handleStagePress = useCallback(() => {
    setControlsVisible((prev) => !prev);
  }, []);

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
    setControlsVisible(true);
    setHudActivitySeq((n) => n + 1);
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

  const handleFirstFrame = useCallback(() => {
    setHasFirstFrame(true);
  }, []);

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

  const showHud = !isLandscape || controlsVisible || !isPlaying;
  const showCenterControls = status !== 'error' && hasFirstFrame && (controlsVisible || !isPlaying);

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
        <View
          collapsable={false}
          style={[styles.viewport, isLandscape ? styles.viewportLandscape : { aspectRatio }]}>
          <VideoView
            ref={videoViewRef}
            player={player}
            style={styles.video}
            contentFit={contentFit}
            surfaceType="surfaceView"
            nativeControls={false}
            allowsPictureInPicture
            startsPictureInPictureAutomatically={false}
            onFirstFrameRender={handleFirstFrame}
          />

          {!hasFirstFrame && status === 'loading' && (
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

        {showCenterControls && (
          <View style={styles.centerControlsOverlay} pointerEvents="box-none">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.player.skipBack}
              hitSlop={8}
              onPress={handleSkipBack}
              style={({ pressed }) => [styles.skipCircle, pressed && styles.controlPressed]}>
              <SymbolView name={ICON_REPLAY_10} size={24} tintColor={PLAYER_COLORS.onSurface} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? strings.common.pause : strings.common.play}
              onPress={handleTogglePlay}
              style={({ pressed }) => [
                styles.centerPlayHero,
                pressed && styles.centerPlayHeroPressed,
              ]}>
              <SymbolView
                name={isPlaying ? ICON_PAUSE : ICON_PLAY}
                size={30}
                tintColor={PLAYER_COLORS.onPrimary}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.player.skipForward}
              hitSlop={8}
              onPress={handleSkipForward}
              style={({ pressed }) => [styles.skipCircle, pressed && styles.controlPressed]}>
              <SymbolView name={ICON_FORWARD_10} size={24} tintColor={PLAYER_COLORS.onSurface} />
            </Pressable>
          </View>
        )}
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
            ref={scrubberRef}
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
  centerControlsOverlay: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
  },
  skipCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: GLASS_BG,
    borderWidth: 1,
    borderColor: PLAYER_COLORS.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPlayHero: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    backgroundColor: PLAYER_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  centerPlayHeroPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.95 }],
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

