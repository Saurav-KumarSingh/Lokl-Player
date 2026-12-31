import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioPlayer } from 'expo-audio';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';

import { DEFAULT_LOCALE, getStrings, type AppStrings, type LocaleCode } from '@/config';
import { MediaLibraryProvider, useMediaLibrary } from '@/context/media-library-context';
import { PlaylistProvider } from '@/context/playlist-context';
import { useColorScheme as useSystemColorScheme } from '@/hooks/use-color-scheme';
import {
  loadPreferences,
  savePreferences,
  type PersistedPreferences,
} from '@/services/local-store';
import { formatDuration, PLAYBACK_SPEEDS, type TrackItem } from '@/types/media';

export type ThemeMode = 'light' | 'dark';
export type RepeatMode = 'off' | 'all' | 'one';

const AUDIO_SPEEDS = PLAYBACK_SPEEDS;

function setAudioLoop(player: AudioPlayer, loop: boolean) {
  player.loop = loop;
}

function applyAudioRate(player: AudioPlayer, rate: number) {
  player.shouldCorrectPitch = true;
  player.setPlaybackRate(rate, 'high');
}

function enablePitchCorrection(player: AudioPlayer) {
  player.shouldCorrectPitch = true;
}

type ThemeContextValue = {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
};

type LocaleContextValue = {
  locale: LocaleCode;
  setLocale: (locale: LocaleCode) => void;
  strings: AppStrings;
};

