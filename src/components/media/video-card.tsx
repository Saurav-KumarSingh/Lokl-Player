import { Image, type ImageSource } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import type { VideoThumbnail } from 'expo-video';
import { memo, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  getCachedVideoThumbnail,
  requestVideoThumbnail,
} from '@/services/video-thumbnails';
import type { VideoItem } from '@/types/media';

function useVideoPreview(
  uri: string | undefined,
  durationMs: number,
  staticSource: ImageSource | null,
  preferredTimeSec?: number
): VideoThumbnail | ImageSource | null {
  const timeSec =
    preferredTimeSec !== undefined
      ? Math.max(0, Math.floor(preferredTimeSec))
      : durationMs > 4000
        ? 1
        : 0;
  const key = !staticSource && uri ? `${uri}@${timeSec}` : '';
  const cached = !staticSource && uri ? getCachedVideoThumbnail(uri, timeSec) : undefined;

  const [loaded, setLoaded] = useState<{ key: string; thumb: VideoThumbnail | null }>({
    key: '',
    thumb: null,
  });

  useEffect(() => {
    if (staticSource || !uri || cached !== undefined) return;

    let active = true;
    const req = requestVideoThumbnail(uri, timeSec);
    req.promise.then((result) => {
      if (active) setLoaded({ key, thumb: result });
    });

    return () => {
      active = false;
      req.cancel();
    };
  }, [uri, timeSec, key, staticSource, cached]);

  if (staticSource) return staticSource;
  if (cached !== undefined) return cached;
  return loaded.key === key ? loaded.thumb : null;
}

function VideoThumbnailSurface({
  source,
  videoUri,
  durationMs = 0,
  preferredTimeSec,
  format,
  recyclingKey,
}: {
  source: ImageSource | null;
  videoUri?: string;
  durationMs?: number;
  preferredTimeSec?: number;
  format?: string;
  recyclingKey?: string;
}) {
  const theme = useTheme();
  const preview = useVideoPreview(videoUri, durationMs, source, preferredTimeSec);

  if (preview) {
    return (
      <Image
        source={preview}
        contentFit="cover"
        cachePolicy="memory"
        recyclingKey={recyclingKey}
        transition={0}
        style={[styles.fill, { backgroundColor: theme.surfaceContainerHigh }]}
      />
    );
  }

  return (
    <View style={[styles.placeholder, { backgroundColor: theme.surfaceContainerHigh }]}>
      <SymbolView
        name={{ ios: 'film', android: 'movie', web: 'movie' }}
        size={26}
        tintColor={theme.onSurfaceVariant}
      />
      {format ? (
        <ThemedText type="monoSm" themeColor="onSurfaceVariant">
          {format}
        </ThemedText>
      ) : null}
    </View>
  );
}

type VideoHeroCardProps = {
  title: string;
  remaining: string;
  progress: number;
  image: ImageSource | null;
  videoUri?: string;
  durationMs?: number;
  format?: string;
  onResume: () => void;
};

export const VideoHeroCard = memo(function VideoHeroCard({
  title,
  remaining,
  progress,
  image,
  videoUri,
  durationMs,
  format,
  onResume,
}: VideoHeroCardProps) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onResume}
      style={({ pressed }) => [styles.heroCard, pressed && styles.heroPressed]}>
      <View style={styles.heroMedia}>
        <VideoThumbnailSurface
          source={image}
          videoUri={videoUri}
          durationMs={durationMs}
          format={format}
          recyclingKey={videoUri}
        />

        <View style={styles.heroProgressTrack}>
          <View
            style={[
              styles.heroProgressFill,
              {
                width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%`,
                backgroundColor: theme.sand,
              },
            ]}
          />
        </View>

        <View style={styles.remainingBadge}>
          <ThemedText type="monoSm" style={styles.badgeText}>
            {remaining}
          </ThemedText>
        </View>
      </View>

      <ThemedText type="titleLg" numberOfLines={1}>
        {title}
      </ThemedText>
    </Pressable>
  );
});

type VideoCardProps = {
  video: VideoItem;
  width: number;
  onPress: (video: VideoItem) => void;
};

export const VideoCard = memo(function VideoCard({ video, width, onPress }: VideoCardProps) {
  return (
    <Pressable
      onPress={() => onPress(video)}
      style={({ pressed }) => [{ width }, styles.videoCard, pressed && styles.cardPressed]}>
      <View style={styles.thumbWrap}>
        <VideoThumbnailSurface
          source={video.image}
          videoUri={video.uri}
          durationMs={video.durationMs}
          format={video.format}
          recyclingKey={video.id}
        />
        <View style={styles.durationBadge}>
          <ThemedText type="monoSm" style={styles.badgeText}>
            {video.duration}
          </ThemedText>
        </View>
      </View>

      <ThemedText type="titleSm" numberOfLines={1}>
        {video.title}
      </ThemedText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  heroCard: {
    gap: Spacing.gutterSm,
  },
  heroMedia: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: Radii.md,
    overflow: 'hidden',
    position: 'relative',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  heroProgressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
    backgroundColor: 'rgba(29, 25, 22, 0.45)',
  },
  heroProgressFill: {
    height: '100%',
  },
  remainingBadge: {
    position: 'absolute',
    right: 8,
    bottom: 10,
    backgroundColor: 'rgba(29, 25, 22, 0.8)',
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  durationBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    backgroundColor: 'rgba(29, 25, 22, 0.8)',
    borderRadius: Radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {
    color: '#F7F3EE',
    fontSize: 11,
  },
  videoCard: {
    gap: Spacing.gutterSm,
  },
  heroPressed: {
    opacity: 0.92,
  },
  cardPressed: {
    opacity: 0.88,
  },
  thumbWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: Radii.md,
    overflow: 'hidden',
    position: 'relative',
  },
});
