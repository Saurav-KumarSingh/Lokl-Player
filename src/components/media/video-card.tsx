import type { ImageSource } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MediaImage } from '@/components/media/media-image';
import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { useStrings } from '@/context/app-context';
import type { VideoItem } from '@/data/mock-media';
import { useTheme } from '@/hooks/use-theme';

type VideoHeroCardProps = {
  title: string;
  meta: string;
  remaining: string;
  progress: number;
  image: ImageSource;
  onResume: () => void;
};

export const VideoHeroCard = memo(function VideoHeroCard({
  title,
  meta,
  remaining,
  progress,
  image,
  onResume,
}: VideoHeroCardProps) {
  const theme = useTheme();
  const strings = useStrings();

  return (
    <Card padded={false} variant="elevated" style={styles.heroCard}>
      <View style={styles.heroMedia}>
        <MediaImage source={image} style={styles.fill} />

        <View style={styles.heroProgressTrack}>
          <View
            style={[
              styles.heroProgressFill,
              {
                width: `${Math.round(progress * 100)}%`,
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

      <View style={styles.heroFooter}>
        <View style={styles.heroMeta}>
          <ThemedText type="titleLg" numberOfLines={1}>
            {title}
          </ThemedText>
          <ThemedText type="bodySm" themeColor="onSurfaceVariant" numberOfLines={1}>
            {meta}
          </ThemedText>
        </View>

        <Button
          label={strings.common.resume}
          size="sm"
          variant="primary"
          icon={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
          onPress={onResume}
        />
      </View>
    </Card>
  );
});

type VideoCardProps = {
  video: VideoItem;
  width: number;
  onPress: () => void;
};

export const VideoCard = memo(function VideoCard({ video, width, onPress }: VideoCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{ width }, pressed && { opacity: 0.88 }]}>
      <Card padded={false} variant="elevated" style={styles.videoCard}>
        <View style={styles.thumbWrap}>
          <MediaImage source={video.image} style={styles.fill} />
          <View style={styles.durationBadge}>
            <ThemedText type="monoSm" style={styles.badgeText}>
              {video.duration}
            </ThemedText>
          </View>
        </View>

        <View style={styles.videoInfo}>
          <ThemedText type="titleSm" numberOfLines={1}>
            {video.title}
          </ThemedText>
          <ThemedText type="monoSm" themeColor="onSurfaceVariant" numberOfLines={1}>
            {video.format} • {video.size}
          </ThemedText>
        </View>
      </Card>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  heroCard: {
    padding: 12,
    gap: 12,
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
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterMd,
  },
  heroMeta: {
    flex: 1,
    gap: 2,
  },
  videoCard: {
    padding: 8,
    gap: 8,
  },
  thumbWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: Radii.md,
    overflow: 'hidden',
    position: 'relative',
  },
  videoInfo: {
    paddingHorizontal: 4,
    paddingBottom: 2,
    gap: 2,
  },
});
