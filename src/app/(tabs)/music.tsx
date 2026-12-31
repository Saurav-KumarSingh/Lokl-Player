import { useCallback, useMemo } from 'react';
import { FlatList, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { AlbumCard, TrackRow } from '@/components/media/music-cards';
import { Button, EmptyState, ScreenHeader, Section } from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { usePlayback, useSearch, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { useTheme } from '@/hooks/use-theme';
import type { TrackItem } from '@/types/media';

const TRACK_ROW_HEIGHT = 64;
const trackKeyExtractor = (item: TrackItem) => item.id;
const trackItemLayout = (_data: ArrayLike<TrackItem> | null | undefined, index: number) => ({
  length: TRACK_ROW_HEIGHT,
  offset: TRACK_ROW_HEIGHT * index,
  index,
});

export default function MusicScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const { currentTrack, playTrack, shuffleTrack } = usePlayback();
  const { searchQuery } = useSearch();
  const { tracks, albums, isScanning, permissionStatus, requestOrOpenAccess } =
    useMediaLibrary();

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.folder.toLowerCase().includes(q) ||
        t.format.toLowerCase().includes(q)
    );
  }, [tracks, searchQuery]);

  const handleAllowAccess = useCallback(() => {
    requestOrOpenAccess().catch(() => {});
  }, [requestOrOpenAccess]);

  const renderHeader = useCallback(
    () => (
      <View style={styles.headerContent}>
        <ScreenHeader
          title={strings.music.title}
          action={
            tracks.length > 0 ? (
              <Button
                label={strings.music.shuffleAll}
                size="sm"
                variant="primary"
                icon={{ ios: 'shuffle', android: 'shuffle', web: 'shuffle' }}
                onPress={shuffleTrack}
              />
            ) : undefined
          }
        />

        {tracks.length > 0 && (
          <>
            {albums.length > 0 && (
              <Section title={strings.music.recentAlbums}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.albumRow}>
                  {albums.slice(0, 10).map((album) => (
                    <View key={album.id} style={styles.albumItem}>
                      <AlbumCard
                        album={album}
                        onPress={() => {
                          if (album.leadTrackId) playTrack(album.leadTrackId);
                        }}
                      />
                    </View>
                  ))}
                </ScrollView>
              </Section>
            )}

            <Section title={strings.music.tracks}>
              <View />
            </Section>
          </>
        )}
      </View>
    ),
    [strings, tracks.length, shuffleTrack, albums, playTrack]
  );

  const renderEmpty = useCallback(
    () =>
      tracks.length === 0 ? (
        <EmptyState
          centered
          loading={isScanning}
          icon={{ ios: 'music.note', android: 'music_note', web: 'music_note' }}
          title={isScanning ? strings.common.scanning : strings.music.emptyTitle}
          message={
            isScanning
              ? strings.music.emptyScanning
              : permissionStatus === 'denied'
                ? strings.music.emptyNoAccess
                : strings.music.emptyNoneFound
          }
          action={
            !isScanning && permissionStatus === 'denied' ? (
              <Button
                label={strings.common.allowAccess}
                size="sm"
                variant="primary"
                onPress={handleAllowAccess}
              />
            ) : undefined
          }
        />
      ) : (
        <EmptyState
          centered
          icon={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          message={strings.music.emptySearch}
        />
      ),
    [tracks.length, isScanning, strings, permissionStatus, handleAllowAccess]
  );

  const renderTrack = useCallback(
    ({ item, index }: { item: TrackItem; index: number }) => {
      const isFirst = index === 0;
      const isLast = index === filteredTracks.length - 1;
      return (
        <View
          style={[
            styles.rowShell,
            {
              backgroundColor: theme.surfaceContainerLowest,
              borderColor: theme.outlineVariant,
              borderLeftWidth: StyleSheet.hairlineWidth,
              borderRightWidth: StyleSheet.hairlineWidth,
              borderTopWidth: isFirst ? StyleSheet.hairlineWidth : 0,
              borderBottomWidth: isLast ? StyleSheet.hairlineWidth : 0,
              borderTopLeftRadius: isFirst ? Radii.lg : 0,
              borderTopRightRadius: isFirst ? Radii.lg : 0,
              borderBottomLeftRadius: isLast ? Radii.lg : 0,
              borderBottomRightRadius: isLast ? Radii.lg : 0,
            },
          ]}>
          <TrackRow
            track={item}
            active={item.id === currentTrack?.id}
            showDivider={!isLast}
            onPress={playTrack}
          />
        </View>
      );
    },
    [
      filteredTracks.length,
      theme.surfaceContainerLowest,
      theme.outlineVariant,
      currentTrack?.id,
      playTrack,
    ]
  );

  return (
    <FlatList
      style={[styles.screen, { backgroundColor: theme.surface }]}
      contentContainerStyle={[
        styles.listContent,
        filteredTracks.length === 0 && styles.emptyListGrow,
      ]}
      data={filteredTracks}
      keyExtractor={trackKeyExtractor}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={renderEmpty}
      renderItem={renderTrack}
      getItemLayout={trackItemLayout}
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={5}
      removeClippedSubviews={Platform.OS === 'android'}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterLg,
    paddingBottom: Spacing.gutterXl,
  },
  emptyListGrow: {
    flexGrow: 1,
  },
  headerContent: {
    gap: Spacing.gutterXl,
    marginBottom: Spacing.gutterSm,
  },
  albumRow: {
    gap: Spacing.gutterMd,
    paddingRight: Spacing.gutterSm,
  },
  albumItem: {
    width: 156,
  },
  rowShell: {
    overflow: 'hidden',
  },
});