type PlaybackContextValue = {
  currentTrack: TrackItem | null;
  isPlaying: boolean;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  playbackRate: number;
  favoriteIds: Set<string>;
  playTrack: (trackId: string, overrideTrack?: TrackItem) => void;
  togglePlay: () => void;
  nextTrack: () => void;
  previousTrack: () => void;
  shuffleTrack: () => void;
  seekTo: (seconds: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setPlaybackRate: (rate: number) => void;
  toggleFavorite: (trackId: string) => void;
};

type PlaybackProgressContextValue = {
  elapsed: string;
  duration: string;
  progress: number;
  positionSeconds: number;
  durationSeconds: number;
};

type SearchContextValue = {
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
};

type PreferencesContextValue = {
  autoResumeVideos: boolean;
  setAutoResumeVideos: (value: boolean) => void;
  backgroundAudio: boolean;
  setBackgroundAudio: (value: boolean) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const LocaleContext = createContext<LocaleContextValue | null>(null);
const PlaybackContext = createContext<PlaybackContextValue | null>(null);
const PlaybackProgressContext = createContext<PlaybackProgressContextValue | null>(null);
const SearchContext = createContext<SearchContextValue | null>(null);
const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function PlaybackProvider({
  children,
  shuffleEnabled,
  repeatMode,
  favoriteIds,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
}: {
  children: ReactNode;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  favoriteIds: Set<string>;
  onToggleShuffle: () => void;
  onCycleRepeat: () => RepeatMode;
  onToggleFavorite: (trackId: string) => void;
}) {
  const { tracks } = useMediaLibrary();
  const { backgroundAudio } = usePreferences();

  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  const [activeTrack, setActiveTrack] = useState<TrackItem | null>(null);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const lastFinishedIdRef = useRef<string | null>(null);
  const positionRef = useRef(0);
  const playbackRateRef = useRef(1);
  const repeatModeRef = useRef<RepeatMode>(repeatMode);

  useEffect(() => {
    repeatModeRef.current = repeatMode;
    setAudioLoop(player, repeatMode === 'one');
  }, [player, repeatMode]);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: backgroundAudio,
      interruptionMode: backgroundAudio ? 'doNotMixPersistent' : 'doNotMix',
    }).catch(() => {});
    if (Platform.OS !== 'web' && !backgroundAudio) {
      try {
        player.setActiveForLockScreen(false);
      } catch {
        // Ignore if player isn't active on lock screen
      }
    }
  }, [backgroundAudio, player]);

  const currentTrack = useMemo(() => {
    if (!activeTrack) return tracks[0] ?? null;
    return tracks.find((t) => t.id === activeTrack.id) ?? activeTrack;
  }, [activeTrack, tracks]);

  const loadAndPlayTrack = useCallback(
    (track: TrackItem) => {
      setActiveTrack(track);
      lastFinishedIdRef.current = null;
      positionRef.current = 0;
      try {
        player.replace({ uri: track.uri, name: track.title });
        setAudioLoop(player, repeatModeRef.current === 'one');
        if (Math.abs(playbackRateRef.current - 1) > 0.01) {
          applyAudioRate(player, playbackRateRef.current);
        } else {
          enablePitchCorrection(player);
        }
        player.play();

        if (Platform.OS !== 'web' && backgroundAudio) {
          player.setActiveForLockScreen(
            true,
            {
              title: track.title,
              artist: track.artist,
              albumTitle: track.album,
            },
            { showSeekForward: true, showSeekBackward: true }
          );
        }
      } catch {
        // Native source may fail to decode if unsupported codec
      }
    },
    [player, backgroundAudio]
  );

  const playTrack = useCallback(
    (trackId: string, overrideTrack?: TrackItem) => {
      const target = overrideTrack ?? tracks.find((t) => t.id === trackId);
      if (!target) return;
      loadAndPlayTrack(target);
    },
    [tracks, loadAndPlayTrack]
  );

  const playingRef = useRef(status.playing);
  const loadedRef = useRef(status.isLoaded);
  useEffect(() => {
    playingRef.current = status.playing;
    loadedRef.current = status.isLoaded;
    positionRef.current = activeTrack ? Math.max(0, status.currentTime) : 0;
  }, [status.playing, status.isLoaded, status.currentTime, activeTrack]);

  const togglePlay = useCallback(() => {
    if (!currentTrack) return;
    if (playingRef.current) {
      player.pause();
    } else if (!activeTrack || !loadedRef.current) {
      loadAndPlayTrack(currentTrack);
    } else {
      player.play();
    }
  }, [currentTrack, activeTrack, player, loadAndPlayTrack]);

  const seekTo = useCallback(
    (seconds: number) => {
      const safeSec = Math.max(0, seconds);
      positionRef.current = safeSec;
      player.seekTo(safeSec).catch(() => {});
    },
    [player]
  );

  const shuffleTrack = useCallback(() => {
    if (tracks.length === 0) return;
    if (tracks.length === 1) {
      const only = tracks[0];
      if (only) loadAndPlayTrack(only);
      return;
    }
    const idx = currentTrack ? tracks.findIndex((t) => t.id === currentTrack.id) : -1;
    const offset = 1 + Math.floor(Math.random() * (tracks.length - 1));
    const next = tracks[(Math.max(0, idx) + offset) % tracks.length];
    if (next) loadAndPlayTrack(next);
  }, [tracks, currentTrack, loadAndPlayTrack]);

  const nextTrack = useCallback(() => {
    if (tracks.length === 0) return;
    if (shuffleEnabled && tracks.length > 1) {
      shuffleTrack();
      return;
    }
    const idx = currentTrack ? tracks.findIndex((t) => t.id === currentTrack.id) : -1;
    const next = tracks[(idx + 1) % tracks.length];
    if (next) loadAndPlayTrack(next);
  }, [tracks, currentTrack, shuffleEnabled, shuffleTrack, loadAndPlayTrack]);

  const previousTrack = useCallback(() => {
    if (tracks.length === 0) return;
    if (activeTrack && positionRef.current > 3) {
      seekTo(0);
      return;
    }
    const idx = currentTrack ? tracks.findIndex((t) => t.id === currentTrack.id) : 0;
    const prev = tracks[(idx - 1 + tracks.length) % tracks.length];
    if (prev) loadAndPlayTrack(prev);
  }, [tracks, activeTrack, currentTrack, seekTo, loadAndPlayTrack]);

  const toggleShuffle = onToggleShuffle;

  const cycleRepeat = useCallback(() => {
    const next = onCycleRepeat();
    repeatModeRef.current = next;
    setAudioLoop(player, next === 'one');
  }, [onCycleRepeat, player]);

  const setPlaybackRate = useCallback(
    (rate: number) => {
      const safeRate = AUDIO_SPEEDS.includes(rate) ? rate : 1;
      playbackRateRef.current = safeRate;
      setPlaybackRateState(safeRate);
      try {
        applyAudioRate(player, safeRate);
      } catch {
        // Ignore if player isn't ready yet; applied in loadAndPlayTrack
      }
    },
    [player]
  );

  const toggleFavorite = onToggleFavorite;

  useEffect(() => {
    if (!status.didJustFinish || !activeTrack || lastFinishedIdRef.current === activeTrack.id) {
      return;
    }
    if (repeatMode === 'one') {
      seekTo(0);
      player.play();
      return;
    }
    lastFinishedIdRef.current = activeTrack.id;
    const idx = tracks.findIndex((t) => t.id === activeTrack.id);
    const isLast = idx === tracks.length - 1;
    if (repeatMode === 'off' && !shuffleEnabled && isLast) {
      return;
    }
    const timer = setTimeout(() => {
      nextTrack();
    }, 0);
    return () => clearTimeout(timer);
  }, [status.didJustFinish, activeTrack, repeatMode, shuffleEnabled, tracks, nextTrack, seekTo, player]);

  const durationSeconds =
    status.duration > 0 ? status.duration : (currentTrack?.durationMs ?? 0) / 1000;
  const positionSeconds = activeTrack ? Math.max(0, status.currentTime) : 0;
  const elapsed = formatDuration(positionSeconds * 1000);
  const duration = formatDuration(durationSeconds * 1000);
  const wholePositionSec = Math.floor(positionSeconds);
  const progressPercent =
    durationSeconds > 0
      ? Math.round(Math.min(1, Math.max(0, positionSeconds / durationSeconds)) * 100)
      : 0;

  // Control context only changes when track or play/pause/mode state changes (not every 500ms tick).
  const playbackValue = useMemo<PlaybackContextValue>(
    () => ({
      currentTrack,
      isPlaying: status.playing,
      shuffleEnabled,
      repeatMode,
      playbackRate,
      favoriteIds,
      playTrack,
      togglePlay,
      nextTrack,
      previousTrack,
      shuffleTrack,
      seekTo,
      toggleShuffle,
      cycleRepeat,
      setPlaybackRate,
      toggleFavorite,
    }),
    [
      currentTrack,
      status.playing,
      shuffleEnabled,
      repeatMode,
      playbackRate,
      favoriteIds,
      playTrack,
      togglePlay,
      nextTrack,
      previousTrack,
      shuffleTrack,
      seekTo,
      toggleShuffle,
      cycleRepeat,
      setPlaybackRate,
      toggleFavorite,
    ]
  );

  // Only emit progress updates when the displayed second or integer percent actually changes.
  const progressValue = useMemo<PlaybackProgressContextValue>(
    () => ({
      elapsed,
      duration,
      progress: progressPercent / 100,
      positionSeconds: wholePositionSec,
      durationSeconds,
    }),
    [elapsed, duration, progressPercent, wholePositionSec, durationSeconds]
  );

  return (
    <PlaybackContext.Provider value={playbackValue}>
      <PlaybackProgressContext.Provider value={progressValue}>
        {children}
      </PlaybackProgressContext.Provider>
    </PlaybackContext.Provider>
  );
}

