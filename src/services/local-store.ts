import { MMKV } from 'react-native-mmkv';

import type { UserPlaylist } from '@/types/media';

export type PlaybackPositionEntry = {
  lastPositionMs: number;
  lastPlayedAt: number;
};

export type PlaybackStateMap = Record<string, PlaybackPositionEntry>;

export type PersistedPreferences = {
  themeOverride: 'light' | 'dark' | null;
  autoResumeVideos: boolean;
  backgroundAudio: boolean;
  shuffleEnabled: boolean;
  repeatMode: 'off' | 'all' | 'one';
  favoriteIds: string[];
};

export const DEFAULT_PREFERENCES: PersistedPreferences = {
  themeOverride: null,
  autoResumeVideos: true,
  backgroundAudio: true,
  shuffleEnabled: false,
  repeatMode: 'all',
  favoriteIds: [],
};

const KEY_PLAYBACK = 'playback_state';
const KEY_PLAYLISTS = 'playlists';
const KEY_PREFERENCES = 'preferences';
const MAX_PLAYBACK_ENTRIES = 200;

let storageInstance: MMKV | null = null;
let initFailed = false;

function getStorage(): MMKV | null {
  if (storageInstance) return storageInstance;
  if (initFailed) return null;
  try {
    storageInstance = new MMKV({ id: 'lokl-store' });
    return storageInstance;
  } catch {
    initFailed = true;
    return null;
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = getStorage()?.getString(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    getStorage()?.set(key, JSON.stringify(value));
  } catch {
    // Ignore transient storage write errors
  }
}

export function loadPlaybackState(): PlaybackStateMap {
  return readJson<PlaybackStateMap>(KEY_PLAYBACK, {});
}

export function savePlaybackState(state: PlaybackStateMap): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const entries = Object.entries(state);
    if (entries.length === 0) {
      storage.delete(KEY_PLAYBACK);
      return;
    }
    if (entries.length > MAX_PLAYBACK_ENTRIES) {
      entries.sort((a, b) => b[1].lastPlayedAt - a[1].lastPlayedAt);
      for (let i = MAX_PLAYBACK_ENTRIES; i < entries.length; i += 1) {
        const entry = entries[i];
        if (entry) delete state[entry[0]];
      }
    }
    storage.set(KEY_PLAYBACK, JSON.stringify(state));
  } catch {
    // Ignore transient storage write errors
  }
}

export function loadPlaylists(): UserPlaylist[] {
  const data = readJson<unknown>(KEY_PLAYLISTS, []);
  return Array.isArray(data) ? (data as UserPlaylist[]) : [];
}

export function savePlaylists(playlists: UserPlaylist[]): void {
  if (playlists.length === 0) {
    try {
      getStorage()?.delete(KEY_PLAYLISTS);
    } catch {
      // Ignore transient storage write errors
    }
    return;
  }
  writeJson(KEY_PLAYLISTS, playlists);
}

export function loadPreferences(): PersistedPreferences {
  const raw = readJson<Partial<PersistedPreferences>>(KEY_PREFERENCES, {});
  return {
    themeOverride:
      raw.themeOverride === 'light' || raw.themeOverride === 'dark' ? raw.themeOverride : null,
    autoResumeVideos:
      typeof raw.autoResumeVideos === 'boolean'
        ? raw.autoResumeVideos
        : DEFAULT_PREFERENCES.autoResumeVideos,
    backgroundAudio:
      typeof raw.backgroundAudio === 'boolean'
        ? raw.backgroundAudio
        : DEFAULT_PREFERENCES.backgroundAudio,
    shuffleEnabled:
      typeof raw.shuffleEnabled === 'boolean'
        ? raw.shuffleEnabled
        : DEFAULT_PREFERENCES.shuffleEnabled,
    repeatMode:
      raw.repeatMode === 'off' || raw.repeatMode === 'all' || raw.repeatMode === 'one'
        ? raw.repeatMode
        : DEFAULT_PREFERENCES.repeatMode,
    favoriteIds: Array.isArray(raw.favoriteIds)
      ? raw.favoriteIds.filter((id): id is string => typeof id === 'string')
      : [],
  };
}

export function savePreferences(prefs: PersistedPreferences): void {
  writeJson(KEY_PREFERENCES, prefs);
}
