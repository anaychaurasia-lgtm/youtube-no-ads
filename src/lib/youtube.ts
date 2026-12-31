import { 
  getTrendingVideos, 
  searchInvidious, 
  getVideoDetails as getInvidiousVideo, 
  getChannelDetails as getInvidiousChannel, 
  getChannelVideos as getInvidiousChannelVideos,
  InvidiousVideo,
  InvidiousSearchResult
} from "./invidious";

// Unified video and channel data schemas for clean frontend rendering
export interface UnifiedVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  duration: number; // in seconds
  views: number;
  publishedText: string;
  channelName: string;
  channelId: string;
}

export interface UnifiedChannel {
  id: string;
  name: string;
  thumbnail: string;
  subscribers: string;
  description: string;
  banner?: string;
}

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY || "";
const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

// ISO 8601 duration parser helper (e.g. PT1H2M10S -> seconds)
function parseDuration(duration: string): number {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || "0", 10);
  const minutes = parseInt(match[2] || "0", 10);
  const seconds = parseInt(match[3] || "0", 10);
  return hours * 3600 + minutes * 60 + seconds;
}

// Convert numbers into simple human readable text (e.g. 1.2M)
export function formatViews(views: number): string {
  if (!views) return "0 views";
  if (views >= 1e9) return `${(views / 1e9).toFixed(1).replace(/\.0$/, "")}B views`;
  if (views >= 1e6) return `${(views / 1e6).toFixed(1).replace(/\.0$/, "")}M views`;
  if (views >= 1e3) return `${(views / 1e3).toFixed(1).replace(/\.0$/, "")}K views`;
  return `${views} views`;
}

export function formatSubscribers(subs: number | string): string {
  const num = typeof subs === "string" ? parseInt(subs, 10) : subs;
  if (isNaN(num)) return typeof subs === "string" ? subs : "0 subscribers";
  if (num >= 1e6) return `${(num / 1e6).toFixed(1).replace(/\.0$/, "")}M subscribers`;
  if (num >= 1e3) return `${(num / 1e3).toFixed(1).replace(/\.0$/, "")}K subscribers`;
  return `${num} subscribers`;
}

// Helper to format duration in seconds to MM:SS or HH:MM:SS
export function formatDuration(seconds: number): string {
  if (!seconds) return "0:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  const paddedSecs = secs < 10 ? `0${secs}` : secs;
  if (hrs > 0) {
    const paddedMins = mins < 10 ? `0${mins}` : mins;
    return `${hrs}:${paddedMins}:${paddedSecs}`;
  }
  return `${mins}:${paddedSecs}`;
}

export async function fetchTrending(): Promise<UnifiedVideo[]> {
  if (YOUTUBE_API_KEY) {
    try {
      const res = await fetch(
        `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails,statistics&chart=mostPopular&regionCode=US&maxResults=24&key=${YOUTUBE_API_KEY}`
      );
      if (res.ok) {
        const data = await res.json();
        return data.items.map((item: any) => ({
          id: item.id,
          title: item.snippet.title,
          description: item.snippet.description,
          thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.high?.url || "",
          duration: parseDuration(item.contentDetails?.duration || ""),
          views: parseInt(item.statistics?.viewCount || "0", 10),
          publishedText: new Date(item.snippet.publishedAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
          }),
          channelName: item.snippet.channelTitle,
          channelId: item.snippet.channelId
        }));
      }
    } catch (e) {
      console.warn("YouTube API trending fetch failed, falling back to Invidious:", e);
    }
  }

  // Fallback to Invidious
  const trending = await getTrendingVideos();
  return trending.map(item => ({
    id: item.videoId,
    title: item.title,
    description: item.description,
    thumbnail: item.videoThumbnails?.find(t => t.quality === "medium" || t.quality === "high")?.url || 
               item.videoThumbnails?.[0]?.url || `https://img.youtube.com/vi/${item.videoId}/0.jpg`,
    duration: item.lengthSeconds,
    views: item.viewCount,
    publishedText: item.publishedText,
    channelName: item.author,
    channelId: item.authorId
  }));
}

export async function searchVideos(query: string): Promise<UnifiedVideo[]> {
  if (YOUTUBE_API_KEY) {
    try {
      // Step 1: Perform the search
      const res = await fetch(
        `${YOUTUBE_API_BASE}/search?part=snippet&maxResults=24&q=${encodeURIComponent(query)}&type=video&key=${YOUTUBE_API_KEY}`
      );
      if (res.ok) {
        const searchData = await res.json();
        const videoIds = searchData.items.map((item: any) => item.id.videoId).join(",");
        
        // Step 2: Fetch full details (duration and views)
        const detailsRes = await fetch(
          `${YOUTUBE_API_BASE}/videos?part=contentDetails,statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`
        );
        
        const detailsMap: Record<string, { duration: number, views: number }> = {};
        if (detailsRes.ok) {
          const detailsData = await detailsRes.json();
          detailsData.items.forEach((item: any) => {
            detailsMap[item.id] = {
              duration: parseDuration(item.contentDetails?.duration || ""),
              views: parseInt(item.statistics?.viewCount || "0", 10)
            };
          });
        }

        return searchData.items.map((item: any) => ({
          id: item.id.videoId,
          title: item.snippet.title,
          description: item.snippet.description,
          thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.high?.url || "",
          duration: detailsMap[item.id.videoId]?.duration || 0,
          views: detailsMap[item.id.videoId]?.views || 0,
          publishedText: new Date(item.snippet.publishedAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
          }),
          channelName: item.snippet.channelTitle,
          channelId: item.snippet.channelId
        }));
      }
    } catch (e) {
      console.warn("YouTube API search failed, falling back to Invidious:", e);
    }
  }

  // Fallback to Invidious
  const results = await searchInvidious(query);
  return results
    .filter(item => item.type === "video")
    .map(item => ({
      id: item.videoId!,
      title: item.title,
      description: item.description || "",
      thumbnail: item.videoThumbnails?.[0]?.url || `https://img.youtube.com/vi/${item.videoId}/0.jpg`,
      duration: item.lengthSeconds || 0,
      views: item.viewCount || 0,
      publishedText: item.publishedText || "",
      channelName: item.author || "",
      channelId: item.authorId || ""
    }));
}

