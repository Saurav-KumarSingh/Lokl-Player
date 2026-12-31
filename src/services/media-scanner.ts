import * as MediaLibrary from 'expo-media-library';
import { Platform } from 'react-native';

import {
  deleteLibraryItemsByIds,
  getLibraryTimestamps,
  upsertMediaItems,
} from '@/services/media-db';
import {
  deriveFolder,
  extractFormat,
  stripExtension,
  type MediaKind,
  type MediaRecord,
} from '@/types/media';

export type MediaPermissionState = 'undetermined' | 'granted' | 'limited' | 'denied';

const MEDIA_PERMISSIONS: MediaLibrary.GranularPermission[] = ['photo', 'video', 'audio'];
const SCAN_LIMIT_PER_TYPE = 500;
const BATCH_SIZE = 24;

function mapPermissionResponse(response: MediaLibrary.PermissionResponse): MediaPermissionState {
  if (response.granted) {
    return response.accessPrivileges === 'limited' ? 'limited' : 'granted';
  }
  if (response.status === MediaLibrary.PermissionStatus.UNDETERMINED) {
    return 'undetermined';
  }
  return 'denied';
}

export async function getMediaPermissionState(): Promise<MediaPermissionState> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const response = await MediaLibrary.getPermissionsAsync(false, MEDIA_PERMISSIONS);
    return mapPermissionResponse(response);
  } catch {
    return 'denied';
  }
}

export async function requestMediaPermissionState(): Promise<MediaPermissionState> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const response = await MediaLibrary.requestPermissionsAsync(false, MEDIA_PERMISSIONS);
    return mapPermissionResponse(response);
  } catch {
    return 'denied';
  }
}

function normalizeTimestampMs(raw: number | null | undefined): number {
  if (!raw || raw <= 0) return 0;
  return raw < 10_000_000_000 ? Math.round(raw * 1000) : Math.round(raw);
}

function normalizeDurationMs(raw: number | null | undefined): number {
  if (!raw || raw <= 0) return 0;
  // expo-media-library next API returns duration in milliseconds on both Android and iOS.
  return Math.round(raw);
}

function mapAssetMediaType(mediaType: MediaLibrary.MediaType): MediaKind | null {
  switch (mediaType) {
    case MediaLibrary.MediaType.VIDEO:
      return 'video';
    case MediaLibrary.MediaType.AUDIO:
      return 'audio';
    case MediaLibrary.MediaType.IMAGE:
      return 'photo';
    default:
      return null;
  }
}

/**
 * Incrementally fetches metadata for new or modified assets using MediaStore metadata first.
 * Existing unchanged assets skip heavy `Asset.getInfo()` IPC calls.
 */
