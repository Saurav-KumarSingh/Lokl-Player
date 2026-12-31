import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Platform, SectionList, StyleSheet, useWindowDimensions, View } from 'react-native';

import { VideoCard, VideoHeroCard } from '@/components/media/video-card';
import { Button, EmptyState, MonthSectionHeader, ScreenHeader, Section } from '@/components/ui';
import { formatString } from '@/config';
import { Spacing } from '@/constants/theme';
import { useSearch, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { useTheme } from '@/hooks/use-theme';
import {
  chunkIntoRows,
  formatDuration,
  groupByMonth,
  type VideoItem,
} from '@/types/media';

const COLUMNS = 2;
const COL_GAP = Spacing.gutterMd;
const ROW_GAP = Spacing.gutterLg;
const rowKeyExtractor = (row: VideoItem[], idx: number) => row[0]?.id ?? `row-${idx}`;

type VideoRowSection = {
  title: string;
  data: VideoItem[][];
};

export default function VideoScreen() {
  const { width } = useWindowDimensions();
  const theme = useTheme();
  const strings = useStrings();
  const { searchQuery } = useSearch();
  const { videos, videoGroups, continueWatching, isScanning, permissionStatus, requestOrOpenAccess } =
    useMediaLibrary();

  const cardWidth = Math.max(120, Math.floor((width - Spacing.pageMargin * 2 - COL_GAP) / COLUMNS));

  const sections = useMemo<VideoRowSection[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const groups = !q
      ? videoGroups
      : groupByMonth(
          videos.filter(
            (video) =>
              video.title.toLowerCase().includes(q) ||
              video.filename.toLowerCase().includes(q) ||
              video.folder.toLowerCase().includes(q) ||
              video.format.toLowerCase().includes(q)
          )
        );
    return groups.map((group) => ({
      title: group.month,
      data: chunkIntoRows(group.items, COLUMNS),
    }));
  }, [videos, videoGroups, searchQuery]);

  const handleOpenVideo = useCallback((video: VideoItem) => {
    router.push({ pathname: '/player/[id]', params: { id: encodeURIComponent(video.id) } });
  }, []);

  const handleResumeContinue = useCallback(() => {
    if (continueWatching) handleOpenVideo(continueWatching);
  }, [continueWatching, handleOpenVideo]);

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

        {!searchQuery.trim() && continueWatching && (
          <Section title={strings.video.continueWatching}>
            <VideoHeroCard
              title={continueWatching.title}
              remaining={continueRemaining}
              progress={continueProgress}
              image={continueWatching.image}
              videoUri={continueWatching.uri}
              durationMs={continueWatching.durationMs}
              format={continueWatching.format}
              onResume={handleResumeContinue}
            />
          </Section>
        )}
      </View>
    ),
    [
      strings.video.title,
      strings.video.continueWatching,
      searchQuery,
      continueWatching,
      continueRemaining,
      continueProgress,
      handleResumeContinue,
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
          icon={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          message={strings.video.emptyFiltered}
        />
      ),
    [videos.length, isScanning, strings, permissionStatus, handleAllowAccess]
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: VideoRowSection }) => (
      <MonthSectionHeader title={section.title} />
    ),
    []
  );

  const renderRow = useCallback(
    ({ item: row }: { item: VideoItem[] }) => (
      <View style={styles.row}>
        {row.map((video) => (
          <VideoCard key={video.id} video={video} width={cardWidth} onPress={handleOpenVideo} />
        ))}
      </View>
    ),
    [cardWidth, handleOpenVideo]
  );

  return (
    <SectionList
      style={[styles.screen, { backgroundColor: theme.surface }]}
      contentContainerStyle={[
        styles.listContent,
        sections.length === 0 && styles.emptyListGrow,
      ]}
      sections={sections}
      keyExtractor={rowKeyExtractor}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={renderEmpty}
      renderSectionHeader={renderSectionHeader}
      renderItem={renderRow}
      stickySectionHeadersEnabled={false}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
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
    marginBottom: Spacing.gutterXs,
  },
  row: {
    flexDirection: 'row',
    gap: COL_GAP,
    marginBottom: ROW_GAP,
  },
});
