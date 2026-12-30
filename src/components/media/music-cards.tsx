import type { ImageSource } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MediaImage } from '@/components/media/media-image';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { formatString } from '@/config';
import { Radii, Spacing } from '@/constants/theme';
import { useStrings } from '@/context/app-context';
import { useTheme } from '@/hooks/use-theme';
import type { AlbumItem, TrackItem } from '@/types/media';

function AudioArtwork({
  source,
  size,
  style,
  recyclingKey,
}: {
  source: ImageSource | null;
  size: 'sm' | 'lg';
  style: object;
  recyclingKey?: string;
}) {
  const theme = useTheme();
  if (source) {
    return <MediaImage source={source} recyclingKey={recyclingKey} style={style} />;
  }
  return (
    <View style={[style, styles.artFallback, { backgroundColor: theme.surfaceContainerHigh }]}>
      <SymbolView
        name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }}
        size={size === 'lg' ? 30 : 18}
        tintColor={theme.primary}
      />
    </View>
  );
}

type AlbumCardProps = {
  album: AlbumItem;
  onPress: () => void;
};

export const AlbumCard = memo(function AlbumCard({ album, onPress }: AlbumCardProps) {
  const strings = useStrings();

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.albumCol, pressed && { opacity: 0.88 }]}>
      <Card padded={false} variant="elevated" style={styles.albumCard}>
        <AudioArtwork source={album.image} size="lg" recyclingKey={album.id} style={styles.albumArt} />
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
      <AudioArtwork source={track.image} size="sm" recyclingKey={track.id} style={styles.trackArt} />
      <View style={styles.trackMeta}>
        <ThemedText type="titleMd" numberOfLines={1}>
          {track.title}
        </ThemedText>
        <ThemedText type="bodySm" themeColor="onSurfaceVariant" numberOfLines={1}>
          {track.artist} • {track.format}
        </ThemedText>
      </View>
      <ThemedText type="monoSm" themeColor="onSurfaceVariant">
        {track.duration}
      </ThemedText>
      <SymbolView
        name={
          active
            ? { ios: 'waveform', android: 'equalizer', web: 'equalizer' }
            : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
        }
        size={17}
        tintColor={active ? theme.primary : theme.onSurfaceVariant}
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  albumCol: {
    flex: 1,
    minWidth: 140,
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
  artFallback: {
    alignItems: 'center',
    justifyContent: 'center',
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
