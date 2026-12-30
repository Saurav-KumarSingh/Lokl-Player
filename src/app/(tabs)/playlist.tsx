import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { PlaylistCard } from '@/components/media/playlist-card';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, EmptyState, Screen, ScreenHeader, Section } from '@/components/ui';
import { formatString } from '@/config';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { usePlayback, useSearch, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { usePlaylists } from '@/context/playlist-context';
import { useTheme } from '@/hooks/use-theme';
import type { PlaylistItem } from '@/types/media';

export default function PlaylistScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const { playTrack } = usePlayback();
  const { searchQuery } = useSearch();
  const { tracks } = useMediaLibrary();
  const { playlists, createPlaylist } = usePlaylists();

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');

  const trackById = useMemo(() => {
    const map = new Map(tracks.map((t) => [t.id, t]));
    return map;
  }, [tracks]);

  const items = useMemo<PlaylistItem[]>(
    () =>
      playlists.map((pl) => {
        const validTrackIds = pl.trackIds.filter((id) => trackById.has(id));
        const firstTrackId = validTrackIds[0] ?? '';
        const firstTrack = firstTrackId ? trackById.get(firstTrackId) : undefined;
        const count = validTrackIds.length;
        const meta =
          count === 1
            ? strings.playlist.trackCountSingle
            : formatString(strings.playlist.trackCountPlural, { count });

        return {
          id: pl.id,
          title: pl.name,
          meta,
          image: firstTrack?.image ?? null,
          trackId: firstTrackId,
        };
      }),
    [playlists, trackById, strings.playlist.trackCountSingle, strings.playlist.trackCountPlural]
  );

  const filteredPlaylists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((p) => p.title.toLowerCase().includes(q));
  }, [items, searchQuery]);

  const handleOpenCreate = useCallback(() => {
    setNewName('');
    setCreateOpen(true);
  }, []);

  const handleCloseCreate = useCallback(() => {
    setCreateOpen(false);
    setNewName('');
  }, []);

  const handleCreate = useCallback(async () => {
    const created = await createPlaylist(newName);
    if (!created) return;
    setCreateOpen(false);
    setNewName('');
    router.push({ pathname: '/playlist/[id]', params: { id: encodeURIComponent(created.id) } });
  }, [createPlaylist, newName]);

  const handleOpenPlaylist = useCallback((playlistId: string) => {
    router.push({ pathname: '/playlist/[id]', params: { id: encodeURIComponent(playlistId) } });
  }, []);

  const handlePlay = useCallback(
    (trackId: string) => {
      if (!trackId) return;
      playTrack(trackId);
      router.push('/(tabs)/music');
    },
    [playTrack]
  );

  return (
    <Screen searchable contentStyle={playlists.length === 0 || filteredPlaylists.length === 0 ? styles.emptyGrow : undefined}>
      <ScreenHeader
        title={strings.playlist.title}
        action={
          playlists.length > 0 ? (
            <Button
              label={strings.playlist.newPlaylist}
              size="sm"
              variant="primary"
              icon={{ ios: 'plus', android: 'add', web: 'add' }}
              onPress={handleOpenCreate}
            />
          ) : undefined
        }
      />

      {playlists.length === 0 ? (
        <EmptyState
          centered
          icon={{ ios: 'music.note.list', android: 'queue_music', web: 'queue_music' }}
          title={strings.playlist.emptyTitle}
          message={strings.playlist.emptyNoneFound}
          action={
            <Button
              label={strings.playlist.newPlaylist}
              size="sm"
              variant="primary"
              icon={{ ios: 'plus', android: 'add', web: 'add' }}
              onPress={handleOpenCreate}
            />
          }
        />
      ) : filteredPlaylists.length === 0 ? (
        <EmptyState
          centered
          icon={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          message={strings.playlist.emptySearch}
        />
      ) : (
        <Section title={strings.playlist.yourPlaylists}>
          <View style={styles.list}>
            {filteredPlaylists.map((playlist) => (
              <PlaylistCard
                key={playlist.id}
                playlist={playlist}
                onOpen={handleOpenPlaylist}
                onPlay={handlePlay}
              />
            ))}
          </View>
        </Section>
      )}

      <Modal
        visible={createOpen}
        transparent
        animationType="fade"
        onRequestClose={handleCloseCreate}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleCloseCreate} />
          <Card variant="elevated" style={styles.modalCard}>
            <ThemedText type="titleLg">{strings.playlist.createTitle}</ThemedText>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder={strings.playlist.namePlaceholder}
              placeholderTextColor={theme.onSurfaceVariant}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleCreate}
              style={[
                styles.input,
                Typography.bodyMd,
                {
                  color: theme.onSurface,
                  backgroundColor: theme.surfaceContainerLow,
                  borderColor: theme.outlineVariant,
                },
              ]}
            />
            <View style={styles.modalActions}>
              <Button
                label={strings.playlist.cancel}
                size="sm"
                variant="tonal"
                onPress={handleCloseCreate}
              />
              <Button
                label={strings.playlist.create}
                size="sm"
                variant="primary"
                onPress={handleCreate}
              />
            </View>
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  emptyGrow: {
    flexGrow: 1,
  },
  list: {
    gap: Spacing.gutterMd,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 14, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.pageMargin,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    gap: Spacing.gutterMd,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.gutterMd,
    height: 44,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.gutterSm,
  },
});
