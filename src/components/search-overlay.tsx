import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { MediaImage } from '@/components/media/media-image';
import { ThemedText } from '@/components/themed-text';
import { Card, EmptyState, Section } from '@/components/ui';
import { formatString } from '@/config';
import { Radii, Spacing } from '@/constants/theme';
import { usePlayback, useSearch, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { useTheme } from '@/hooks/use-theme';
import type { PhotoItem, SearchResults, TrackItem, VideoItem } from '@/types/media';

const EMPTY_RESULTS: SearchResults = { videos: [], tracks: [], photos: [] };
const MAX_PER_SECTION = 15;

export function SearchOverlay() {
  const theme = useTheme();
  const strings = useStrings();
  const { searchOpen, searchQuery, setSearchOpen, setSearchQuery } = useSearch();
  const { searchMedia } = useMediaLibrary();
  const { playTrack, currentTrack } = usePlayback();

  const [searchState, setSearchState] = useState<{ query: string; results: SearchResults }>({
    query: '',
    results: EMPTY_RESULTS,
  });

  const trimmed = searchQuery.trim();
  const isSearching = Boolean(searchOpen && trimmed && searchState.query !== trimmed);
  const results =
    searchOpen && trimmed && searchState.query === trimmed ? searchState.results : EMPTY_RESULTS;

  useEffect(() => {
    if (!searchOpen || !trimmed) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      searchMedia(trimmed)
        .then((res) => {
          if (!cancelled) setSearchState({ query: trimmed, results: res });
        })
        .catch(() => {
          if (!cancelled) setSearchState({ query: trimmed, results: EMPTY_RESULTS });
        });
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchOpen, trimmed, searchMedia]);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchQuery('');
  }, [setSearchOpen, setSearchQuery]);

  const handleOpenVideo = useCallback(
    (video: VideoItem) => {
      closeSearch();
      router.push({ pathname: '/player/[id]', params: { id: encodeURIComponent(video.id) } });
    },
    [closeSearch]
  );

  const handlePlayTrack = useCallback(
    (track: TrackItem) => {
      playTrack(track.id, track);
      closeSearch();
    },
    [playTrack, closeSearch]
  );

  const handleOpenPhoto = useCallback(
    (photo: PhotoItem) => {
      closeSearch();
      router.push({ pathname: '/photo/[id]', params: { id: encodeURIComponent(photo.id) } });
    },
    [closeSearch]
  );

  if (!searchOpen || !trimmed) {
    return null;
  }

  const visibleVideos = results.videos.slice(0, MAX_PER_SECTION);
  const visibleTracks = results.tracks.slice(0, MAX_PER_SECTION);
  const visiblePhotos = results.photos.slice(0, MAX_PER_SECTION);
  const totalMatches =
    visibleVideos.length + visibleTracks.length + visiblePhotos.length;

  return (
    <View style={[styles.overlay, { backgroundColor: theme.surface }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          !isSearching && totalMatches === 0 && styles.emptyGrow,
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}>
        {visibleVideos.length > 0 && (
          <Section title={strings.search.videosSection}>
            <Card padded={false} variant="elevated">
              {visibleVideos.map((video, idx) => (
                <Pressable
                  key={video.id}
                  onPress={() => handleOpenVideo(video)}
                  style={({ pressed }) => [
                    styles.row,
                    idx < visibleVideos.length - 1 && {
                      borderBottomColor: theme.outlineVariant,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                    },
                    pressed && { backgroundColor: theme.surfaceContainerHigh },
                  ]}>
                  <View
                    style={[
                      styles.iconTile,
                      { backgroundColor: theme.surfaceContainerHigh },
                    ]}>
                    {video.image ? (
                      <MediaImage source={video.image} recyclingKey={video.id} style={styles.thumb} />
                    ) : (
                      <SymbolView
                        name={{ ios: 'film', android: 'movie', web: 'movie' }}
                        size={18}
                        tintColor={theme.primary}
                      />
                    )}
                  </View>
                  <View style={styles.meta}>
                    <ThemedText type="titleSm" numberOfLines={1}>
                      {video.title}
                    </ThemedText>
                    <ThemedText type="monoSm" themeColor="onSurfaceVariant" numberOfLines={1}>
                      {video.format} • {video.folder} • {video.duration}
                    </ThemedText>
                  </View>
                  <SymbolView
                    name={{ ios: 'play.circle.fill', android: 'play_circle', web: 'play_circle' }}
                    size={22}
                    tintColor={theme.primary}
                  />
                </Pressable>
              ))}
            </Card>
          </Section>
        )}

        {visibleTracks.length > 0 && (
          <Section title={strings.search.musicSection}>
            <Card padded={false} variant="elevated">
              {visibleTracks.map((track, idx) => {
                const isActive = currentTrack?.id === track.id;
                return (
                  <Pressable
                    key={track.id}
                    onPress={() => handlePlayTrack(track)}
                    style={({ pressed }) => [
                      styles.row,
                      isActive && { backgroundColor: theme.secondaryContainer },
                      idx < visibleTracks.length - 1 && {
                        borderBottomColor: theme.outlineVariant,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                      },
                      pressed && !isActive && { backgroundColor: theme.surfaceContainerHigh },
                    ]}>
                    <View
                      style={[
                        styles.iconTile,
                        { backgroundColor: theme.surfaceContainerHigh },
                      ]}>
                      <SymbolView
                        name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }}
                        size={18}
                        tintColor={theme.primary}
                      />
                    </View>
                    <View style={styles.meta}>
                      <ThemedText type="titleSm" numberOfLines={1}>
                        {track.title}
                      </ThemedText>
                      <ThemedText type="monoSm" themeColor="onSurfaceVariant" numberOfLines={1}>
                        {track.artist} • {track.format} • {track.duration}
                      </ThemedText>
                    </View>
                    <SymbolView
                      name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                      size={18}
                      tintColor={theme.primary}
                    />
                  </Pressable>
                );
              })}
            </Card>
          </Section>
        )}

        {visiblePhotos.length > 0 && (
          <Section title={strings.search.photosSection}>
            <Card padded={false} variant="elevated">
              {visiblePhotos.map((photo, idx) => (
                <Pressable
                  key={photo.id}
                  onPress={() => handleOpenPhoto(photo)}
                  style={({ pressed }) => [
                    styles.row,
                    idx < visiblePhotos.length - 1 && {
                      borderBottomColor: theme.outlineVariant,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                    },
                    pressed && { backgroundColor: theme.surfaceContainerHigh },
                  ]}>
                  <MediaImage source={photo.image} recyclingKey={photo.id} style={styles.iconTile} />
                  <View style={styles.meta}>
                    <ThemedText type="titleSm" numberOfLines={1}>
                      {photo.title}
                    </ThemedText>
                    <ThemedText type="monoSm" themeColor="onSurfaceVariant" numberOfLines={1}>
                      {photo.folder}
                    </ThemedText>
                  </View>
                </Pressable>
              ))}
            </Card>
          </Section>
        )}

        {!isSearching && totalMatches === 0 && (
          <EmptyState
            centered
            icon={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            title={strings.search.noResultsTitle}
            message={formatString(strings.search.noResults, { query: trimmed })}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 20,
  },
  content: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterLg,
    paddingBottom: Spacing.gutterXl * 2,
    gap: Spacing.gutterXl,
  },
  emptyGrow: {
    flexGrow: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: Spacing.gutterMd,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  meta: {
    flex: 1,
    gap: 2,
  },
});
