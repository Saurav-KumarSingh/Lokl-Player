import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { VideoCard, VideoHeroCard } from '@/components/media/video-card';
import { Chip, EmptyState, Screen, ScreenHeader, Section } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useSearch, useStrings } from '@/context/app-context';
import { CONTINUE_WATCHING, VIDEOS, type VideoItem } from '@/data/mock-media';

type FormatFilter = 'ALL' | VideoItem['format'];
const FORMAT_FILTERS: readonly FormatFilter[] = ['ALL', 'MP4', 'MKV', 'MOV'];
const GRID_GAP = Spacing.gutterMd;

export default function VideoScreen() {
  const { width } = useWindowDimensions();
  const strings = useStrings();
  const { searchQuery } = useSearch();
  const [showFilters, setShowFilters] = useState(false);
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('ALL');

  const cardWidth = Math.max(120, Math.floor((width - Spacing.pageMargin * 2 - GRID_GAP) / 2));

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return VIDEOS.filter((video) => {
      const matchesFormat = formatFilter === 'ALL' || video.format === formatFilter;
      const matchesQuery =
        !q || video.title.toLowerCase().includes(q) || video.format.toLowerCase().includes(q);
      return matchesFormat && matchesQuery;
    });
  }, [formatFilter, searchQuery]);

  const handleToggleFilters = useCallback(() => setShowFilters((v) => !v), []);
  const handlePlayStub = useCallback(() => {}, []);

  return (
    <Screen searchable>
      <ScreenHeader title={strings.video.title} />

      <Section title={strings.video.continueWatching}>
        <VideoHeroCard
          title={CONTINUE_WATCHING.title}
          meta={CONTINUE_WATCHING.meta}
          remaining={CONTINUE_WATCHING.remaining}
          progress={CONTINUE_WATCHING.progress}
          image={CONTINUE_WATCHING.image}
          onResume={handlePlayStub}
        />
      </Section>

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

        {filteredVideos.length === 0 ? (
          <EmptyState message={strings.video.emptyFiltered} />
        ) : (
          <View style={styles.grid}>
            {filteredVideos.map((video) => (
              <VideoCard key={video.id} video={video} width={cardWidth} onPress={handlePlayStub} />
            ))}
          </View>
        )}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.gutterSm,
    paddingVertical: Spacing.gutterXs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
});
