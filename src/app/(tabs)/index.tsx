import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { VideoCard, VideoHeroCard } from '@/components/media/video-card';
import { Button, Chip, EmptyState, ScreenHeader, Section } from '@/components/ui';
import { formatString } from '@/config';
import { Spacing } from '@/constants/theme';
import { useSearch, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration, type VideoItem } from '@/types/media';

type FormatFilter = 'ALL' | 'MP4' | 'MKV' | 'MOV' | 'AVI' | 'WEBM';
const FORMAT_FILTERS: readonly FormatFilter[] = ['ALL', 'MP4', 'MKV', 'MOV', 'AVI', 'WEBM'];
const GRID_GAP = Spacing.gutterMd;
const videoKeyExtractor = (item: VideoItem) => item.id;

export default function VideoScreen() {
  const { width } = useWindowDimensions();
  const theme = useTheme();
  const strings = useStrings();
  const { searchQuery } = useSearch();
  const { videos, continueWatching, isScanning, permissionStatus, requestOrOpenAccess } =
    useMediaLibrary();

  const [showFilters, setShowFilters] = useState(false);
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('ALL');

  const cardWidth = Math.max(120, Math.floor((width - Spacing.pageMargin * 2 - GRID_GAP) / 2));

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos.filter((video) => {
      const matchesFormat = formatFilter === 'ALL' || video.format === formatFilter;
      const matchesQuery =
        !q ||
        video.title.toLowerCase().includes(q) ||
        video.filename.toLowerCase().includes(q) ||
        video.folder.toLowerCase().includes(q) ||
        video.format.toLowerCase().includes(q);
      return matchesFormat && matchesQuery;
    });
  }, [videos, formatFilter, searchQuery]);

  const handleToggleFilters = useCallback(() => setShowFilters((v) => !v), []);

  const handleOpenVideo = useCallback((video: VideoItem) => {
    router.push({ pathname: '/player/[id]', params: { id: encodeURIComponent(video.id) } });
  }, []);

  const handleAllowAccess = useCallback(() => {
    requestOrOpenAccess().catch(() => {});
  }, [requestOrOpenAccess]);

  const continueProgress =
    continueWatching && continueWatching.durationMs > 0
      ? Math.min(1, continueWatching.lastPositionMs / continueWatching.durationMs)
      : 0;
  const continueRemaining = continueWatching
    ? continueWatching.durationMs > continueWatching.lastPositionMs
      ? formatString(strings.video.remainingLeft, {
          time: formatDuration(continueWatching.durationMs - continueWatching.lastPositionMs),
        })
      : formatDuration(continueWatching.lastPositionMs)
    : '';

  const renderHeader = useCallback(
    () => (
      <View style={styles.headerContent}>
        <ScreenHeader title={strings.video.title} />

        {continueWatching && (
          <Section title={strings.video.continueWatching}>
            <VideoHeroCard
              title={continueWatching.title}
              remaining={continueRemaining}
              progress={continueProgress}
              image={continueWatching.image}
              videoUri={continueWatching.uri}
              durationMs={continueWatching.durationMs}
              format={continueWatching.format}
              onResume={() => handleOpenVideo(continueWatching)}
            />
          </Section>
        )}

        <Section
          title={strings.video.onThisDevice}
          action={
            <Chip
              label={strings.common.filter}
              icon={{ ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }}
              selected={showFilters || formatFilter !== 'ALL'}
              onPress={handleToggleFilters}
            />
          }>
          {showFilters && (
            <View style={styles.filterRow}>
              {FORMAT_FILTERS.map((fmt) => (
                <Chip
                  key={fmt}
                  label={fmt === 'ALL' ? strings.common.all : fmt}
                  selected={formatFilter === fmt}
                  onPress={() => setFormatFilter(fmt)}
                />
              ))}
            </View>
          )}
        </Section>
      </View>
    ),
    [
      strings,
      continueWatching,
      continueRemaining,
      continueProgress,
      handleOpenVideo,
      showFilters,
      formatFilter,
      handleToggleFilters,
    ]
  );

  const renderEmpty = useCallback(
    () =>
      videos.length === 0 ? (
        <EmptyState
          centered
          loading={isScanning}
          icon={{ ios: 'film', android: 'movie', web: 'movie' }}
          title={isScanning ? strings.common.scanning : strings.video.emptyTitle}
          message={
            isScanning
              ? strings.video.emptyScanning
              : permissionStatus === 'denied'
                ? strings.video.emptyNoAccess
                : strings.video.emptyNoneFound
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
          icon={{ ios: 'line.3.horizontal.decrease.circle', android: 'filter_list', web: 'filter_list' }}
          message={strings.video.emptyFiltered}
        />
      ),
    [videos.length, isScanning, strings, permissionStatus, handleAllowAccess]
  );

  const renderItem = useCallback(
    ({ item }: { item: VideoItem }) => (
      <VideoCard video={item} width={cardWidth} onPress={handleOpenVideo} />
    ),
    [cardWidth, handleOpenVideo]
  );

  return (
    <FlatList
      style={[styles.screen, { backgroundColor: theme.surface }]}
      contentContainerStyle={[
        styles.listContent,
        filteredVideos.length === 0 && styles.emptyListGrow,
      ]}
      columnWrapperStyle={styles.row}
      data={filteredVideos}
      numColumns={2}
      keyExtractor={videoKeyExtractor}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={renderEmpty}
      renderItem={renderItem}
      initialNumToRender={8}
      maxToRenderPerBatch={8}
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
    gap: GRID_GAP,
  },
  emptyListGrow: {
    flexGrow: 1,
  },
  headerContent: {
    gap: Spacing.gutterXl,
    marginBottom: Spacing.gutterXs,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.gutterSm,
    paddingVertical: Spacing.gutterXs,
  },
  row: {
    gap: GRID_GAP,
  },
});
