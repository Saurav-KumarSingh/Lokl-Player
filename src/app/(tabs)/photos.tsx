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
import { Button, EmptyState, MonthSectionHeader, ScreenHeader } from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { useTheme } from '@/hooks/use-theme';
import { chunkIntoRows, type PhotoItem } from '@/types/media';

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
        pressed && styles.tilePressed,
      ]}>
      <MediaImage source={photo.image} recyclingKey={photo.id} style={styles.tile} />
    </Pressable>
  );
});

type PhotoRowSection = {
  title: string;
  data: PhotoItem[][];
};

export default function PhotosScreen() {
  const { width } = useWindowDimensions();
  const theme = useTheme();
  const strings = useStrings();
  const { photoGroups, isScanning, permissionStatus, requestOrOpenAccess } =
    useMediaLibrary();

  const tileSize = Math.max(80, Math.floor((width - Spacing.pageMargin * 2 - GRID_GAP * 2) / COLUMNS));

  const sections = useMemo<PhotoRowSection[]>(
    () =>
      photoGroups.map((group) => ({
        title: group.month,
        data: chunkIntoRows(group.items, COLUMNS),
      })),
    [photoGroups]
  );

  const handleOpenPhoto = useCallback((photo: PhotoItem) => {
    router.push({ pathname: '/photo/[id]', params: { id: encodeURIComponent(photo.id) } });
  }, []);

  const handleAllowAccess = useCallback(() => {
    requestOrOpenAccess().catch(() => {});
  }, [requestOrOpenAccess]);

  const renderHeader = useCallback(
    () => (
      <View style={styles.headerContent}>
        <ScreenHeader title={strings.photos.title} />
      </View>
    ),
    [strings.photos.title]
  );

  const renderEmpty = useCallback(
    () => (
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
    ),
    [isScanning, strings, permissionStatus, handleAllowAccess]
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: PhotoRowSection }) => (
      <MonthSectionHeader title={section.title} />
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
    marginBottom: Spacing.gutterXs,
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
  tilePressed: {
    opacity: 0.85,
  },
  tile: {
    width: '100%',
    height: '100%',
  },
});
