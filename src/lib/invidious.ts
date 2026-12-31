// The static list is kept as a fallback but will be refreshed from the official Invidious instances API.
// This helper fetches the list of healthy HTTPS instances (down == false && uptime > 90).
let _cachedInstances: string[] | null = null;
let _cacheTimestamp = 0;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

async function loadActiveInstances(): Promise<string[]> {
  const now = Date.now();
  if (_cachedInstances && now - _cacheTimestamp < CACHE_TTL_MS) {
    return _cachedInstances;
  }
  try {
    const res = await fetch("https://api.invidious.io/instances.json");
    const data: any[] = await res.json();
    const healthy = data
      .filter((x) => x[1].type === "https" && x[1].monitor && !x[1].monitor.down && (x[1].monitor.uptime ?? 0) > 90)
      .map((x) => x[1].uri);
    // If the fetch succeeded but no healthy instances, fall back to static list.
    _cachedInstances = healthy.length > 0 ? healthy : INVIDIOUS_INSTANCES;
  } catch (e) {
    console.warn("Failed to load dynamic Invidious instances, using static fallback.", e);
    _cachedInstances = INVIDIOUS_INSTANCES;
  }
  _cacheTimestamp = now;
  return _cachedInstances;
}

// Export the dynamic list for other modules to use if needed.
export { loadActiveInstances };

// Retain the original static array for backward compatibility.
export const INVIDIOUS_STATIC_INSTANCES = [
  "https://invidious.privacydev.net",
  "https://iv.ggtyler.dev",
  "https://invidious.flokinet.to",
  "https://yewtu.be",
  "https://invidious.no-logs.com",
  "https://invidious.projectsegfau.lt",
  "https://invidious.esmailelbob.xyz",
  "https://invidious.slipfox.xyz",
  "https://invidious.perennialte.ch",
  "https://invidious.lre.life",
  "https://inv.tux.im",
  "https://invenious.lunar.icu"
];

// Helper to execute fetch across multiple instances until one successfully responds
export async function fetchFromInvidious<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  let lastError: Error | null = null;

  // Load up-to-date healthy instances (cached for 10 minutes)
  const activeInstances = await loadActiveInstances();
  // Shuffle to distribute load across the pool.
  const shuffledInstances = [...activeInstances].sort(() => Math.random() - 0.5);

  for (const instance of shuffledInstances) {
    const url = `${instance}${endpoint}`;
    try {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 8000); // 8s per‑instance timeout.

      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          "Accept": "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
          ...options.headers,
        },
      });

      clearTimeout(id);

      if (response.ok) {
        const data = await response.json();
        return data as T;
      }
      console.warn(`Invidious instance ${instance} returned status ${response.status} for ${endpoint}`);
    } catch (err) {
      console.warn(`Invidious instance ${instance} failed for ${endpoint}:`, err instanceof Error ? err.message : err);
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  // If we reach here, all instances failed.
  throw lastError || new Error(`All Invidious instances failed to respond for endpoint: ${endpoint}`);
}

// Invidious API Data Types
export interface InvidiousVideo {
  title: string;
  videoId: string;
  videoThumbnails: Array<{
    quality: string;
    url: string;
    width: number;
    height: number;
  }>;
  description: string;
  descriptionHtml: string;
  published: number;
  publishedText: string;
  lengthSeconds: number;
  viewCount: number;
  likeCount: number;
  author: string;
  authorId: string;
  authorUrl: string;
  formatStreams?: Array<{
    url: string;
    quality: string;
    qualityLabel: string;
    container: string;
    type: string;
    size: string;
  }>;
  adaptiveFormats?: Array<{
    url: string;
    type: string;
    qualityLabel?: string;
    container?: string;
    bitrate: string;
    encoding?: string;
  }>;
}

export interface InvidiousSearchResult {
  type: "video" | "channel" | "playlist";
  title: string;
  videoId?: string;
  channelId?: string;
  author?: string;
  authorId?: string;
  authorUrl?: string;
  videoThumbnails?: Array<{ url: string }>;
  description?: string;
  viewCount?: number;
  publishedText?: string;
  lengthSeconds?: number;
  videoCount?: number;
  thumbnail?: string; // for channels
}

export interface InvidiousChannel {
  author: string;
  authorId: string;
  authorThumbnails: Array<{ url: string }>;
  subCount: number;
  description: string;
  banner?: {
    image: string;
  };
}

// Core client API helper functions
export async function getTrendingVideos(): Promise<InvidiousVideo[]> {
  try {
    return await fetchFromInvidious<InvidiousVideo[]>("/api/v1/trending?region=US");
  } catch (error) {
    console.error("Failed to fetch trending videos:", error);
    return [];
  }
}

export async function searchInvidious(query: string): Promise<InvidiousSearchResult[]> {
  try {
    return await fetchFromInvidious<InvidiousSearchResult[]>(
      `/api/v1/search?q=${encodeURIComponent(query)}&type=all`
    );
  } catch (error) {
    console.error(`Failed search for query "${query}":`, error);
    return [];
  }
}

export async function getVideoDetails(videoId: string): Promise<InvidiousVideo | null> {
  try {
    return await fetchFromInvidious<InvidiousVideo>(`/api/v1/videos/${videoId}`);
  } catch (error) {
    console.error(`Failed to fetch video details for ID ${videoId}:`, error);
    return null;
  }
}

export async function getChannelDetails(channelId: string): Promise<InvidiousChannel | null> {
  try {
    return await fetchFromInvidious<InvidiousChannel>(`/api/v1/channels/${channelId}`);
  } catch (error) {
    console.error(`Failed to fetch channel details for ID ${channelId}:`, error);
    return null;
  }
}

export async function getChannelVideos(channelId: string): Promise<InvidiousVideo[]> {
  try {
    return await fetchFromInvidious<InvidiousVideo[]>(`/api/v1/channels/videos/${channelId}`);
  } catch (error) {
    // Some instances use /api/v1/channels/${channelId}/videos instead of /api/v1/channels/videos/${channelId}
    try {
      return await fetchFromInvidious<InvidiousVideo[]>(`/api/v1/channels/${channelId}/videos`);
    } catch (fallbackError) {
      console.error(`Failed to fetch channel videos for ID ${channelId}:`, fallbackError);
      return [];
    }
  }
}
