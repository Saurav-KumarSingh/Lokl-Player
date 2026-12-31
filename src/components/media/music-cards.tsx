import { SymbolView } from 'expo-symbols';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MediaImage } from '@/components/media/media-image';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { TrackItem } from '@/types/media';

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
      {track.image ? (
        <MediaImage source={track.image} recyclingKey={track.id} style={styles.trackArt} />
      ) : (
        <View style={[styles.trackArt, styles.artFallback, { backgroundColor: theme.surfaceContainerHigh }]}>
          <SymbolView
            name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }}
            size={18}
            tintColor={theme.primary}
          />
        </View>
      )}
      <View style={styles.trackMeta}>
        <ThemedText type="titleMd" numberOfLines={1}>
          {track.title}
        </ThemedText>
      </View>
      {active && (
        <SymbolView
          name={{ ios: 'waveform', android: 'equalizer', web: 'equalizer' }}
          size={17}
          tintColor={theme.primary}
        />
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  artFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: Spacing.pageMargin,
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
