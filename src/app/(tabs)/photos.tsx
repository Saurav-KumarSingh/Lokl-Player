import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MediaImage } from '@/components/media/media-image';
import { Button, Screen, ScreenHeader, Section } from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { useStrings } from '@/context/app-context';
import { PHOTO_GROUPS } from '@/data/mock-media';

const GRID_GAP = 10;

export default function PhotosScreen() {
  const { width } = useWindowDimensions();
  const strings = useStrings();
  const tileSize = Math.max(80, Math.floor((width - Spacing.pageMargin * 2 - GRID_GAP * 2) / 3));

  return (
    <Screen>
      <ScreenHeader
        title={strings.photos.title}
        action={
          <Button
            label={strings.photos.slideshow}
            size="sm"
            variant="tonal"
            icon={{ ios: 'play.rectangle', android: 'slideshow', web: 'slideshow' }}
            onPress={() => {}}
          />
        }
      />

      {PHOTO_GROUPS.map((group) => (
        <Section key={group.month} title={group.month}>
          <View style={styles.grid}>
            {group.photos.map((photo) => (
              <Pressable
                key={photo.id}
                onPress={() => {}}
                style={({ pressed }) => [
                  styles.tileWrap,
                  { width: tileSize, height: tileSize },
                  pressed && { opacity: 0.85 },
                ]}>
                <MediaImage source={photo.image} style={styles.tile} />
              </Pressable>
            ))}
          </View>
        </Section>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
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
