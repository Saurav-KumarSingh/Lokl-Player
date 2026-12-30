import { SymbolView } from 'expo-symbols';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MediaImage } from '@/components/media/media-image';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { formatString } from '@/config';
import { Radii, Spacing } from '@/constants/theme';
import { useStrings } from '@/context/app-context';
import type { PlaylistItem } from '@/data/mock-media';
import { useTheme } from '@/hooks/use-theme';

type PlaylistCardProps = {
  playlist: PlaylistItem;
  onPlay: (trackId: string) => void;
};

export const PlaylistCard = memo(function PlaylistCard({ playlist, onPlay }: PlaylistCardProps) {
  const theme = useTheme();
  const strings = useStrings();

  return (
    <Card padded={false} variant="elevated" style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={formatString(strings.common.openItem, { title: playlist.title })}
        onPress={() => onPlay(playlist.trackId)}
        style={({ pressed }) => [styles.cardMain, pressed && { opacity: 0.78 }]}>
        <MediaImage source={playlist.image} style={styles.cover} />
        <View style={styles.meta}>
          <ThemedText type="titleMd" numberOfLines={1}>
            {playlist.title}
          </ThemedText>
          <ThemedText type="monoSm" themeColor="onSurfaceVariant" numberOfLines={1}>
            {playlist.meta}
          </ThemedText>
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={formatString(strings.common.playItem, { title: playlist.title })}
        onPress={() => onPlay(playlist.trackId)}
        style={({ pressed }) => [
          styles.playBtn,
          {
            backgroundColor: theme.primary,
            opacity: pressed ? 0.85 : 1,
          },
        ]}>
        <SymbolView
          name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
          size={17}
          tintColor={theme.onPrimary}
        />
      </Pressable>
    </Card>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: Spacing.gutterMd,
  },
  cardMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  cover: {
    width: 56,
    height: 56,
    borderRadius: Radii.md,
  },
  meta: {
    flex: 1,
    gap: 3,
  },
  playBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