async function fetchAssetsForType(
  mediaType: MediaLibrary.MediaType,
  existingTimestamps: Map<string, number>,
  seenIds: Set<string>
): Promise<MediaRecord[]> {
  const kind = mapAssetMediaType(mediaType);
  if (!kind) return [];

  let metas: MediaLibrary.AssetMetadata[] = [];
  try {
    metas = await new MediaLibrary.Query()
      .eq(MediaLibrary.AssetField.MEDIA_TYPE, mediaType)
      .orderBy({ key: MediaLibrary.AssetField.MODIFICATION_TIME, ascending: false })
      .limit(SCAN_LIMIT_PER_TYPE)
      .exeForMetadata();
  } catch {
    return [];
  }

  const toFetch: MediaLibrary.AssetMetadata[] = [];
  for (const meta of metas) {
    const recordId = `lib:${meta.id}`;
    seenIds.add(recordId);
    const modMs = normalizeTimestampMs(meta.modificationTime);
    const cachedMod = existingTimestamps.get(recordId);
    if (cachedMod === undefined || cachedMod !== modMs) {
      toFetch.push(meta);
    }
  }

  if (toFetch.length === 0) return [];

  const records: MediaRecord[] = [];
  const defaultFolder = kind === 'audio' ? 'Music' : kind === 'video' ? 'Videos' : 'Photos';

  for (let i = 0; i < toFetch.length; i += BATCH_SIZE) {
    const slice = toFetch.slice(i, i + BATCH_SIZE);
    const resolved = await Promise.all(
      slice.map(async (meta): Promise<MediaRecord | null> => {
        try {
          // On Android, Asset.id from MediaLibrary is already a playable content:// URI,
          // so we only need the slower getInfo() IPC call on non-Android platforms or missing names.
          const isDirectUri =
            Platform.OS === 'android' &&
            (meta.id.startsWith('content://') || meta.id.startsWith('file://'));

          let uri = meta.id;
          let filename = meta.filename;
          let width = meta.width ?? 0;
          let height = meta.height ?? 0;
          let duration = meta.duration;
          let creationTime = meta.creationTime;
          let modificationTime = meta.modificationTime;

          if (!isDirectUri || !filename) {
            const info = await new MediaLibrary.Asset(meta.id).getInfo();
            if (!info.uri) return null;
            uri = info.uri;
            filename = info.filename || filename;
            width = info.width ?? width;
            height = info.height ?? height;
            duration = info.duration ?? duration;
            creationTime = info.creationTime ?? creationTime;
            modificationTime = info.modificationTime ?? modificationTime;
          }

          const finalFilename = filename || `${kind}-${meta.id.split('/').pop() ?? 'file'}`;
          const format = extractFormat(finalFilename, kind.toUpperCase());
          const folder = deriveFolder(uri, defaultFolder);

          return {
            id: `lib:${meta.id}`,
            uri,
            filename: finalFilename,
            title: stripExtension(finalFilename),
            artist: kind === 'audio' ? folder : '',
            album: kind === 'audio' ? folder : '',
            folder,
            kind,
            format,
            sizeBytes: 0,
            durationMs: normalizeDurationMs(duration),
            width,
            height,
            createdAt: normalizeTimestampMs(creationTime),
            modifiedAt: normalizeTimestampMs(modificationTime),
            thumbnailUri: kind === 'photo' ? uri : null,
            lastPositionMs: 0,
            lastPlayedAt: 0,
            source: 'library',
          };
        } catch {
          return null;
        }
      })
    );

    for (const item of resolved) {
      if (item) records.push(item);
    }
  }

  return records;
}

export function subscribeToMediaLibraryChanges(
  onChange: () => void
): { remove: () => void } | null {
  if (Platform.OS === 'web') return null;
  try {
    return MediaLibrary.addListener(() => {
      onChange();
    });
  } catch {
    return null;
  }
}

export async function scanDeviceMedia(): Promise<{
  count: number;
  changed: boolean;
  permission: MediaPermissionState;
}> {
  if (Platform.OS === 'web') {
    return { count: 0, changed: false, permission: 'denied' };
  }

  const current = await getMediaPermissionState();
  const permission =
    current === 'granted' || current === 'limited'
      ? current
      : await requestMediaPermissionState();

  if (permission !== 'granted' && permission !== 'limited') {
    return { count: 0, changed: false, permission };
  }

  const existingTimestamps = await getLibraryTimestamps();
  const seenIds = new Set<string>();

  const [videos, audio, photos] = await Promise.all([
    fetchAssetsForType(MediaLibrary.MediaType.VIDEO, existingTimestamps, seenIds),
    fetchAssetsForType(MediaLibrary.MediaType.AUDIO, existingTimestamps, seenIds),
    fetchAssetsForType(MediaLibrary.MediaType.IMAGE, existingTimestamps, seenIds),
  ]);

  const changedRecords = [...videos, ...audio, ...photos];
  if (changedRecords.length > 0) {
    await upsertMediaItems(changedRecords);
  }

  // Reuse already-loaded timestamp keys to avoid a second full-table SELECT on every scan.
  const staleIds: string[] = [];
  for (const id of existingTimestamps.keys()) {
    if (!seenIds.has(id)) staleIds.push(id);
  }
  const prunedCount = staleIds.length > 0 ? await deleteLibraryItemsByIds(staleIds) : 0;

  return {
    count: seenIds.size,
    changed: changedRecords.length > 0 || prunedCount > 0,
    permission,
  };
}
