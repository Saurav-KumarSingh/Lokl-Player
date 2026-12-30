import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AlbumCard, TrackRow } from '@/components/media/music-cards';
import { Button, Card, EmptyState, Screen, ScreenHeader, Section } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePlayback, useSearch, useStrings } from '@/context/app-context';
import { ALBUMS, TRACKS } from '@/data/mock-media';

export default function MusicScreen() {
  const strings = useStrings();
  const { currentTrack, playTrack, shuffleTrack } = usePlayback();
  const { searchQuery } = useSearch();

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TRACKS;
    return TRACKS.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <Screen searchable>
      <ScreenHeader
        title={strings.music.title}
        action={
          <Button
            label={strings.music.shuffleAll}
            size="sm"
            variant="primary"
            icon={{ ios: 'shuffle', android: 'shuffle', web: 'shuffle' }}
            onPress={shuffleTrack}
          />
        }
      />

      <Section title={strings.music.recentAlbums}>
        <View style={styles.albumGrid}>
          {ALBUMS.map((album) => (
            <AlbumCard
              key={album.id}
              album={album}
              onPress={() => playTrack(album.leadTrackId)}
            />
          ))}
        </View>
      </Section>

      <Section title={strings.music.tracks}>
        {filteredTracks.length === 0 ? (
          <EmptyState message={strings.music.emptySearch} />
        ) : (
          <Card padded={false} variant="elevated">
            {filteredTracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                active={track.id === currentTrack.id}
                showDivider={idx < filteredTracks.length - 1}
                onPress={playTrack}
              />
            ))}
          </Card>
        )}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  albumGrid: {
    flexDirection: 'row',
    gap: Spacing.gutterMd,
  },
});
