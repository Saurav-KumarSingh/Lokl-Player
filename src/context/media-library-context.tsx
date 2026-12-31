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
import { AppState, Linking, Platform } from 'react-native';

import {
  getAllMediaRecords,
  getMediaRecordById,
  searchMediaInDb,
  updatePlaybackPosition,
} from '@/services/media-db';
import {
  getMediaPermissionState,
  scanDeviceMedia,
  subscribeToMediaLibraryChanges,
  type MediaPermissionState,
} from '@/services/media-scanner';
import {
  buildAlbumsFromTracks,
  groupPhotosByMonth,
  recordToPhoto,
  recordToTrack,
  recordToVideo,
  type AlbumItem,
  type MediaRecord,
  type PhotoGroup,
  type PhotoItem,
  type SearchResults,
  type TrackItem,
  type VideoItem,
} from '@/types/media';

type MediaLibraryContextValue = {
  isScanning: boolean;
  permissionStatus: MediaPermissionState;
  videos: VideoItem[];
  tracks: TrackItem[];
  albums: AlbumItem[];
  photos: PhotoItem[];
  photoGroups: PhotoGroup[];
  continueWatching: VideoItem | null;
  scanLibrary: () => Promise<MediaPermissionState>;
  requestOrOpenAccess: () => Promise<void>;
  saveVideoPosition: (id: string, positionMs: number, syncUi?: boolean) => Promise<void>;
  searchMedia: (query: string) => Promise<SearchResults>;
  getRecordById: (id: string) => Promise<MediaRecord | null>;
};

const MediaLibraryContext = createContext<MediaLibraryContextValue | null>(null);

const CHANGE_DEBOUNCE_MS = 1500;

