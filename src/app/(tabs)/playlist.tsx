import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { PlaylistCard } from '@/components/media/playlist-card';
import { Button, EmptyState, Screen, ScreenHeader, Section } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePlayback, useSearch, useStrings } from '@/context/app-context';
import { PLAYLISTS } from '@/data/mock-media';

export default function PlaylistScreen() {
  const strings = useStrings();
  const { playTrack } = usePlayback();
  const { searchQuery } = useSearch();

  const filteredPlaylists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return PLAYLISTS;
    return PLAYLISTS.filter((p) => p.title.toLowerCase().includes(q));
  }, [searchQuery]);

  return (
    <Screen searchable>
      <ScreenHeader
        title={strings.playlist.title}
        action={
          <Button
            label={strings.playlist.newPlaylist}
            size="sm"
            variant="primary"
            icon={{ ios: 'plus', android: 'add', web: 'add' }}
            onPress={() => {}}
          />
        }
      />

      <Section title={strings.playlist.yourPlaylists}>
        {filteredPlaylists.length === 0 ? (
          <EmptyState message={strings.playlist.emptySearch} />
        ) : (
          <View style={styles.list}>
            {filteredPlaylists.map((playlist) => (
              <PlaylistCard key={playlist.id} playlist={playlist} onPlay={playTrack} />
            ))}
          </View>
        )}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.gutterMd,
  },
});
