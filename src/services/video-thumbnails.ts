import { createVideoPlayer, type VideoThumbnail } from 'expo-video';
import { Platform } from 'react-native';

const MAX_CACHE_ENTRIES = 24;
const THUMB_MAX_WIDTH = 320;
const THUMB_MAX_HEIGHT = 180;

type QueueJob = {
  key: string;
  uri: string;
  timeSec: number;
  subscribers: number;
  cancelled: boolean;
  promise: Promise<VideoThumbnail | null>;
  resolve: (thumb: VideoThumbnail | null) => void;
};

const cache = new Map<string, VideoThumbnail | null>();
const inFlight = new Map<string, QueueJob>();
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

export function clearVideoThumbnailCache(): void {
  cache.clear();
}

async function processQueue() {
  if (running) return;
  running = true;

  while (queue.length > 0) {
    const job = queue.shift();
    if (!job) continue;
    if (job.cancelled) {
      inFlight.delete(job.key);
      job.resolve(null);
      continue;
    }

    if (cache.has(job.key)) {
      inFlight.delete(job.key);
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
      inFlight.delete(job.key);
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

  // Deduplicate concurrent requests for the same frame (e.g., Continue Watching + grid card).
  let job = inFlight.get(key);
  if (job) {
    job.subscribers += 1;
  } else {
    let resolveFn!: (thumb: VideoThumbnail | null) => void;
    const promise = new Promise<VideoThumbnail | null>((resolve) => {
      resolveFn = resolve;
    });
    job = { key, uri, timeSec, subscribers: 1, cancelled: false, promise, resolve: resolveFn };
    inFlight.set(key, job);
    queue.push(job);
    processQueue().catch(() => {});
  }

  const activeJob = job;
  let didCancel = false;

  return {
    promise: activeJob.promise,
    cancel: () => {
      if (didCancel) return;
      didCancel = true;
      activeJob.subscribers -= 1;
      if (activeJob.subscribers > 0) return;

      activeJob.cancelled = true;
      const idx = queue.indexOf(activeJob);
      if (idx !== -1) {
        queue.splice(idx, 1);
        inFlight.delete(activeJob.key);
        activeJob.resolve(null);
      }
    },
  };
}
