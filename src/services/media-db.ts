import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

import {
  recordToPhoto,
  recordToTrack,
  recordToVideo,
  type MediaKind,
  type MediaRecord,
  type MediaSourceKind,
  type SearchResults,
  type UserPlaylist,
} from '@/types/media';

const DB_NAME = 'lokl-media.db';
const DELETE_CHUNK_SIZE = 200;

type MediaRow = {
  id: string;
  uri: string;
  filename: string;
  title: string;
  artist: string;
  album: string;
  folder: string;
  kind: MediaKind;
  format: string;
  size_bytes: number;
  duration_ms: number;
  width: number;
  height: number;
  created_at: number;
  modified_at: number;
  thumbnail_uri: string | null;
  last_position_ms: number;
  last_played_at: number;
  source: MediaSourceKind;
};

let dbPromise: Promise<SQLite.SQLiteDatabase | null> | null = null;
let ftsEnabled = false;

function rowToRecord(row: MediaRow): MediaRecord {
  return {
    id: row.id,
    uri: row.uri,
    filename: row.filename,
    title: row.title,
    artist: row.artist,
    album: row.album,
    folder: row.folder,
    kind: row.kind,
    format: row.format,
    sizeBytes: row.size_bytes,
    durationMs: row.duration_ms,
    width: row.width,
    height: row.height,
    createdAt: row.created_at,
    modifiedAt: row.modified_at,
    thumbnailUri: row.thumbnail_uri,
    lastPositionMs: row.last_position_ms,
    lastPlayedAt: row.last_played_at,
    source: row.source,
  };
}

async function getMediaDb(): Promise<SQLite.SQLiteDatabase | null> {
  if (Platform.OS === 'web') return null;

  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        const db = await SQLite.openDatabaseAsync(DB_NAME);
        await db.execAsync(`
          PRAGMA journal_mode = WAL;
          PRAGMA synchronous = NORMAL;
          CREATE TABLE IF NOT EXISTS media_items (
            id TEXT PRIMARY KEY NOT NULL,
            uri TEXT NOT NULL,
            filename TEXT NOT NULL,
            title TEXT NOT NULL,
            artist TEXT NOT NULL DEFAULT '',
            album TEXT NOT NULL DEFAULT '',
            folder TEXT NOT NULL DEFAULT '',
            kind TEXT NOT NULL,
            format TEXT NOT NULL,
            size_bytes INTEGER NOT NULL DEFAULT 0,
            duration_ms INTEGER NOT NULL DEFAULT 0,
            width INTEGER NOT NULL DEFAULT 0,
            height INTEGER NOT NULL DEFAULT 0,
            created_at INTEGER NOT NULL DEFAULT 0,
            modified_at INTEGER NOT NULL DEFAULT 0,
            thumbnail_uri TEXT,
            last_position_ms INTEGER NOT NULL DEFAULT 0,
            last_played_at INTEGER NOT NULL DEFAULT 0,
            source TEXT NOT NULL DEFAULT 'library'
          );
          CREATE INDEX IF NOT EXISTS idx_media_kind_mod ON media_items (kind, modified_at DESC);
          CREATE INDEX IF NOT EXISTS idx_media_last_played ON media_items (kind, last_played_at DESC);
          CREATE TABLE IF NOT EXISTS playlists (
            id TEXT PRIMARY KEY NOT NULL,
            name TEXT NOT NULL,
            created_at INTEGER NOT NULL
          );
          CREATE TABLE IF NOT EXISTS playlist_items (
            playlist_id TEXT NOT NULL,
            media_id TEXT NOT NULL,
            position INTEGER NOT NULL,
            PRIMARY KEY (playlist_id, media_id)
          );
        `);

        try {
          await db.execAsync(`
            CREATE VIRTUAL TABLE IF NOT EXISTS media_items_fts USING fts5(
              id UNINDEXED,
              title,
              filename,
              artist,
              album,
              folder,
              format
            );
          `);
          ftsEnabled = true;
        } catch {
          ftsEnabled = false;
        }

        // One-time migration: fix durations previously saved as ms * 1000 from expo-media-library next API.
        const versionRow = await db.getFirstAsync<{ user_version: number }>(`PRAGMA user_version`);
        if ((versionRow?.user_version ?? 0) < 2) {
          await db.execAsync(`
            UPDATE media_items
            SET duration_ms = CAST(duration_ms / 1000 AS INTEGER)
            WHERE source = 'library' AND duration_ms > 0;
            PRAGMA user_version = 2;
          `);
        }

        return db;
      } catch {
        dbPromise = null;
        return null;
      }
    })();
  }

  return dbPromise;
}

export async function getLibraryTimestamps(): Promise<Map<string, number>> {
  const db = await getMediaDb();
  const map = new Map<string, number>();
  if (!db) return map;

  const rows = await db.getAllAsync<{ id: string; modified_at: number }>(
    `SELECT id, modified_at FROM media_items WHERE source = 'library'`
  );
  for (const row of rows) {
    map.set(row.id, row.modified_at);
  }
  return map;
}