export function MediaLibraryProvider({ children }: { children: ReactNode }) {
  const [isScanning, setIsScanning] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<MediaPermissionState>('undetermined');

  const [videoRecords, setVideoRecords] = useState<MediaRecord[]>([]);
  const [trackRecords, setTrackRecords] = useState<MediaRecord[]>([]);
  const [photoRecords, setPhotoRecords] = useState<MediaRecord[]>([]);

  const recordIndexRef = useRef<Map<string, MediaRecord>>(new Map());
  const scanningRef = useRef(false);
  const mountedRef = useRef(true);

  const applyRecords = useCallback((loaded: MediaRecord[]) => {
    const index = new Map<string, MediaRecord>();
    const videoList: MediaRecord[] = [];
    const trackList: MediaRecord[] = [];
    const photoList: MediaRecord[] = [];

    for (const r of loaded) {
      index.set(r.id, r);
      if (r.kind === 'video') videoList.push(r);
      else if (r.kind === 'audio') trackList.push(r);
      else photoList.push(r);
    }

    recordIndexRef.current = index;
    setVideoRecords(videoList);
    setTrackRecords(trackList);
    setPhotoRecords(photoList);
  }, []);

  const loadFromDb = useCallback(async () => {
    const loaded = await getAllMediaRecords();
    if (mountedRef.current) applyRecords(loaded);
  }, [applyRecords]);

  const scanLibrary = useCallback(
    async (options?: {
      promptIfUndetermined?: boolean;
      silent?: boolean;
    }): Promise<MediaPermissionState> => {
      if (Platform.OS === 'web') {
        if (mountedRef.current) setPermissionStatus('denied');
        return 'denied';
      }

      if (scanningRef.current) {
        return getMediaPermissionState();
      }

      const currentPerm = await getMediaPermissionState();
      if (
        currentPerm !== 'granted' &&
        currentPerm !== 'limited' &&
        !(options?.promptIfUndetermined ?? true)
      ) {
        if (mountedRef.current) setPermissionStatus(currentPerm);
        return currentPerm;
      }

      const showSpinner = !(options?.silent ?? false);
      scanningRef.current = true;
      if (showSpinner && mountedRef.current) setIsScanning(true);
      try {
        const result = await scanDeviceMedia();
        if (mountedRef.current) setPermissionStatus(result.permission);
        if (
          (result.permission === 'granted' || result.permission === 'limited') &&
          result.changed
        ) {
          await loadFromDb();
        }
        return result.permission;
      } finally {
        scanningRef.current = false;
        if (showSpinner && mountedRef.current) setIsScanning(false);
      }
    },
    [loadFromDb]
  );

  const requestOrOpenAccess = useCallback(async () => {
    const perm = await scanLibrary({ promptIfUndetermined: true });
    if (perm === 'denied' && Platform.OS !== 'web') {
      await Linking.openSettings().catch(() => {});
    }
  }, [scanLibrary]);

  // Auto-load cache, auto-request permission on first launch, and auto-scan incrementally.
  useEffect(() => {
    mountedRef.current = true;

    async function bootstrap() {
      await loadFromDb();
      if (Platform.OS === 'web') {
        if (mountedRef.current) setPermissionStatus('denied');
        return;
      }
      await scanLibrary({ promptIfUndetermined: true });
    }

    bootstrap().catch(() => {});

    return () => {
      mountedRef.current = false;
    };
  }, [loadFromDb, scanLibrary]);

  // Auto-rescan silently when returning to foreground (picks up newly added files or granted settings).
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        scanLibrary({ promptIfUndetermined: false, silent: true }).catch(() => {});
      }
    });

    return () => sub.remove();
  }, [scanLibrary]);

  // Auto-rescan (debounced) when device media library changes while app is open.
  useEffect(() => {
    if (Platform.OS === 'web') return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const sub = subscribeToMediaLibraryChanges(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        scanLibrary({ promptIfUndetermined: false, silent: true }).catch(() => {});
      }, CHANGE_DEBOUNCE_MS);
    });

    return () => {
      if (timer) clearTimeout(timer);
      sub?.remove();
    };
  }, [scanLibrary]);

  const saveVideoPosition = useCallback(async (id: string, positionMs: number, syncUi = true) => {
    const safeMs = Math.max(0, Math.floor(positionMs));
    const existing = recordIndexRef.current.get(id);
    if (existing && existing.lastPositionMs === safeMs && (safeMs > 0 || existing.lastPlayedAt === 0)) {
      return;
    }
    const playedAt = safeMs > 0 ? Date.now() : 0;
    if (existing) {
      recordIndexRef.current.set(id, { ...existing, lastPositionMs: safeMs, lastPlayedAt: playedAt });
    }
    if (syncUi) {
      setVideoRecords((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, lastPositionMs: safeMs, lastPlayedAt: playedAt } : item
        )
      );
    }
    await updatePlaybackPosition(id, safeMs);
  }, []);

  const searchMedia = useCallback(async (query: string): Promise<SearchResults> => {
    const trimmed = query.trim();
    if (!trimmed) return { videos: [], tracks: [], photos: [] };
    if (Platform.OS === 'web') {
      const q = trimmed.toLowerCase();
      const videos: VideoItem[] = [];
      const tracks: TrackItem[] = [];
      const photos: PhotoItem[] = [];
      for (const record of recordIndexRef.current.values()) {
        const matched =
          record.title.toLowerCase().includes(q) ||
          record.filename.toLowerCase().includes(q) ||
          record.artist.toLowerCase().includes(q) ||
          record.album.toLowerCase().includes(q) ||
          record.folder.toLowerCase().includes(q) ||
          record.format.toLowerCase().includes(q);
        if (!matched) continue;
        if (record.kind === 'video') videos.push(recordToVideo(record));
        else if (record.kind === 'audio') tracks.push(recordToTrack(record));
        else photos.push(recordToPhoto(record));
      }
      return { videos, tracks, photos };
    }
    return searchMediaInDb(trimmed);
  }, []);

  const getRecordById = useCallback(async (id: string): Promise<MediaRecord | null> => {
    const cached = recordIndexRef.current.get(id);
    if (cached) return cached;
    return getMediaRecordById(id);
  }, []);

  const videos = useMemo(() => videoRecords.map(recordToVideo), [videoRecords]);
  const tracks = useMemo(() => trackRecords.map(recordToTrack), [trackRecords]);
  const albums = useMemo(() => buildAlbumsFromTracks(tracks), [tracks]);
  const photos = useMemo(() => photoRecords.map(recordToPhoto), [photoRecords]);
  const photoGroups = useMemo(() => groupPhotosByMonth(photos), [photos]);

  const continueWatching = useMemo(() => {
    let best: VideoItem | null = null;
    for (const v of videos) {
      const completed = v.durationMs > 0 && v.lastPositionMs >= v.durationMs - 2000;
      if (v.lastPlayedAt > 0 && v.lastPositionMs > 0 && !completed) {
        if (!best || v.lastPlayedAt > best.lastPlayedAt) {
          best = v;
        }
      }
    }
    return best;
  }, [videos]);

  const value = useMemo<MediaLibraryContextValue>(
    () => ({
      isScanning,
      permissionStatus,
      videos,
      tracks,
      albums,
      photos,
      photoGroups,
      continueWatching,
      scanLibrary,
      requestOrOpenAccess,
      saveVideoPosition,
      searchMedia,
      getRecordById,
    }),
    [
      isScanning,
      permissionStatus,
      videos,
      tracks,
      albums,
      photos,
      photoGroups,
      continueWatching,
      scanLibrary,
      requestOrOpenAccess,
      saveVideoPosition,
      searchMedia,
      getRecordById,
    ]
  );

  return <MediaLibraryContext.Provider value={value}>{children}</MediaLibraryContext.Provider>;
}

export function useMediaLibrary() {
  const ctx = useContext(MediaLibraryContext);
  if (!ctx) throw new Error('useMediaLibrary must be used within MediaLibraryProvider');
  return ctx;
}
