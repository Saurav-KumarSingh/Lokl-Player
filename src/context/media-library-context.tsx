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
  loadPlaybackState,
  savePlaybackState,
  type PlaybackStateMap,
} from '@/services/local-store';
import {
  getMediaPermissionState,
  scanDeviceMedia,
  subscribeToMediaLibraryChanges,
  type MediaPermissionState,
} from '@/services/media-scanner';
import {
  groupByMonth,
  recordToPhoto,
  recordToTrack,
  recordToVideo,
  type MediaRecord,
  type MonthGroup,
  type PhotoItem,
  type TrackItem,
  type VideoItem,
} from '@/types/media';

type MediaLibraryContextValue = {
  isScanning: boolean;
  permissionStatus: MediaPermissionState;
  videos: VideoItem[];
  videoGroups: MonthGroup<VideoItem>[];
  tracks: TrackItem[];
  photos: PhotoItem[];
  photoGroups: MonthGroup<PhotoItem>[];
  continueWatching: VideoItem | null;
  scanLibrary: () => Promise<MediaPermissionState>;
  requestOrOpenAccess: () => Promise<void>;
  saveVideoPosition: (id: string, positionMs: number, syncUi?: boolean) => Promise<void>;
  getRecordById: (id: string) => Promise<MediaRecord | null>;
};

const MediaLibraryContext = createContext<MediaLibraryContextValue | null>(null);

const CHANGE_DEBOUNCE_MS = 1500;

function buildSignature(records: MediaRecord[]): string {
  // Fast fingerprint so silent background rescans skip React state updates when nothing changed.
  let sig = `${records.length}:`;
  for (let i = 0; i < records.length; i += 1) {
    const r = records[i];
    if (r) sig += `${r.id}@${r.modifiedAt};`;
  }
  return sig;
}

export function MediaLibraryProvider({ children }: { children: ReactNode }) {
  const [isScanning, setIsScanning] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<MediaPermissionState>('undetermined');

  const [videoRecords, setVideoRecords] = useState<MediaRecord[]>([]);
  const [trackRecords, setTrackRecords] = useState<MediaRecord[]>([]);
  const [photoRecords, setPhotoRecords] = useState<MediaRecord[]>([]);

  const recordIndexRef = useRef<Map<string, MediaRecord>>(new Map());
  const playbackStateRef = useRef<PlaybackStateMap>(loadPlaybackState());
  const lastSignatureRef = useRef('');
  const scanningRef = useRef(false);
  const mountedRef = useRef(true);

  const applyRecords = useCallback((loaded: MediaRecord[]) => {
    const playback = playbackStateRef.current;
    const index = new Map<string, MediaRecord>();
    const videoList: MediaRecord[] = [];
    const trackList: MediaRecord[] = [];
    const photoList: MediaRecord[] = [];

    for (const r of loaded) {
      const saved = r.kind === 'video' ? playback[r.id] : undefined;
      const merged =
        saved && (saved.lastPositionMs > 0 || saved.lastPlayedAt > 0)
          ? { ...r, lastPositionMs: saved.lastPositionMs, lastPlayedAt: saved.lastPlayedAt }
          : r;
      index.set(merged.id, merged);
      if (merged.kind === 'video') videoList.push(merged);
      else if (merged.kind === 'audio') trackList.push(merged);
      else photoList.push(merged);
    }

    videoList.sort((a, b) => b.modifiedAt - a.modifiedAt);
    trackList.sort((a, b) => b.modifiedAt - a.modifiedAt);
    photoList.sort((a, b) => b.modifiedAt - a.modifiedAt);

    recordIndexRef.current = index;
    setVideoRecords(videoList);
    setTrackRecords(trackList);
    setPhotoRecords(photoList);
  }, []);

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
        if (result.permission === 'granted' || result.permission === 'limited') {
          const nextSig = buildSignature(result.records);
          if (nextSig !== lastSignatureRef.current && mountedRef.current) {
            lastSignatureRef.current = nextSig;
            applyRecords(result.records);
          }
        }
        return result.permission;
      } finally {
        scanningRef.current = false;
        if (showSpinner && mountedRef.current) setIsScanning(false);
      }
    },
    [applyRecords]
  );

  const requestOrOpenAccess = useCallback(async () => {
    const perm = await scanLibrary({ promptIfUndetermined: true });
    if (perm === 'denied' && Platform.OS !== 'web') {
      await Linking.openSettings().catch(() => {});
    }
  }, [scanLibrary]);

  // Scan MediaStore directly on launch (saved resume positions are already loaded synchronously).
  useEffect(() => {
    mountedRef.current = true;

    async function bootstrap() {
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
  }, [scanLibrary]);

  // Auto-rescan silently when returning to foreground.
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

    if (safeMs > 0) {
      playbackStateRef.current[id] = { lastPositionMs: safeMs, lastPlayedAt: playedAt };
    } else {
      delete playbackStateRef.current[id];
    }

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
    savePlaybackState(playbackStateRef.current);
  }, []);

  const getRecordById = useCallback(async (id: string): Promise<MediaRecord | null> => {
    return recordIndexRef.current.get(id) ?? null;
  }, []);

  const videos = useMemo(() => videoRecords.map(recordToVideo), [videoRecords]);
  const videoGroups = useMemo(() => groupByMonth(videos), [videos]);
  const tracks = useMemo(() => trackRecords.map(recordToTrack), [trackRecords]);
  const photos = useMemo(() => photoRecords.map(recordToPhoto), [photoRecords]);
  const photoGroups = useMemo(() => groupByMonth(photos), [photos]);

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
      videoGroups,
      tracks,
      photos,
      photoGroups,
      continueWatching,
      scanLibrary,
      requestOrOpenAccess,
      saveVideoPosition,
      getRecordById,
    }),
    [
      isScanning,
      permissionStatus,
      videos,
      videoGroups,
      tracks,
      photos,
      photoGroups,
      continueWatching,
      scanLibrary,
      requestOrOpenAccess,
      saveVideoPosition,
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
