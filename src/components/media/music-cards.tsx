import { SymbolView } from 'expo-symbols';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MediaImage } from '@/components/media/media-image';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { formatString } from '@/config';
import { Radii, Spacing } from '@/constants/theme';
import { useStrings } from '@/context/app-context';
import type { AlbumItem, TrackItem } from '@/data/mock-media';
import { useTheme } from '@/hooks/use-theme';

type AlbumCardProps = {
  album: AlbumItem;
  onPress: () => void;
};

export const AlbumCard = memo(function AlbumCard({ album, onPress }: AlbumCardProps) {
  const strings = useStrings();

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.albumCol, pressed && { opacity: 0.88 }]}>
      <Card padded={false} variant="elevated" style={styles.albumCard}>
        <MediaImage source={album.image} style={styles.albumArt} />
        <View style={styles.albumInfo}>
          <ThemedText type="titleSm" numberOfLines={1}>
            {album.title}
          </ThemedText>
          <ThemedText type="bodySm" themeColor="onSurfaceVariant" numberOfLines={1}>
            {formatString(strings.music.albumMeta, {
              artist: album.artist,
              count: album.trackCount,
            })}
          </ThemedText>
        </View>
      </Card>
    </Pressable>
  );
});

type TrackRowProps = {
  track: TrackItem;
  active: boolean;
  showDivider: boolean;
  onPress: (trackId: string) => void;
};

export const TrackRow = memo(function TrackRow({
  track,
  active,
  showDivider,
  onPress,
}: TrackRowProps) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={() => onPress(track.id)}
      style={({ pressed }) => [
        styles.trackRow,
        active && { backgroundColor: theme.secondaryContainer },
        showDivider && {
          borderBottomColor: theme.outlineVariant,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
        pressed && !active && { backgroundColor: theme.surfaceContainerHigh },
      ]}>
      <MediaImage source={track.image} style={styles.trackArt} />
      <View style={styles.trackMeta}>
        <ThemedText type="titleMd" numberOfLines={1}>
          {track.title}
        </ThemedText>
        <ThemedText type="bodySm" themeColor="onSurfaceVariant" numberOfLines={1}>
          {track.artist}
        </ThemedText>
      </View>
      <SymbolView
        name={
          active
            ? { ios: 'waveform', android: 'equalizer', web: 'equalizer' }
            : { ios: 'ellipsis', android: 'more_vert', web: 'more_vert' }
        }
        size={18}
        tintColor={active ? theme.primary : theme.onSurfaceVariant}
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  albumCol: {
    flex: 1,
  },
  albumCard: {
    padding: 8,
    gap: 10,
  },
  albumArt: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: Radii.md,
  },
  albumInfo: {
    paddingHorizontal: 4,
    paddingBottom: 4,
    gap: 2,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: Spacing.gutterMd,
  },
  trackArt: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
  },
  trackMeta: {
    flex: 1,
    gap: 2,
  },
});
