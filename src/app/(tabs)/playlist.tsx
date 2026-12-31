import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { PlaylistCard } from '@/components/media/playlist-card';
import { BottomSheet, Button, EmptyState, Screen, ScreenHeader, Section } from '@/components/ui';
import { formatString } from '@/config';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { usePlayback, useStrings } from '@/context/app-context';
import { useMediaLibrary } from '@/context/media-library-context';
import { usePlaylists } from '@/context/playlist-context';
import { useTheme } from '@/hooks/use-theme';
import type { PlaylistItem } from '@/types/media';

export default function PlaylistScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const { playTrack } = usePlayback();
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
    <Screen contentStyle={playlists.length === 0 ? styles.emptyGrow : undefined}>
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
      ) : (
        <Section title={strings.playlist.yourPlaylists}>
          <View style={styles.list}>
            {items.map((playlist) => (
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

      <BottomSheet
        visible={createOpen}
        title={strings.playlist.createTitle}
        backgroundColor={theme.surfaceContainerLow}
        borderColor={theme.outlineVariant}
        handleColor={theme.outline}
        avoidKeyboard
        onClose={handleCloseCreate}>
        <View style={styles.formBody}>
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
                backgroundColor: theme.surfaceContainerLowest,
                borderColor: theme.outlineVariant,
              },
            ]}
          />
          <View style={styles.formActions}>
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
        </View>
      </BottomSheet>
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
  formBody: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterLg,
    paddingBottom: Spacing.gutterSm,
    gap: Spacing.gutterMd,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.gutterMd,
    height: 44,
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.gutterSm,
  },
});
