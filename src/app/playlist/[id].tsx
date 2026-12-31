import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, EmptyState } from '@/components/ui';
import { formatString } from '@/config';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { usePlayback, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { usePlaylists } from '@/context/playlist-context';
import { useTheme } from '@/hooks/use-theme';
import type { TrackItem } from '@/types/media';

const trackKeyExtractor = (item: TrackItem) => item.id;

export default function PlaylistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const strings = useStrings();
  const { tracks } = useMediaLibrary();
  const { playlists, deletePlaylist, addTrackToPlaylist, removeTrackFromPlaylist } =
    usePlaylists();
  const { currentTrack, playTrack } = usePlayback();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');

  const decodedId = id ? decodeURIComponent(id) : '';
  const playlist = useMemo(
    () => playlists.find((p) => p.id === decodedId) ?? null,
    [playlists, decodedId]
  );

  const trackById = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);

  const playlistTracks = useMemo<TrackItem[]>(() => {
    if (!playlist) return [];
    const list: TrackItem[] = [];
    for (const trackId of playlist.trackIds) {
      const track = trackById.get(trackId);
      if (track) list.push(track);
    }
    return list;
  }, [playlist, trackById]);

  const filteredLibraryTracks = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.format.toLowerCase().includes(q)
    );
  }, [tracks, pickerQuery]);

  const trackIdSet = useMemo(
    () => new Set(playlist?.trackIds ?? []),
    [playlist?.trackIds]
  );

  const handleToggleTrack = useCallback(
    (trackId: string) => {
      if (!playlist) return;
      if (trackIdSet.has(trackId)) {
        removeTrackFromPlaylist(playlist.id, trackId).catch(() => {});
      } else {
        addTrackToPlaylist(playlist.id, trackId).catch(() => {});
      }
    },
    [playlist, trackIdSet, addTrackToPlaylist, removeTrackFromPlaylist]
  );

  const handleDeletePlaylist = useCallback(async () => {
    if (!playlist) return;
    await deletePlaylist(playlist.id);
    router.back();
  }, [playlist, deletePlaylist]);

  const handleOpenPicker = useCallback(() => {
    setPickerQuery('');
    setPickerOpen(true);
  }, []);

  const handleClosePicker = useCallback(() => {
    setPickerOpen(false);
  }, []);

  const handlePlay = useCallback(
    (track: TrackItem) => {
      playTrack(track.id, track);
      router.push('/(tabs)/music');
    },
    [playTrack]
  );

  if (!playlist) {
    return (
      <View
        style={[
          styles.screen,
          styles.centered,
          { backgroundColor: theme.surface, paddingTop: insets.top },
        ]}>
        <EmptyState
          icon={{ ios: 'music.note.list', android: 'queue_music', web: 'queue_music' }}
          message={strings.playlist.notFound}
          action={
            <Button label={strings.common.back} size="sm" variant="primary" onPress={() => router.back()} />
          }
        />
      </View>
    );
  }

  const countLabel =
    playlistTracks.length === 1
      ? strings.playlist.trackCountSingle
      : formatString(strings.playlist.trackCountPlural, { count: playlistTracks.length });

  return (
    <View style={[styles.screen, { backgroundColor: theme.surface }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 12),
            borderBottomColor: theme.outlineVariant,
          },
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.common.back}
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.iconBtn,
            { backgroundColor: theme.surfaceContainerLow },
            pressed && { opacity: 0.75 },
          ]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={19}
            tintColor={theme.onSurface}
          />
        </Pressable>

        <View style={styles.headerMeta}>
          <ThemedText type="headlineSm" numberOfLines={1}>
            {playlist.name}
          </ThemedText>
          <ThemedText type="monoSm" themeColor="onSurfaceVariant" numberOfLines={1}>
            {countLabel}
          </ThemedText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.playlist.deletePlaylist}
          onPress={handleDeletePlaylist}
          style={({ pressed }) => [
            styles.iconBtn,
            { backgroundColor: theme.surfaceContainerLow },
            pressed && { opacity: 0.75 },
          ]}>
          <SymbolView
            name={{ ios: 'trash', android: 'delete', web: 'delete' }}
            size={18}
            tintColor={theme.onSurfaceVariant}
          />
        </Pressable>
      </View>

      <View style={styles.toolbar}>
        <Button
          label={strings.playlist.addTracks}
          size="sm"
          variant="primary"
          icon={{ ios: 'plus', android: 'add', web: 'add' }}
          onPress={handleOpenPicker}
        />
      </View>

      <FlatList
        data={playlistTracks}
        keyExtractor={trackKeyExtractor}
        contentContainerStyle={[
          styles.listContent,
          playlistTracks.length === 0 && styles.emptyGrow,
          { paddingBottom: Math.max(insets.bottom, 20) },
        ]}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        ListEmptyComponent={
          <EmptyState
            centered
            icon={{ ios: 'music.note', android: 'music_note', web: 'music_note' }}
            title={strings.playlist.emptyTracksTitle}
            message={strings.playlist.emptyTracksBody}
            action={
              <Button
                label={strings.playlist.addTracks}
                size="sm"
                variant="primary"
                icon={{ ios: 'plus', android: 'add', web: 'add' }}
                onPress={handleOpenPicker}
              />
            }
          />
        }
        renderItem={({ item, index }) => {
          const active = currentTrack?.id === item.id;
          return (
            <View
              style={[
                styles.trackRow,
                {
                  backgroundColor: active
                    ? theme.secondaryContainer
                    : theme.surfaceContainerLowest,
                  borderColor: theme.outlineVariant,
                  borderTopWidth: index === 0 ? StyleSheet.hairlineWidth : 0,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderLeftWidth: StyleSheet.hairlineWidth,
                  borderRightWidth: StyleSheet.hairlineWidth,
                  borderTopLeftRadius: index === 0 ? Radii.lg : 0,
                  borderTopRightRadius: index === 0 ? Radii.lg : 0,
                  borderBottomLeftRadius: index === playlistTracks.length - 1 ? Radii.lg : 0,
                  borderBottomRightRadius: index === playlistTracks.length - 1 ? Radii.lg : 0,
                },
              ]}>
              <Pressable
                onPress={() => handlePlay(item)}
                style={({ pressed }) => [styles.trackMain, pressed && { opacity: 0.78 }]}>
                <View style={[styles.art, { backgroundColor: theme.surfaceContainerHigh }]}>
                  <SymbolView
                    name={{ ios: 'music.note', android: 'music_note', web: 'music_note' }}
                    size={18}
                    tintColor={theme.primary}
                  />
                </View>
                <View style={styles.trackMeta}>
                  <ThemedText type="titleMd" numberOfLines={1}>
                    {item.title}
                  </ThemedText>
                  <ThemedText type="bodySm" themeColor="onSurfaceVariant" numberOfLines={1}>
                    {item.artist} • {item.duration}
                  </ThemedText>
                </View>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => removeTrackFromPlaylist(playlist.id, item.id).catch(() => {})}
                style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.65 }]}>
                <SymbolView
                  name={{ ios: 'minus.circle', android: 'remove_circle_outline', web: 'remove_circle_outline' }}
                  size={20}
                  tintColor={theme.onSurfaceVariant}
                />
              </Pressable>
            </View>
          );
        }}
      />

      <Modal
        visible={pickerOpen}
        transparent
        animationType="slide"
        onRequestClose={handleClosePicker}>
        <View style={styles.modalBackdrop}>
          <Card
            padded={false}
            variant="elevated"
            style={[styles.pickerCard, { backgroundColor: theme.surface }]}>
            <View style={[styles.pickerHeader, { borderBottomColor: theme.outlineVariant }]}>
              <ThemedText type="titleLg">{strings.playlist.addTracks}</ThemedText>
              <Button
                label={strings.playlist.done}
                size="sm"
                variant="primary"
                onPress={handleClosePicker}
              />
            </View>

            <View style={styles.pickerSearchWrap}>
              <TextInput
                value={pickerQuery}
                onChangeText={setPickerQuery}
                placeholder={strings.playlist.filterTracksPlaceholder}
                placeholderTextColor={theme.onSurfaceVariant}
                style={[
                  styles.searchInput,
                  Typography.bodyMd,
                  {
                    color: theme.onSurface,
                    backgroundColor: theme.surfaceContainerLow,
                    borderColor: theme.outlineVariant,
                  },
                ]}
              />
            </View>

            <FlatList
              data={filteredLibraryTracks}
              keyExtractor={trackKeyExtractor}
              contentContainerStyle={[
                styles.pickerList,
                filteredLibraryTracks.length === 0 && styles.emptyGrow,
              ]}
              initialNumToRender={15}
              maxToRenderPerBatch={15}
              windowSize={5}
              removeClippedSubviews={Platform.OS === 'android'}
              ListEmptyComponent={
                <EmptyState
                  centered
                  icon={{ ios: 'music.note', android: 'music_note', web: 'music_note' }}
                  message={strings.playlist.noTracksAvailable}
                />
              }
              renderItem={({ item }) => {
                const selected = trackIdSet.has(item.id);
                return (
                  <Pressable
                    onPress={() => handleToggleTrack(item.id)}
                    style={({ pressed }) => [
                      styles.pickerRow,
                      selected && { backgroundColor: theme.secondaryContainer },
                      pressed && !selected && { backgroundColor: theme.surfaceContainerHigh },
                    ]}>
                    <View style={styles.trackMeta}>
                      <ThemedText type="titleSm" numberOfLines={1}>
                        {item.title}
                      </ThemedText>
                      <ThemedText type="monoSm" themeColor="onSurfaceVariant" numberOfLines={1}>
                        {item.artist} • {item.duration}
                      </ThemedText>
                    </View>
                    <SymbolView
                      name={
                        selected
                          ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
                          : { ios: 'plus.circle', android: 'add_circle_outline', web: 'add_circle_outline' }
                      }
                      size={22}
                      tintColor={selected ? theme.primary : theme.onSurfaceVariant}
                    />
                  </Pressable>
                );
              }}
            />
          </Card>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centered: {
    padding: Spacing.pageMargin,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: 12,
    gap: Spacing.gutterMd,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMeta: {
    flex: 1,
    gap: 2,
  },
  toolbar: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterMd,
    paddingBottom: Spacing.gutterSm,
    alignItems: 'flex-start',
  },
  listContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterXs,
  },
  emptyGrow: {
    flexGrow: 1,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: Spacing.gutterSm,
  },
  trackMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  art: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackMeta: {
    flex: 1,
    gap: 2,
  },
  removeBtn: {
    padding: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 14, 0.55)',
    justifyContent: 'flex-end',
  },
  pickerCard: {
    maxHeight: '80%',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    overflow: 'hidden',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.gutterMd,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerSearchWrap: {
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.gutterSm,
  },
  searchInput: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.gutterMd,
    height: 40,
  },
  pickerList: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.gutterXl,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: Radii.md,
    gap: Spacing.gutterMd,
  },
});
