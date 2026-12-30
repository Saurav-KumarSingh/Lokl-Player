import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedIcon } from '@/components/animated-icon';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ListItem } from '@/components/ui';
import { WebBadge } from '@/components/web-badge';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const FILTERS = [
  {
    id: 'all',
    label: 'All media',
    icon: { ios: 'square.grid.2x2', android: 'grid_view', web: 'grid_view' } as const,
  },
  {
    id: 'videos',
    label: 'Videos',
    icon: { ios: 'film', android: 'movie', web: 'movie' } as const,
  },
  {
    id: 'music',
    label: 'Music',
    icon: { ios: 'music.note', android: 'music_note', web: 'music_note' } as const,
  },
  {
    id: 'photos',
    label: 'Photos',
    icon: { ios: 'photo', android: 'photo_library', web: 'photo_library' } as const,
  },
] as const;

type FilterId = (typeof FILTERS)[number]['id'];

export default function LibraryScreen() {
  const theme = useTheme();
  const [selectedFilter, setSelectedFilter] = useState<FilterId>('all');
  const [statusNote, setStatusNote] = useState('Ready to scan your device folders.');

  const handleScan = () => {
    setStatusNote('Folder scanning will connect in the next step.');
  };

  const handleShuffle = () => {
    setStatusNote('Add media folders first to shuffle playback.');
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.surface }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          Platform.OS === 'web' && styles.webTopPadding,
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.heroSection}>
            <AnimatedIcon />
            <ThemedText type="displayLgMobile" style={styles.title}>
              Lokl
            </ThemedText>
            <ThemedText type="bodyMd" themeColor="onSurfaceVariant" style={styles.subtitle}>
              Local movies, music, and clips — calm, offline, and always yours.
            </ThemedText>

            <View style={styles.actionRow}>
              <Button
                label="Scan folders"
                variant="primary"
                icon={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }}
                onPress={handleScan}
              />
              <Button
                label="Shuffle all"
                variant="tonal"
                icon={{ ios: 'shuffle', android: 'shuffle', web: 'shuffle' }}
                onPress={handleShuffle}
              />
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}>
            {FILTERS.map((filter) => (
              <Chip
                key={filter.id}
                label={filter.label}
                icon={filter.icon}
                selected={selectedFilter === filter.id}
                onPress={() => setSelectedFilter(filter.id)}
              />
            ))}
          </ScrollView>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="headlineSm">Your library</ThemedText>
              <ThemedText type="monoSm" themeColor="onSurfaceVariant">
                0 items
              </ThemedText>
            </View>

            <Card padded={false} variant="elevated">
              <ListItem
                title="Videos"
                subtitle="Movies & camera roll clips"
                meta="0 videos"
                leadingIcon={{ ios: 'film', android: 'movie', web: 'movie' }}
                showChevron
                divider
                onPress={() => setSelectedFilter('videos')}
              />
              <ListItem
                title="Music"
                subtitle="Albums, artists & audio files"
                meta="0 songs"
                leadingIcon={{ ios: 'music.note', android: 'music_note', web: 'music_note' }}
                showChevron
                divider
                onPress={() => setSelectedFilter('music')}
              />
              <ListItem
                title="Photos"
                subtitle="Local albums & memories"
                meta="0 photos"
                leadingIcon={{ ios: 'photo', android: 'photo_library', web: 'photo_library' }}
                showChevron
                onPress={() => setSelectedFilter('photos')}
              />
            </Card>
          </View>

          <Card variant="tonal" style={styles.noteCard}>
            <ThemedText type="titleSm">Status</ThemedText>
            <ThemedText type="bodySm" themeColor="onSurfaceVariant">
              {statusNote}
            </ThemedText>
          </Card>

          {Platform.OS === 'web' && <WebBadge />}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterLg,
    paddingBottom: BottomTabInset + Spacing.gutterXl,
  },
  webTopPadding: {
    paddingTop: 84,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.section,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: Spacing.gutterLg,
    gap: Spacing.gutterMd,
  },
  title: {
    textAlign: 'center',
    marginTop: Spacing.gutterXs,
  },
  subtitle: {
    textAlign: 'center',
    maxWidth: 320,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.gutterMd,
    marginTop: Spacing.gutterSm,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: Spacing.gutterSm,
    paddingRight: Spacing.pageMargin,
  },
  section: {
    gap: Spacing.gutterMd,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.gutterXs,
  },
  noteCard: {
    gap: Spacing.gutterXs,
  },
});
