import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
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
import { formatDuration, type TrackItem } from '@/types/media';

export type ThemeMode = 'light' | 'dark';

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
  playTrack: (trackId: string, overrideTrack?: TrackItem) => void;
  togglePlay: () => void;
  nextTrack: () => void;
  shuffleTrack: () => void;
};

type PlaybackProgressContextValue = {
  elapsed: string;
  duration: string;
  progress: number;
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

function PlaybackProvider({ children }: { children: ReactNode }) {
  const { tracks } = useMediaLibrary();
  const { backgroundAudio } = usePreferences();

  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  const [activeTrack, setActiveTrack] = useState<TrackItem | null>(null);
  const lastFinishedIdRef = useRef<string | null>(null);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: backgroundAudio,
      interruptionMode: backgroundAudio ? 'doNotMixPersistent' : 'doNotMix',
    }).catch(() => {});
  }, [backgroundAudio]);

  const currentTrack = useMemo(() => {
    if (!activeTrack) return tracks[0] ?? null;
    return tracks.find((t) => t.id === activeTrack.id) ?? activeTrack;
  }, [activeTrack, tracks]);

  const loadAndPlayTrack = useCallback(
    (track: TrackItem) => {
      setActiveTrack(track);
      lastFinishedIdRef.current = null;
      try {
        player.replace({ uri: track.uri, name: track.title });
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
  }, [status.playing, status.isLoaded]);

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

  const nextTrack = useCallback(() => {
    if (tracks.length === 0) return;
    const idx = currentTrack ? tracks.findIndex((t) => t.id === currentTrack.id) : -1;
    const next = tracks[(idx + 1) % tracks.length];
    if (next) loadAndPlayTrack(next);
  }, [tracks, currentTrack, loadAndPlayTrack]);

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

  useEffect(() => {
    if (status.didJustFinish && activeTrack && lastFinishedIdRef.current !== activeTrack.id) {
      lastFinishedIdRef.current = activeTrack.id;
      nextTrack();
    }
  }, [status.didJustFinish, activeTrack, nextTrack]);

  const durationSeconds =
    status.duration > 0 ? status.duration : (currentTrack?.durationMs ?? 0) / 1000;
  const positionSeconds = activeTrack ? Math.max(0, status.currentTime) : 0;
  const progress =
    durationSeconds > 0 ? Math.min(1, Math.max(0, positionSeconds / durationSeconds)) : 0;

  // Control context only changes when track or play/pause state changes (not every 500ms tick).
  const playbackValue = useMemo<PlaybackContextValue>(
    () => ({
      currentTrack,
      isPlaying: status.playing,
      playTrack,
      togglePlay,
      nextTrack,
      shuffleTrack,
    }),
    [currentTrack, status.playing, playTrack, togglePlay, nextTrack, shuffleTrack]
  );

  const progressValue = useMemo<PlaybackProgressContextValue>(
    () => ({
      elapsed: formatDuration(positionSeconds * 1000),
      duration: formatDuration(durationSeconds * 1000),
      progress,
    }),
    [positionSeconds, durationSeconds, progress]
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
  const [themeOverride, setThemeOverride] = useState<ThemeMode | null>(null);
  const [locale, setLocale] = useState<LocaleCode>(DEFAULT_LOCALE);
  const [autoResumeVideos, setAutoResumeVideos] = useState(true);
  const [backgroundAudio, setBackgroundAudio] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const themeMode: ThemeMode = themeOverride ?? (systemScheme === 'dark' ? 'dark' : 'light');

  const themeValue = useMemo<ThemeContextValue>(
    () => ({ themeMode, setThemeMode: setThemeOverride }),
    [themeMode]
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
      autoResumeVideos,
      setAutoResumeVideos,
      backgroundAudio,
      setBackgroundAudio,
    }),
    [autoResumeVideos, backgroundAudio]
  );

  return (
    <LocaleContext.Provider value={localeValue}>
      <ThemeContext.Provider value={themeValue}>
        <PreferencesContext.Provider value={preferencesValue}>
          <MediaLibraryProvider>
            <PlaylistProvider>
              <PlaybackProvider>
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