export function AppProvider({ children }: { children: ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const [prefs, setPrefs] = useState<PersistedPreferences>(() => loadPreferences());
  const prefsRef = useRef<PersistedPreferences>(prefs);
  const [locale, setLocale] = useState<LocaleCode>(DEFAULT_LOCALE);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const updatePrefs = useCallback((patch: Partial<PersistedPreferences>) => {
    const next: PersistedPreferences = { ...prefsRef.current, ...patch };
    prefsRef.current = next;
    setPrefs(next);
    savePreferences(next);
  }, []);

  const setThemeMode = useCallback(
    (mode: ThemeMode) => updatePrefs({ themeOverride: mode }),
    [updatePrefs]
  );
  const setAutoResumeVideos = useCallback(
    (value: boolean) => updatePrefs({ autoResumeVideos: value }),
    [updatePrefs]
  );
  const setBackgroundAudio = useCallback(
    (value: boolean) => updatePrefs({ backgroundAudio: value }),
    [updatePrefs]
  );
  const handleToggleShuffle = useCallback(() => {
    updatePrefs({ shuffleEnabled: !prefsRef.current.shuffleEnabled });
  }, [updatePrefs]);
  const handleCycleRepeat = useCallback((): RepeatMode => {
    const prev = prefsRef.current.repeatMode;
    const next: RepeatMode = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
    updatePrefs({ repeatMode: next });
    return next;
  }, [updatePrefs]);
  const handleToggleFavorite = useCallback(
    (trackId: string) => {
      const current = prefsRef.current.favoriteIds;
      const next = current.includes(trackId)
        ? current.filter((id) => id !== trackId)
        : [...current, trackId];
      updatePrefs({ favoriteIds: next });
    },
    [updatePrefs]
  );

  const favoriteIds = useMemo(() => new Set(prefs.favoriteIds), [prefs.favoriteIds]);
  const themeMode: ThemeMode = prefs.themeOverride ?? (systemScheme === 'dark' ? 'dark' : 'light');

  const themeValue = useMemo<ThemeContextValue>(
    () => ({ themeMode, setThemeMode }),
    [themeMode, setThemeMode]
  );

  const localeValue = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, strings: getStrings(locale) }),
    [locale]
  );

  const searchValue = useMemo<SearchContextValue>(
    () => ({ searchOpen, setSearchOpen, searchQuery, setSearchQuery }),
    [searchOpen, searchQuery]
  );

  const preferencesValue = useMemo<PreferencesContextValue>(
    () => ({
      autoResumeVideos: prefs.autoResumeVideos,
      setAutoResumeVideos,
      backgroundAudio: prefs.backgroundAudio,
      setBackgroundAudio,
    }),
    [prefs.autoResumeVideos, prefs.backgroundAudio, setAutoResumeVideos, setBackgroundAudio]
  );

  return (
    <LocaleContext.Provider value={localeValue}>
      <ThemeContext.Provider value={themeValue}>
        <PreferencesContext.Provider value={preferencesValue}>
          <MediaLibraryProvider>
            <PlaylistProvider>
              <PlaybackProvider
                shuffleEnabled={prefs.shuffleEnabled}
                repeatMode={prefs.repeatMode}
                favoriteIds={favoriteIds}
                onToggleShuffle={handleToggleShuffle}
                onCycleRepeat={handleCycleRepeat}
                onToggleFavorite={handleToggleFavorite}>
                <SearchContext.Provider value={searchValue}>{children}</SearchContext.Provider>
              </PlaybackProvider>
            </PlaylistProvider>
          </MediaLibraryProvider>
        </PreferencesContext.Provider>
      </ThemeContext.Provider>
    </LocaleContext.Provider>
  );
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAppTheme must be used within AppProvider');
  return ctx;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within AppProvider');
  return ctx;
}

export function useStrings(): AppStrings {
  return useLocale().strings;
}

export function usePlayback() {
  const ctx = useContext(PlaybackContext);
  if (!ctx) throw new Error('usePlayback must be used within AppProvider');
  return ctx;
}

export function usePlaybackProgress() {
  const ctx = useContext(PlaybackProgressContext);
  if (!ctx) throw new Error('usePlaybackProgress must be used within AppProvider');
  return ctx;
}

export function useSearch() {
  const ctx = useContext(SearchContext);
  if (!ctx) throw new Error('useSearch must be used within AppProvider');
  return ctx;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within AppProvider');
  return ctx;
}

/** Optional read for hooks that may run outside AppProvider during fallback renders. */
export function useOptionalThemeMode(): ThemeMode | null {
  return useContext(ThemeContext)?.themeMode ?? null;
}
