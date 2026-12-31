import { Image } from 'expo-image';
import { NavigationBar } from 'expo-navigation-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import { useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import type { PhotoItem } from '@/types/media';

const photoKeyExtractor = (item: PhotoItem) => item.id;

export default function PhotoViewerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const strings = useStrings();
  const { photos } = useMediaLibrary();

  const decodedId = id ? decodeURIComponent(id) : '';
  const initialIndex = useMemo(() => {
    const idx = photos.findIndex((p) => p.id === decodedId);
    return idx >= 0 ? idx : 0;
  }, [photos, decodedId]);

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const photo = photos[currentIndex] ?? photos[0] ?? null;

  const getItemLayout = useCallback(
    (_data: ArrayLike<PhotoItem> | null | undefined, index: number) => ({
      length: width,
      offset: width * index,
      index,
    }),
    [width]
  );

  const handleMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width <= 0) return;
      const nextIndex = Math.round(e.nativeEvent.contentOffset.x / width);
      const clamped = Math.max(0, Math.min(photos.length - 1, nextIndex));
      setCurrentIndex(clamped);
    },
    [width, photos.length]
  );

  const renderPhoto = useCallback(
    ({ item }: { item: PhotoItem }) => (
      <View style={[styles.slide, { width, height }]}>
        <Image
          source={item.image}
          contentFit="contain"
          cachePolicy="memory"
          transition={0}
          recyclingKey={item.id}
          style={styles.image}
        />
      </View>
    ),
    [width, height]
  );

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  if (!photo) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <NavigationBar style="dark" />
        <Pressable onPress={handleBack} style={styles.center}>
          <ThemedText type="titleMd" style={styles.lightText}>
            {strings.player.notFound}
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <NavigationBar style="dark" />

      <FlatList
        data={photos}
        keyExtractor={photoKeyExtractor}
        renderItem={renderPhoto}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={initialIndex}
        getItemLayout={getItemLayout}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
        bounces={false}
      />

      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.common.back}
          onPress={handleBack}
          style={({ pressed }) => [styles.circleBtn, pressed && styles.circlePressed]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={20}
            tintColor="#F7F3EE"
          />
        </Pressable>

        <ThemedText type="titleMd" style={[styles.lightText, styles.title]} numberOfLines={1}>
          {photo.title}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: 14,
    gap: Spacing.gutterMd,
    backgroundColor: 'rgba(18, 16, 14, 0.55)',
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circlePressed: {
    opacity: 0.75,
  },
  title: {
    flex: 1,
  },
  lightText: {
    color: '#F7F3EE',
  },
});
