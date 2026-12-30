import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { DEFAULT_LOCALE, getStrings, type AppStrings, type LocaleCode } from '@/config';
import { TRACKS, type TrackItem } from '@/data/mock-media';
import { useColorScheme as useSystemColorScheme } from '@/hooks/use-color-scheme';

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
  currentTrack: TrackItem;
  isPlaying: boolean;
  playTrack: (trackId: string) => void;
  togglePlay: () => void;
  nextTrack: () => void;
  shuffleTrack: () => void;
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
const SearchContext = createContext<SearchContextValue | null>(null);
const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const [themeOverride, setThemeOverride] = useState<ThemeMode | null>(null);
  const [locale, setLocale] = useState<LocaleCode>(DEFAULT_LOCALE);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoResumeVideos, setAutoResumeVideos] = useState(true);
  const [backgroundAudio, setBackgroundAudio] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const themeMode: ThemeMode = themeOverride ?? (systemScheme === 'dark' ? 'dark' : 'light');

  const playTrack = useCallback((trackId: string) => {
    const idx = TRACKS.findIndex((t) => t.id === trackId);
    if (idx !== -1) {
      setTrackIndex(idx);
      setIsPlaying(true);
    }
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const nextTrack = useCallback(() => {
    setTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  }, []);

  const shuffleTrack = useCallback(() => {
    setTrackIndex(
      (prev) => (prev + 1 + Math.floor(Math.random() * (TRACKS.length - 1))) % TRACKS.length
    );
    setIsPlaying(true);
  }, []);

  const themeValue = useMemo<ThemeContextValue>(
    () => ({ themeMode, setThemeMode: setThemeOverride }),
    [themeMode]
  );

  const localeValue = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, strings: getStrings(locale) }),
    [locale]
  );

  const playbackValue = useMemo<PlaybackContextValue>(
    () => ({
      currentTrack: TRACKS[trackIndex] ?? TRACKS[0],
      isPlaying,
      playTrack,
      togglePlay,
      nextTrack,
      shuffleTrack,
    }),
    [trackIndex, isPlaying, playTrack, togglePlay, nextTrack, shuffleTrack]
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
          <PlaybackContext.Provider value={playbackValue}>
            <SearchContext.Provider value={searchValue}>{children}</SearchContext.Provider>
          </PlaybackContext.Provider>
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