export async function upsertMediaItems(items: MediaRecord[]): Promise<void> {
  const db = await getMediaDb();
  if (!db || items.length === 0) return;

  await db.withExclusiveTransactionAsync(async (txn) => {
    const upsertStmt = await txn.prepareAsync(`
      INSERT INTO media_items (
        id, uri, filename, title, artist, album, folder, kind, format,
        size_bytes, duration_ms, width, height, created_at, modified_at,
        thumbnail_uri, last_position_ms, last_played_at, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        uri = excluded.uri,
        filename = excluded.filename,
        title = excluded.title,
        artist = excluded.artist,
        album = excluded.album,
        folder = excluded.folder,
        kind = excluded.kind,
        format = excluded.format,
        size_bytes = CASE WHEN excluded.size_bytes > 0 THEN excluded.size_bytes ELSE media_items.size_bytes END,
        duration_ms = CASE WHEN excluded.duration_ms > 0 THEN excluded.duration_ms ELSE media_items.duration_ms END,
        width = CASE WHEN excluded.width > 0 THEN excluded.width ELSE media_items.width END,
        height = CASE WHEN excluded.height > 0 THEN excluded.height ELSE media_items.height END,
        modified_at = excluded.modified_at,
        thumbnail_uri = COALESCE(excluded.thumbnail_uri, media_items.thumbnail_uri),
        source = excluded.source
    `);

    const ftsDeleteStmt = ftsEnabled
      ? await txn.prepareAsync(`DELETE FROM media_items_fts WHERE id = ?`)
      : null;
    const ftsInsertStmt = ftsEnabled
      ? await txn.prepareAsync(
          `INSERT INTO media_items_fts (id, title, filename, artist, album, folder, format) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
      : null;

    try {
      for (const item of items) {
        await upsertStmt.executeAsync([
          item.id,
          item.uri,
          item.filename,
          item.title,
          item.artist,
          item.album,
          item.folder,
          item.kind,
          item.format,
          item.sizeBytes,
          item.durationMs,
          item.width,
          item.height,
          item.createdAt,
          item.modifiedAt,
          item.thumbnailUri,
          item.lastPositionMs,
          item.lastPlayedAt,
          item.source,
        ]);

        if (ftsDeleteStmt && ftsInsertStmt) {
          await ftsDeleteStmt.executeAsync([item.id]);
          await ftsInsertStmt.executeAsync([
            item.id,
            item.title,
            item.filename,
            item.artist,
            item.album,
            item.folder,
            item.format,
          ]);
        }
      }
    } finally {
      await upsertStmt.finalizeAsync();
      await ftsDeleteStmt?.finalizeAsync();
      await ftsInsertStmt?.finalizeAsync();
    }
  });
}

export async function pruneLibraryItems(keepIds: Set<string>): Promise<number> {
  const db = await getMediaDb();
  if (!db) return 0;

  const existingRows = await db.getAllAsync<{ id: string }>(
    `SELECT id FROM media_items WHERE source = 'library'`
  );
  const toDelete = existingRows.map((r) => r.id).filter((id) => !keepIds.has(id));
  if (toDelete.length === 0) return 0;

  await db.withExclusiveTransactionAsync(async (txn) => {
    for (let i = 0; i < toDelete.length; i += DELETE_CHUNK_SIZE) {
      const chunk = toDelete.slice(i, i + DELETE_CHUNK_SIZE);
      const placeholders = chunk.map(() => '?').join(', ');
      await txn.runAsync(`DELETE FROM media_items WHERE id IN (${placeholders})`, chunk);
      await txn.runAsync(`DELETE FROM playlist_items WHERE media_id IN (${placeholders})`, chunk);
      if (ftsEnabled) {
        await txn.runAsync(`DELETE FROM media_items_fts WHERE id IN (${placeholders})`, chunk);
      }
    }
  });

  return toDelete.length;
}

export async function getAllMediaRecords(): Promise<MediaRecord[]> {
  const db = await getMediaDb();
  if (!db) return [];

  const rows = await db.getAllAsync<MediaRow>(
    `SELECT * FROM media_items ORDER BY modified_at DESC, title ASC`
  );
  return rows.map(rowToRecord);
}

export async function getMediaRecordById(id: string): Promise<MediaRecord | null> {
  const db = await getMediaDb();
  if (!db) return null;

  const row = await db.getFirstAsync<MediaRow>(`SELECT * FROM media_items WHERE id = ?`, [id]);
  return row ? rowToRecord(row) : null;
}

export async function updatePlaybackPosition(id: string, positionMs: number): Promise<void> {
  const db = await getMediaDb();
  if (!db) return;

  const safeMs = Math.max(0, Math.floor(positionMs));
  await db.runAsync(
    `UPDATE media_items SET last_position_ms = ?, last_played_at = ? WHERE id = ?`,
    [safeMs, safeMs > 0 ? Date.now() : 0, id]
  );
}

function buildFtsQuery(raw: string): string {
  const tokens = raw
    .trim()
    .split(/\s+/)
    .map((token) => token.replace(/["'^*()\-:]/g, '').trim())
    .filter(Boolean);
  return tokens.map((token) => `"${token}"*`).join(' ');
}

export async function searchMediaInDb(query: string): Promise<SearchResults> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { videos: [], tracks: [], photos: [] };
  }

  const db = await getMediaDb();
  if (!db) {
    return { videos: [], tracks: [], photos: [] };
  }

  let rows: MediaRow[] = [];

  if (ftsEnabled) {
    const ftsQuery = buildFtsQuery(trimmed);
    if (ftsQuery) {
      try {
        rows = await db.getAllAsync<MediaRow>(
          `
          SELECT m.* FROM media_items m
          INNER JOIN media_items_fts f ON m.id = f.id
          WHERE media_items_fts MATCH ?
          ORDER BY m.last_played_at DESC, m.modified_at DESC
          LIMIT 60
          `,
          [ftsQuery]
        );
      } catch {
        rows = [];
      }
    }
  }

  if (rows.length === 0) {
    const pattern = `%${trimmed}%`;
    rows = await db.getAllAsync<MediaRow>(
      `
      SELECT * FROM media_items
      WHERE title LIKE ? COLLATE NOCASE
         OR filename LIKE ? COLLATE NOCASE
         OR artist LIKE ? COLLATE NOCASE
         OR album LIKE ? COLLATE NOCASE
         OR folder LIKE ? COLLATE NOCASE
         OR format LIKE ? COLLATE NOCASE
      ORDER BY last_played_at DESC, modified_at DESC
      LIMIT 60
      `,
      [pattern, pattern, pattern, pattern, pattern, pattern]
    );
  }

  const videos = [];
  const tracks = [];
  const photos = [];

  for (const row of rows) {
    const record = rowToRecord(row);
    if (record.kind === 'video') {
      videos.push(recordToVideo(record));
    } else if (record.kind === 'audio') {
      tracks.push(recordToTrack(record));
    } else {
      photos.push(recordToPhoto(record));
    }
  }

  return { videos, tracks, photos };
}

export async function getAllPlaylists(): Promise<UserPlaylist[]> {
  const db = await getMediaDb();
  if (!db) return [];

  const playlistRows = await db.getAllAsync<{
    id: string;
    name: string;
    created_at: number;
  }>(`SELECT id, name, created_at FROM playlists ORDER BY created_at DESC`);

  if (playlistRows.length === 0) return [];

  const itemRows = await db.getAllAsync<{
    playlist_id: string;
    media_id: string;
  }>(`SELECT playlist_id, media_id FROM playlist_items ORDER BY position ASC`);

  const byPlaylist = new Map<string, string[]>();
  for (const row of itemRows) {
    const list = byPlaylist.get(row.playlist_id);
    if (list) list.push(row.media_id);
    else byPlaylist.set(row.playlist_id, [row.media_id]);
  }

  return playlistRows.map((row) => ({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    trackIds: byPlaylist.get(row.id) ?? [],
  }));
}

export async function insertPlaylist(playlist: UserPlaylist): Promise<void> {
  const db = await getMediaDb();
  if (!db) return;

  await db.runAsync(`INSERT INTO playlists (id, name, created_at) VALUES (?, ?, ?)`, [
    playlist.id,
    playlist.name,
    playlist.createdAt,
  ]);
}

export async function deletePlaylistById(id: string): Promise<void> {
  const db = await getMediaDb();
  if (!db) return;

  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(`DELETE FROM playlist_items WHERE playlist_id = ?`, [id]);
    await txn.runAsync(`DELETE FROM playlists WHERE id = ?`, [id]);
  });
}

export async function addTrackToPlaylistDb(playlistId: string, mediaId: string): Promise<void> {
  const db = await getMediaDb();
  if (!db) return;

  const row = await db.getFirstAsync<{ next_pos: number }>(
    `SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM playlist_items WHERE playlist_id = ?`,
    [playlistId]
  );
  await db.runAsync(
    `INSERT OR IGNORE INTO playlist_items (playlist_id, media_id, position) VALUES (?, ?, ?)`,
    [playlistId, mediaId, row?.next_pos ?? 0]
  );
}

export async function removeTrackFromPlaylistDb(
  playlistId: string,
  mediaId: string
): Promise<void> {
  const db = await getMediaDb();
  if (!db) return;

  await db.runAsync(`DELETE FROM playlist_items WHERE playlist_id = ? AND media_id = ?`, [
    playlistId,
    mediaId,
  ]);
}
