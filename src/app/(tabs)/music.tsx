import { useCallback, useMemo } from 'react';
import { FlatList, Platform, StyleSheet, View } from 'react-native';

import { TrackRow } from '@/components/media/music-cards';
import { Button, EmptyState, ScreenHeader } from '@/components/ui';
import { Spacing } from '@/constants/theme';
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
  const { tracks, isScanning, permissionStatus, requestOrOpenAccess } = useMediaLibrary();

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
      </View>
    ),
    [strings.music.title, strings.music.shuffleAll, tracks.length, shuffleTrack]
  );

  const renderEmpty = useCallback(
    () => (
      <View style={styles.emptyWrap}>
        {tracks.length === 0 ? (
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
        )}
      </View>
    ),
    [tracks.length, isScanning, strings, permissionStatus, handleAllowAccess]
  );

  const renderTrack = useCallback(
    ({ item, index }: { item: TrackItem; index: number }) => (
      <TrackRow
        track={item}
        active={item.id === currentTrack?.id}
        showDivider={index < filteredTracks.length - 1}
        onPress={playTrack}
      />
    ),
    [filteredTracks.length, currentTrack?.id, playTrack]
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
    paddingTop: Spacing.gutterLg,
    paddingBottom: Spacing.gutterXl,
  },
  emptyListGrow: {
    flexGrow: 1,
  },
  emptyWrap: {
    flex: 1,
    paddingHorizontal: Spacing.pageMargin,
  },
  headerContent: {
    paddingHorizontal: Spacing.pageMargin,
    marginBottom: Spacing.gutterMd,
  },
});
