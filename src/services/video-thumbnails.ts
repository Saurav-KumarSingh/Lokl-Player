import { createVideoPlayer, type VideoThumbnail } from 'expo-video';
import { Platform } from 'react-native';

const MAX_CACHE_ENTRIES = 40;
const THUMB_MAX_WIDTH = 384;
const THUMB_MAX_HEIGHT = 216;

type QueueJob = {
  key: string;
  uri: string;
  timeSec: number;
  cancelled: boolean;
  resolve: (thumb: VideoThumbnail | null) => void;
};

const cache = new Map<string, VideoThumbnail | null>();
const queue: QueueJob[] = [];
let running = false;

function setCache(key: string, value: VideoThumbnail | null) {
  if (cache.has(key)) {
    cache.delete(key);
  }
  cache.set(key, value);

  if (cache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
}

export function getCachedVideoThumbnail(
  uri: string,
  timeSec: number
): VideoThumbnail | null | undefined {
  return cache.get(`${uri}@${Math.floor(timeSec)}`);
}

async function processQueue() {
  if (running) return;
  running = true;

  while (queue.length > 0) {
    const job = queue.shift();
    if (!job) continue;
    if (job.cancelled) {
      job.resolve(null);
      continue;
    }

    if (cache.has(job.key)) {
      job.resolve(cache.get(job.key) ?? null);
      continue;
    }

    let player: ReturnType<typeof createVideoPlayer> | null = null;
    try {
      player = createVideoPlayer({ uri: job.uri });
      const thumbs = await player.generateThumbnailsAsync([job.timeSec], {
        maxWidth: THUMB_MAX_WIDTH,
        maxHeight: THUMB_MAX_HEIGHT,
      });
      const thumb = thumbs[0] ?? null;
      setCache(job.key, thumb);
      job.resolve(thumb);
    } catch {
      setCache(job.key, null);
      job.resolve(null);
    } finally {
      try {
        player?.release();
      } catch {
        // Ignore release errors on destroyed players
      }
    }
  }

  running = false;
}

export function requestVideoThumbnail(
  uri: string,
  timeSec: number
): { promise: Promise<VideoThumbnail | null>; cancel: () => void } {
  const key = `${uri}@${Math.floor(timeSec)}`;

  if (Platform.OS === 'web' || !uri) {
    return { promise: Promise.resolve(null), cancel: () => {} };
  }

  if (cache.has(key)) {
    return { promise: Promise.resolve(cache.get(key) ?? null), cancel: () => {} };
  }

  let jobRef: QueueJob | null = null;
  const promise = new Promise<VideoThumbnail | null>((resolve) => {
    const job: QueueJob = { key, uri, timeSec, cancelled: false, resolve };
    jobRef = job;
    queue.push(job);
    processQueue().catch(() => {});
  });

  return {
    promise,
    cancel: () => {
      if (!jobRef) return;
      jobRef.cancelled = true;
      const idx = queue.indexOf(jobRef);
      if (idx !== -1) {
        queue.splice(idx, 1);
        jobRef.resolve(null);
      }
    },
  };
}
