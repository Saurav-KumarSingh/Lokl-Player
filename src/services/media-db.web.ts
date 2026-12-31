import type { MediaRecord, SearchResults, UserPlaylist } from '@/types/media';

const EMPTY_RESULTS: SearchResults = { videos: [], tracks: [], photos: [] };

export async function getLibraryTimestamps(): Promise<Map<string, number>> {
  return new Map();
}

export async function upsertMediaItems(_items: MediaRecord[]): Promise<void> {}

export async function deleteLibraryItemsByIds(_toDelete: string[]): Promise<number> {
  return 0;
}

export async function getAllMediaRecords(): Promise<MediaRecord[]> {
  return [];
}

export async function getMediaRecordById(_id: string): Promise<MediaRecord | null> {
  return null;
}

export async function updatePlaybackPosition(_id: string, _positionMs: number): Promise<void> {}

export async function searchMediaInDb(_query: string): Promise<SearchResults> {
  return EMPTY_RESULTS;
}

export async function getAllPlaylists(): Promise<UserPlaylist[]> {
  return [];
}

export async function insertPlaylist(_playlist: UserPlaylist): Promise<void> {}

export async function deletePlaylistById(_id: string): Promise<void> {}

export async function addTrackToPlaylistDb(_playlistId: string, _mediaId: string): Promise<void> {}

export async function removeTrackFromPlaylistDb(
  _playlistId: string,
  _mediaId: string
): Promise<void> {}
