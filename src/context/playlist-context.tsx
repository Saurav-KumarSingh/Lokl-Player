import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { loadPlaylists, savePlaylists } from '@/services/local-store';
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
  const [playlists, setPlaylists] = useState<UserPlaylist[]>(() => loadPlaylists());
  const playlistsRef = useRef<UserPlaylist[]>(playlists);

  const commitPlaylists = useCallback((next: UserPlaylist[]) => {
    playlistsRef.current = next;
    setPlaylists(next);
    savePlaylists(next);
  }, []);

  const createPlaylist = useCallback(
    async (rawName: string): Promise<UserPlaylist | null> => {
      const name = rawName.trim();
      if (!name) return null;

      const playlist: UserPlaylist = {
        id: `pl:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        createdAt: Date.now(),
        trackIds: [],
      };

      commitPlaylists([playlist, ...playlistsRef.current]);
      return playlist;
    },
    [commitPlaylists]
  );

  const deletePlaylist = useCallback(
    async (id: string) => {
      commitPlaylists(playlistsRef.current.filter((p) => p.id !== id));
    },
    [commitPlaylists]
  );

  const addTrackToPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      const next = playlistsRef.current.map((p) => {
        if (p.id !== playlistId || p.trackIds.includes(trackId)) return p;
        return { ...p, trackIds: [...p.trackIds, trackId] };
      });
      commitPlaylists(next);
    },
    [commitPlaylists]
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      const next = playlistsRef.current.map((p) => {
        if (p.id !== playlistId) return p;
        return { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) };
      });
      commitPlaylists(next);
    },
    [commitPlaylists]
  );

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
