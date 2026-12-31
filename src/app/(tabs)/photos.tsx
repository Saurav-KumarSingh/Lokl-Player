import { router } from 'expo-router';
import { memo, useCallback, useMemo } from 'react';
import {
  Platform,
  Pressable,
  SectionList,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { MediaImage } from '@/components/media/media-image';
import { ThemedText } from '@/components/themed-text';
import { Button, EmptyState, ScreenHeader } from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { useSearch, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { useTheme } from '@/hooks/use-theme';
import { groupPhotosByMonth, type PhotoItem } from '@/types/media';

const COLUMNS = 3;
const GRID_GAP = 10;

const rowKeyExtractor = (row: PhotoItem[], idx: number) => row[0]?.id ?? `row-${idx}`;

const PhotoTile = memo(function PhotoTile({
  photo,
  size,
  onOpen,
}: {
  photo: PhotoItem;
  size: number;
  onOpen: (photo: PhotoItem) => void;
}) {
  return (
    <Pressable
      onPress={() => onOpen(photo)}
      style={({ pressed }) => [
        styles.tileWrap,
        { width: size, height: size },
        pressed && { opacity: 0.85 },
      ]}>
      <MediaImage source={photo.image} recyclingKey={photo.id} style={styles.tile} />
    </Pressable>
  );
});

type PhotoRowSection = {
  title: string;
  data: PhotoItem[][];
};

function chunkIntoRows(items: PhotoItem[], size: number): PhotoItem[][] {
  const rows: PhotoItem[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export default function PhotosScreen() {
  const { width } = useWindowDimensions();
  const theme = useTheme();
  const strings = useStrings();
  const { searchQuery } = useSearch();
  const { photos, photoGroups, isScanning, permissionStatus, requestOrOpenAccess } =
    useMediaLibrary();

  const tileSize = Math.max(80, Math.floor((width - Spacing.pageMargin * 2 - GRID_GAP * 2) / COLUMNS));

  const sections = useMemo<PhotoRowSection[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const groups = !q
      ? photoGroups
      : groupPhotosByMonth(
          photos.filter(
            (p) =>
              p.title.toLowerCase().includes(q) ||
              p.filename.toLowerCase().includes(q) ||
              p.folder.toLowerCase().includes(q)
          )
        );
    return groups.map((group) => ({
      title: group.month,
      data: chunkIntoRows(group.photos, COLUMNS),
    }));
  }, [photos, photoGroups, searchQuery]);

  const handleOpenPhoto = useCallback((photo: PhotoItem) => {
    router.push({ pathname: '/photo/[id]', params: { id: encodeURIComponent(photo.id) } });
  }, []);

  const handleSlideshow = useCallback(() => {
    const first = photos[0];
    if (first) handleOpenPhoto(first);
  }, [photos, handleOpenPhoto]);

  const handleAllowAccess = useCallback(() => {
    requestOrOpenAccess().catch(() => {});
  }, [requestOrOpenAccess]);

  const renderHeader = useCallback(
    () => (
      <View style={styles.headerContent}>
        <ScreenHeader
          title={strings.photos.title}
          action={
            photos.length > 0 ? (
              <Button
                label={strings.photos.slideshow}
                size="sm"
                variant="tonal"
                icon={{ ios: 'play.rectangle', android: 'slideshow', web: 'slideshow' }}
                onPress={handleSlideshow}
              />
            ) : undefined
          }
        />
      </View>
    ),
    [strings, handleSlideshow, photos.length]
  );

  const renderEmpty = useCallback(
    () =>
      photos.length === 0 ? (
        <EmptyState
          centered
          loading={isScanning}
          icon={{ ios: 'photo.on.rectangle', android: 'photo_library', web: 'photo_library' }}
          title={isScanning ? strings.common.scanning : strings.photos.emptyTitle}
          message={
            isScanning
              ? strings.photos.emptyScanning
              : permissionStatus === 'denied'
                ? strings.photos.emptyNoAccess
                : strings.photos.emptyNoneFound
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
          message={strings.photos.emptySearch}
        />
      ),
    [photos.length, isScanning, strings, permissionStatus, handleAllowAccess]
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: PhotoRowSection }) => (
      <View style={styles.sectionHeader}>
        <ThemedText type="titleLg">{section.title}</ThemedText>
      </View>
    ),
    []
  );

  const renderRow = useCallback(
    ({ item: row }: { item: PhotoItem[] }) => (
      <View style={styles.row}>
        {row.map((photo) => (
          <PhotoTile key={photo.id} photo={photo} size={tileSize} onOpen={handleOpenPhoto} />
        ))}
      </View>
    ),
    [tileSize, handleOpenPhoto]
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
  },
  emptyListGrow: {
    flexGrow: 1,
  },
  headerContent: {
    gap: Spacing.gutterXl,
    marginBottom: Spacing.gutterSm,
  },
  sectionHeader: {
    paddingTop: Spacing.gutterLg,
    paddingBottom: Spacing.gutterSm,
  },
  row: {
    flexDirection: 'row',
    gap: GRID_GAP,
    marginBottom: GRID_GAP,
  },
  tileWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  tile: {
    width: '100%',
    height: '100%',
  },
});