export async function fetchVideoDetails(videoId: string): Promise<UnifiedVideo | null> {
  if (YOUTUBE_API_KEY) {
    try {
      const res = await fetch(
        `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails,statistics&id=${videoId}&key=${YOUTUBE_API_KEY}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.items && data.items.length > 0) {
          const item = data.items[0];
          return {
            id: item.id,
            title: item.snippet.title,
            description: item.snippet.description,
            thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url || "",
            duration: parseDuration(item.contentDetails?.duration || ""),
            views: parseInt(item.statistics?.viewCount || "0", 10),
            publishedText: new Date(item.snippet.publishedAt).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric"
            }),
            channelName: item.snippet.channelTitle,
            channelId: item.snippet.channelId
          };
        }
      }
    } catch (e) {
      console.warn(`YouTube API video details failed for ID ${videoId}, falling back to Invidious:`, e);
    }
  }

  // Fallback to Invidious
  const details = await getInvidiousVideo(videoId);
  if (!details) return null;
  return {
    id: details.videoId,
    title: details.title,
    description: details.description,
    thumbnail: details.videoThumbnails?.find(t => t.quality === "high" || t.quality === "medium")?.url || 
               details.videoThumbnails?.[0]?.url || `https://img.youtube.com/vi/${details.videoId}/0.jpg`,
    duration: details.lengthSeconds,
    views: details.viewCount,
    publishedText: details.publishedText,
    channelName: details.author,
    channelId: details.authorId
  };
}

export async function fetchChannelDetails(channelId: string): Promise<UnifiedChannel | null> {
  if (YOUTUBE_API_KEY) {
    try {
      const res = await fetch(
        `${YOUTUBE_API_BASE}/channels?part=snippet,statistics,brandingSettings&id=${channelId}&key=${YOUTUBE_API_KEY}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.items && data.items.length > 0) {
          const item = data.items[0];
          return {
            id: item.id,
            name: item.snippet.title,
            thumbnail: item.snippet.thumbnails?.default?.url || item.snippet.thumbnails?.high?.url || "",
            subscribers: formatSubscribers(item.statistics?.subscriberCount || 0),
            description: item.snippet.description || "",
            banner: item.brandingSettings?.image?.bannerExternalUrl || undefined
          };
        }
      }
    } catch (e) {
      console.warn(`YouTube API channel details failed for ID ${channelId}, falling back to Invidious:`, e);
    }
  }

  // Fallback to Invidious
  const details = await getInvidiousChannel(channelId);
  if (!details) return null;
  return {
    id: details.authorId,
    name: details.author,
    thumbnail: details.authorThumbnails?.[0]?.url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(details.author)}`,
    subscribers: formatSubscribers(details.subCount),
    description: details.description || "",
    banner: details.banner?.image
  };
}

export async function fetchChannelVideos(channelId: string): Promise<UnifiedVideo[]> {
  if (YOUTUBE_API_KEY) {
    try {
      const res = await fetch(
        `${YOUTUBE_API_BASE}/search?part=snippet&channelId=${channelId}&maxResults=24&order=date&type=video&key=${YOUTUBE_API_KEY}`
      );
      if (res.ok) {
        const searchData = await res.json();
        const videoIds = searchData.items.map((item: any) => item.id.videoId).join(",");
        
        const detailsRes = await fetch(
          `${YOUTUBE_API_BASE}/videos?part=contentDetails,statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`
        );
        
        const detailsMap: Record<string, { duration: number, views: number }> = {};
        if (detailsRes.ok) {
          const detailsData = await detailsRes.json();
          detailsData.items.forEach((item: any) => {
            detailsMap[item.id] = {
              duration: parseDuration(item.contentDetails?.duration || ""),
              views: parseInt(item.statistics?.viewCount || "0", 10)
            };
          });
        }

        return searchData.items.map((item: any) => ({
          id: item.id.videoId,
          title: item.snippet.title,
          description: item.snippet.description,
          thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.high?.url || "",
          duration: detailsMap[item.id.videoId]?.duration || 0,
          views: detailsMap[item.id.videoId]?.views || 0,
          publishedText: new Date(item.snippet.publishedAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
          }),
          channelName: item.snippet.channelTitle,
          channelId: item.snippet.channelId
        }));
      }
    } catch (e) {
      console.warn(`YouTube API channel videos failed for ID ${channelId}, falling back to Invidious:`, e);
    }
  }

  // Fallback to Invidious
  const videos = await getInvidiousChannelVideos(channelId);
  return videos.map(item => ({
    id: item.videoId,
    title: item.title,
    description: item.description || "",
    thumbnail: item.videoThumbnails?.find(t => t.quality === "medium" || t.quality === "high")?.url || 
               item.videoThumbnails?.[0]?.url || `https://img.youtube.com/vi/${item.videoId}/0.jpg`,
    duration: item.lengthSeconds,
    views: item.viewCount,
    publishedText: item.publishedText,
    channelName: item.author,
    channelId: item.authorId
  }));
}
