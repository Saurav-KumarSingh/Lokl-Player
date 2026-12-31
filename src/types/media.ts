import type { ImageSource } from 'expo-image';

export type MediaKind = 'video' | 'audio' | 'photo';
export type MediaSourceKind = 'library' | 'picked';

export type MediaRecord = {
  id: string;
  uri: string;
  filename: string;
  title: string;
  artist: string;
  album: string;
  folder: string;
  kind: MediaKind;
  format: string;
  sizeBytes: number;
  durationMs: number;
  width: number;
  height: number;
  createdAt: number;
  modifiedAt: number;
  thumbnailUri: string | null;
  lastPositionMs: number;
  lastPlayedAt: number;
  source: MediaSourceKind;
};

export type VideoItem = {
  id: string;
  uri: string;
  filename: string;
  title: string;
  folder: string;
  format: string;
  size: string;
  sizeBytes: number;
  duration: string;
  durationMs: number;
  lastPositionMs: number;
  lastPlayedAt: number;
  image: ImageSource | null;
  width: number;
  height: number;
};

export type AlbumItem = {
  id: string;
  title: string;
  artist: string;
  trackCount: number;
  leadTrackId: string;
  image: ImageSource | null;
};

export type TrackItem = {
  id: string;
  uri: string;
  filename: string;
  title: string;
  artist: string;
  album: string;
  folder: string;
  format: string;
  duration: string;
  durationMs: number;
  elapsed: string;
  progress: number;
  image: ImageSource | null;
};

export type PhotoItem = {
  id: string;
  uri: string;
  filename: string;
  title: string;
  folder: string;
  modifiedAt: number;
  width: number;
  height: number;
  image: ImageSource;
};

export type PhotoGroup = {
  month: string;
  photos: PhotoItem[];
};

export type PlaylistItem = {
  id: string;
  title: string;
  meta: string;
  image: ImageSource | null;
  trackId: string;
};

export type UserPlaylist = {
  id: string;
  name: string;
  createdAt: number;
  trackIds: string[];
};

export type SearchResults = {
  videos: VideoItem[];
  tracks: TrackItem[];
  photos: PhotoItem[];
};

export function extractFormat(filename: string, fallback = 'FILE'): string {
  const dot = filename.lastIndexOf('.');
  if (dot === -1 || dot === filename.length - 1) return fallback;
  return filename.slice(dot + 1).toUpperCase().slice(0, 6);
}

export function stripExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  if (dot <= 0) return filename;
  return filename.slice(0, dot);
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Local';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    const mb = bytes / (1024 * 1024);
    return mb >= 100 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function deriveFolder(uri: string, fallback = 'Device'): string {
  try {
    const decoded = decodeURIComponent(uri);
    const clean = decoded.split('?')[0] ?? decoded;
    const parts = clean.split('/').filter(Boolean);
    if (parts.length >= 2) {
      const parent = parts[parts.length - 2];
      if (parent && parent !== 'media' && parent !== 'file' && !/^\d+$/.test(parent)) {
        return parent;
      }
    }
  } catch {
    // Ignore malformed URI encoding
  }
  return fallback;
}

export function recordToVideo(record: MediaRecord): VideoItem {
  return {
    id: record.id,
    uri: record.uri,
    filename: record.filename,
    title: record.title,
    folder: record.folder,
    format: record.format,
    size: formatBytes(record.sizeBytes),
    sizeBytes: record.sizeBytes,
    duration: formatDuration(record.durationMs),
    durationMs: record.durationMs,
    lastPositionMs: record.lastPositionMs,
    lastPlayedAt: record.lastPlayedAt,
    image: record.thumbnailUri ? { uri: record.thumbnailUri } : null,
    width: record.width,
    height: record.height,
  };
}

export function recordToTrack(record: MediaRecord): TrackItem {
  return {
    id: record.id,
    uri: record.uri,
    filename: record.filename,
    title: record.title,
    artist: record.artist || record.folder || 'Unknown artist',
    album: record.album || record.folder || 'Local Audio',
    folder: record.folder,
    format: record.format,
    duration: formatDuration(record.durationMs),
    durationMs: record.durationMs,
    elapsed: formatDuration(record.lastPositionMs),
    progress:
      record.durationMs > 0 ? Math.min(1, Math.max(0, record.lastPositionMs / record.durationMs)) : 0,
    image: record.thumbnailUri ? { uri: record.thumbnailUri } : null,
  };
}

export function recordToPhoto(record: MediaRecord): PhotoItem {
  return {
    id: record.id,
    uri: record.uri,
    filename: record.filename,
    title: record.title,
    folder: record.folder,
    modifiedAt: record.modifiedAt,
    width: record.width,
    height: record.height,
    image: { uri: record.uri },
  };
}

const MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const MONTH_LABEL_CACHE = new Map<number, string>();

function formatMonthLabel(timestampMs: number): string {
  const date = new Date(timestampMs);
  const key = date.getFullYear() * 12 + date.getMonth();
  const cached = MONTH_LABEL_CACHE.get(key);
  if (cached) return cached;
  const label = MONTH_FORMATTER.format(date);
  if (MONTH_LABEL_CACHE.size < 240) {
    MONTH_LABEL_CACHE.set(key, label);
  }
  return label;
}

export function groupPhotosByMonth(photos: PhotoItem[]): PhotoGroup[] {
  let isSorted = true;
  for (let i = 1; i < photos.length; i += 1) {
    if ((photos[i]?.modifiedAt ?? 0) > (photos[i - 1]?.modifiedAt ?? 0)) {
      isSorted = false;
      break;
    }
  }
  const ordered = isSorted ? photos : [...photos].sort((a, b) => b.modifiedAt - a.modifiedAt);
  const buckets = new Map<string, PhotoItem[]>();
  const now = Date.now();

  for (const photo of ordered) {
    const label = formatMonthLabel(photo.modifiedAt > 0 ? photo.modifiedAt : now);
    const list = buckets.get(label);
    if (list) {
      list.push(photo);
    } else {
      buckets.set(label, [photo]);
    }
  }

  return Array.from(buckets.entries()).map(([month, items]) => ({
    month,
    photos: items,
  }));
}

export function buildAlbumsFromTracks(tracks: TrackItem[]): AlbumItem[] {
  const buckets = new Map<string, TrackItem[]>();
  for (const track of tracks) {
    const key = track.album || track.folder || 'Local Audio';
    const list = buckets.get(key);
    if (list) {
      list.push(track);
    } else {
      buckets.set(key, [track]);
    }
  }

  return Array.from(buckets.entries()).map(([albumTitle, items]) => ({
    id: `album:${albumTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title: albumTitle,
    artist: items[0]?.artist ?? 'Local Audio',
    trackCount: items.length,
    leadTrackId: items[0]?.id ?? '',
    image: items[0]?.image ?? null,
  }));
}
