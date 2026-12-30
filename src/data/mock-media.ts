import type { ImageSource } from 'expo-image';

export type VideoItem = {
  id: string;
  title: string;
  format: 'MP4' | 'MOV' | 'MKV';
  size: string;
  duration: string;
  image: ImageSource;
};

export type AlbumItem = {
  id: string;
  title: string;
  artist: string;
  trackCount: number;
  leadTrackId: string;
  image: ImageSource;
};

export type TrackItem = {
  id: string;
  title: string;
  artist: string;
  duration: string;
  elapsed: string;
  progress: number;
  image: ImageSource;
};

export type PhotoGroup = {
  month: string;
  photos: { id: string; image: ImageSource }[];
};

export type PlaylistItem = {
  id: string;
  title: string;
  meta: string;
  image: ImageSource;
  trackId: string;
};

const MEDIA_URLS = {
  kyotoRain: 'https://picsum.photos/id/1018/640/360',
  coastalDrive: 'https://picsum.photos/id/1015/640/360',
  pastaPrep: 'https://picsum.photos/id/292/640/360',
  tinyHall: 'https://picsum.photos/id/453/640/360',
  ridgeTrail: 'https://picsum.photos/id/1036/640/360',
  botanicalEchoes: 'https://picsum.photos/id/106/400/400',
  lateBrassNotes: 'https://picsum.photos/id/39/400/400',
  morningEspresso: 'https://picsum.photos/id/425/400/400',
} as const;

export const CONTINUE_WATCHING = {
  id: 'kyoto-rain',
  title: 'Kyoto Rain Walk',
  meta: '1080p MKV • 46:15',
  remaining: '18:42 left',
  progress: 0.6,
  image: { uri: MEDIA_URLS.kyotoRain },
} as const;

export const VIDEOS: VideoItem[] = [
  {
    id: 'coastal-drive',
    title: 'Coastal Drive 4K',
    format: 'MP4',
    size: '1.4 GB',
    duration: '12:08',
    image: { uri: MEDIA_URLS.coastalDrive },
  },
  {
    id: 'pasta-prep',
    title: 'Sunday Pasta Prep',
    format: 'MOV',
    size: '410 MB',
    duration: '08:34',
    image: { uri: MEDIA_URLS.pastaPrep },
  },
  {
    id: 'tiny-hall',
    title: 'Tiny Hall Session',
    format: 'MKV',
    size: '920 MB',
    duration: '24:19',
    image: { uri: MEDIA_URLS.tinyHall },
  },
  {
    id: 'ridge-trail',
    title: 'Ridge Trail Timelapse',
    format: 'MP4',
    size: '285 MB',
    duration: '03:52',
    image: { uri: MEDIA_URLS.ridgeTrail },
  },
];

export const ALBUMS: AlbumItem[] = [
  {
    id: 'botanical-echoes',
    title: 'Botanical Echoes',
    artist: 'Kino Acoustic',
    trackCount: 12,
    leadTrackId: 'midnight-cityscapes',
    image: { uri: MEDIA_URLS.botanicalEchoes },
  },
  {
    id: 'late-brass-notes',
    title: 'Late Brass Notes',
    artist: 'M. Takahashi',
    trackCount: 9,
    leadTrackId: 'copper-saxophone',
    image: { uri: MEDIA_URLS.lateBrassNotes },
  },
];

export const TRACKS: TrackItem[] = [
  {
    id: 'midnight-cityscapes',
    title: 'Midnight Cityscapes',
    artist: 'Kino Acoustic',
    duration: '04:18',
    elapsed: '01:42',
    progress: 0.4,
    image: { uri: MEDIA_URLS.botanicalEchoes },
  },
  {
    id: 'copper-saxophone',
    title: 'Copper Saxophone',
    artist: 'M. Takahashi',
    duration: '05:06',
    elapsed: '00:00',
    progress: 0.08,
    image: { uri: MEDIA_URLS.lateBrassNotes },
  },
  {
    id: 'rain-on-tin-roof',
    title: 'Rain on Tin Roof',
    artist: 'Kino Acoustic',
    duration: '03:54',
    elapsed: '00:00',
    progress: 0.12,
    image: { uri: MEDIA_URLS.botanicalEchoes },
  },
  {
    id: 'harbor-fog-waltz',
    title: 'Harbor Fog Waltz',
    artist: 'M. Takahashi',
    duration: '04:41',
    elapsed: '00:00',
    progress: 0.15,
    image: { uri: MEDIA_URLS.lateBrassNotes },
  },
];

export const PHOTO_GROUPS: PhotoGroup[] = [
  {
    month: 'December 2026',
    photos: [
      { id: 'dec-1', image: { uri: MEDIA_URLS.ridgeTrail } },
      { id: 'dec-2', image: { uri: MEDIA_URLS.morningEspresso } },
      { id: 'dec-3', image: { uri: MEDIA_URLS.pastaPrep } },
      { id: 'dec-4', image: { uri: MEDIA_URLS.coastalDrive } },
      { id: 'dec-5', image: { uri: MEDIA_URLS.kyotoRain } },
      { id: 'dec-6', image: { uri: MEDIA_URLS.tinyHall } },
    ],
  },
  {
    month: 'November 2026',
    photos: [
      { id: 'nov-1', image: { uri: MEDIA_URLS.morningEspresso } },
      { id: 'nov-2', image: { uri: MEDIA_URLS.ridgeTrail } },
      { id: 'nov-3', image: { uri: MEDIA_URLS.coastalDrive } },
    ],
  },
];

export const PLAYLISTS: PlaylistItem[] = [
  {
    id: 'sunday-morning',
    title: 'Sunday Morning Mix',
    meta: '18 tracks • 1h 12m',
    image: { uri: MEDIA_URLS.botanicalEchoes },
    trackId: 'midnight-cityscapes',
  },
  {
    id: 'flight-cinema',
    title: 'Flight & Train Cinema',
    meta: '5 videos • 4h 05m',
    image: { uri: MEDIA_URLS.kyotoRain },
    trackId: 'rain-on-tin-roof',
  },
  {
    id: 'evening-jazz',
    title: 'Evening Jazz Vinyl Rips',
    meta: '11 tracks • 54m',
    image: { uri: MEDIA_URLS.lateBrassNotes },
    trackId: 'copper-saxophone',
  },
];
