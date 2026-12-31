"use client";

import { UnifiedVideo } from "./youtube";

export interface LocalChannel {
  id: string;
  name: string;
  thumbnail: string;
  subscribedAt: number;
}

const STORAGE_KEYS = {
  SUBSCRIPTIONS: "tubeshield_subscriptions_v1",
  WATCH_LATER: "tubeshield_watchlater_v1",
};

// 1. Subscriptions Storage Helpers
export function getStoredSubscriptions(): LocalChannel[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SUBSCRIPTIONS);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Error reading subscriptions from local storage:", e);
    return [];
  }
}

export function subscribeToChannel(channel: Omit<LocalChannel, "subscribedAt">): LocalChannel[] {
  if (typeof window === "undefined") return [];
  try {
    const current = getStoredSubscriptions();
    if (current.some(c => c.id === channel.id)) return current;
    
    const updated = [...current, { ...channel, subscribedAt: Date.now() }];
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(updated));
    
    // Dispatch custom event to notify other mounted components in the tab
    window.dispatchEvent(new Event("subscriptions_changed"));
    return updated;
  } catch (e) {
    console.error("Error subscribing to channel:", e);
    return [];
  }
}

export function unsubscribeFromChannel(channelId: string): LocalChannel[] {
  if (typeof window === "undefined") return [];
  try {
    const current = getStoredSubscriptions();
    const updated = current.filter(c => c.id !== channelId);
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(updated));
    
    // Dispatch custom event
    window.dispatchEvent(new Event("subscriptions_changed"));
    return updated;
  } catch (e) {
    console.error("Error unsubscribing from channel:", e);
    return [];
  }
}

export function isChannelSubscribed(channelId: string): boolean {
  if (typeof window === "undefined") return false;
  const current = getStoredSubscriptions();
  return current.some(c => c.id === channelId);
}


// 2. Bookmarks / Watch Later Storage Helpers
export interface StoredVideo extends UnifiedVideo {
  bookmarkedAt: number;
}

export function getStoredWatchLater(): StoredVideo[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(STORAGE_KEYS.WATCH_LATER);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Error reading Watch Later from local storage:", e);
    return [];
  }
}

export function addVideoToWatchLater(video: UnifiedVideo): StoredVideo[] {
  if (typeof window === "undefined") return [];
  try {
    const current = getStoredWatchLater();
    if (current.some(v => v.id === video.id)) return current;

    const updated = [...current, { ...video, bookmarkedAt: Date.now() }];
    localStorage.setItem(STORAGE_KEYS.WATCH_LATER, JSON.stringify(updated));

    window.dispatchEvent(new Event("watchlater_changed"));
    return updated;
  } catch (e) {
    console.error("Error adding to Watch Later:", e);
    return [];
  }
}

export function removeVideoFromWatchLater(videoId: string): StoredVideo[] {
  if (typeof window === "undefined") return [];
  try {
    const current = getStoredWatchLater();
    const updated = current.filter(v => v.id !== videoId);
    localStorage.setItem(STORAGE_KEYS.WATCH_LATER, JSON.stringify(updated));

    window.dispatchEvent(new Event("watchlater_changed"));
    return updated;
  } catch (e) {
    console.error("Error removing from Watch Later:", e);
    return [];
  }
}

export function isVideoInWatchLater(videoId: string): boolean {
  if (typeof window === "undefined") return false;
  const current = getStoredWatchLater();
  return current.some(v => v.id === videoId);
}
