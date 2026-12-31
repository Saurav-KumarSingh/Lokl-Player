import { Image } from 'expo-image';
import { NavigationBar } from 'expo-navigation-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import { useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';

export default function PhotoViewerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const strings = useStrings();
  const { photos } = useMediaLibrary();

  const decodedId = id ? decodeURIComponent(id) : '';
  const initialIndex = useMemo(() => {
    const idx = photos.findIndex((p) => p.id === decodedId);
    return idx >= 0 ? idx : 0;
  }, [photos, decodedId]);

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const photo = photos[currentIndex] ?? photos[0] ?? null;

  if (!photo) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <NavigationBar style="dark" />
        <Pressable onPress={() => router.back()} style={styles.center}>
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

      <Image
        source={photo.image}
        contentFit="contain"
        cachePolicy="memory-disk"
        transition={0}
        recyclingKey={photo.id}
        style={styles.image}
      />

      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.common.back}
          onPress={() => router.back()}
          style={({ pressed }) => [styles.circleBtn, pressed && { opacity: 0.75 }]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={20}
            tintColor="#F7F3EE"
          />
        </Pressable>

        <View style={styles.meta}>
          <ThemedText type="titleMd" style={styles.lightText} numberOfLines={1}>
            {photo.title}
          </ThemedText>
          <ThemedText type="monoSm" style={styles.subtleText} numberOfLines={1}>
            {photo.folder} • {currentIndex + 1} / {photos.length}
          </ThemedText>
        </View>
      </View>

      {photos.length > 1 && (
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length)}
            style={({ pressed }) => [styles.circleBtn, pressed && { opacity: 0.75 }]}>
            <SymbolView
              name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
              size={22}
              tintColor="#F7F3EE"
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setCurrentIndex((prev) => (prev + 1) % photos.length)}
            style={({ pressed }) => [styles.circleBtn, pressed && { opacity: 0.75 }]}>
            <SymbolView
              name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
              size={22}
              tintColor="#F7F3EE"
            />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  image: {
    flex: 1,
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
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: 12,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  lightText: {
    color: '#F7F3EE',
  },
  subtleText: {
    color: 'rgba(247, 243, 238, 0.72)',
  },
});
