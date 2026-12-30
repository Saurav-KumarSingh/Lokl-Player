import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  addTrackToPlaylistDb,
  deletePlaylistById,
  getAllPlaylists,
  insertPlaylist,
  removeTrackFromPlaylistDb,
} from '@/services/media-db';
import type { UserPlaylist } from '@/types/media';

type PlaylistContextValue = {
  playlists: UserPlaylist[];
  createPlaylist: (name: string) => Promise<UserPlaylist | null>;
  deletePlaylist: (id: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
};

const PlaylistContext = createContext<PlaylistContextValue | null>(null);

export function PlaylistProvider({ children }: { children: ReactNode }) {
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);

  useEffect(() => {
    let active = true;
    getAllPlaylists()
      .then((loaded) => {
        if (active) setPlaylists(loaded);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const createPlaylist = useCallback(async (rawName: string): Promise<UserPlaylist | null> => {
    const name = rawName.trim();
    if (!name) return null;

    const playlist: UserPlaylist = {
      id: `pl:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      createdAt: Date.now(),
      trackIds: [],
    };

    setPlaylists((prev) => [playlist, ...prev]);
    await insertPlaylist(playlist);
    return playlist;
  }, []);

  const deletePlaylist = useCallback(async (id: string) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
    await deletePlaylistById(id);
  }, []);

  const addTrackToPlaylist = useCallback(async (playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId || p.trackIds.includes(trackId)) return p;
        return { ...p, trackIds: [...p.trackIds, trackId] };
      })
    );
    await addTrackToPlaylistDb(playlistId, trackId);
  }, []);

  const removeTrackFromPlaylist = useCallback(async (playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId) return p;
        return { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) };
      })
    );
    await removeTrackFromPlaylistDb(playlistId, trackId);
  }, []);

  const value = useMemo<PlaylistContextValue>(
    () => ({
      playlists,
      createPlaylist,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
    }),
    [playlists, createPlaylist, deletePlaylist, addTrackToPlaylist, removeTrackFromPlaylist]
  );

  return <PlaylistContext.Provider value={value}>{children}</PlaylistContext.Provider>;
}

export function usePlaylists() {
  const ctx = useContext(PlaylistContext);
  if (!ctx) throw new Error('usePlaylists must be used within PlaylistProvider');
  return ctx;
}
