import * as MediaLibrary from 'expo-media-library';
import { Platform } from 'react-native';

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
 * Fetches metadata for device assets straight from MediaStore / PHAsset.
 * On Android, Asset.id is already a playable content:// URI so we skip getInfo() IPC.
 */
async function fetchAssetsForType(mediaType: MediaLibrary.MediaType): Promise<MediaRecord[]> {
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

  if (metas.length === 0) return [];

  const records: MediaRecord[] = [];
  const defaultFolder = kind === 'audio' ? 'Music' : kind === 'video' ? 'Videos' : 'Photos';

  for (let i = 0; i < metas.length; i += BATCH_SIZE) {
    const slice = metas.slice(i, i + BATCH_SIZE);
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
            durationMs: normalizeDurationMs(duration),
            width,
            height,
            createdAt: normalizeTimestampMs(creationTime),
            modifiedAt: normalizeTimestampMs(modificationTime),
            thumbnailUri: kind === 'photo' ? uri : null,
            lastPositionMs: 0,
            lastPlayedAt: 0,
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
  records: MediaRecord[];
  permission: MediaPermissionState;
}> {
  if (Platform.OS === 'web') {
    return { records: [], permission: 'denied' };
  }

  const current = await getMediaPermissionState();
  const permission =
    current === 'granted' || current === 'limited'
      ? current
      : await requestMediaPermissionState();

  if (permission !== 'granted' && permission !== 'limited') {
    return { records: [], permission };
  }

  const [videos, audio, photos] = await Promise.all([
    fetchAssetsForType(MediaLibrary.MediaType.VIDEO),
    fetchAssetsForType(MediaLibrary.MediaType.AUDIO),
    fetchAssetsForType(MediaLibrary.MediaType.IMAGE),
  ]);

  return {
    records: [...videos, ...audio, ...photos],
    permission,
  };
}
