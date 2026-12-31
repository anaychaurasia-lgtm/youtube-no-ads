"use client";

import React, { useState, useEffect } from "react";
import PageShell from "@/components/PageShell";
import VideoCard from "@/components/VideoCard";
import { UnifiedVideo } from "@/lib/youtube";
import { getStoredSubscriptions, LocalChannel, unsubscribeFromChannel } from "@/lib/storage";
import { Heart, Loader2, Sparkles, HeartOff } from "lucide-react";
import Link from "next/link";

export default function Subscriptions() {
  const [channels, setChannels] = useState<LocalChannel[]>([]);
  const [videos, setVideos] = useState<UnifiedVideo[]>([]);
  const [loading, setLoading] = useState(true);

  // Load subscriptions on mount
  useEffect(() => {
    async function loadSubscriptionsData() {
      setLoading(true);
      const subs = getStoredSubscriptions();
      setChannels(subs);

      if (subs.length === 0) {
        setVideos([]);
        setLoading(false);
        return;
      }

      try {
        // Fetch latest videos from all subscribed channels in parallel!
        const channelsVideosPromise = subs.map(channel => 
          fetch(`/api/channel/videos?id=${channel.id}`)
            .then(async res => {
              if (!res.ok) throw new Error();
              const items = await res.json() as UnifiedVideo[];
              return items.slice(0, 6); // Grab latest 6 videos per channel
            })
            .catch(() => [] as UnifiedVideo[]) // catch errors for specific channels gracefully
        );

        const results = await Promise.all(channelsVideosPromise);
        
        // Flatten and interleave/combine
        const combined = results.flat();
        
        // Shuffle or sort if date string parse is reliable, otherwise keep grouped/interleaved
        setVideos(combined);
      } catch (err) {
        console.error("Error loading subscription videos:", err);
      } finally {
        setLoading(false);
      }
    }

    loadSubscriptionsData();

    // Listen to changes in subscriptions in other views (e.g. watch page)
    const handleStorageChange = () => {
      loadSubscriptionsData();
    };
    window.addEventListener("subscriptions_changed", handleStorageChange);
    return () => window.removeEventListener("subscriptions_changed", handleStorageChange);
  }, []);

  const handleUnsub = (channelId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = unsubscribeFromChannel(channelId);
    setChannels(updated);
    if (updated.length === 0) {
      setVideos([]);
    }
  };

  return (
    <PageShell>
      <div className="space-y-8">
        
        {/* Header Title */}
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
            User Hub
          </span>
          <div className="flex items-center gap-2">
            <Heart className="h-6 w-6 text-red-500 fill-red-500/10" />
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">
              My Subscriptions
            </h1>
          </div>
        </div>

        {channels.length === 0 ? (
          /* Subscription Onboarding Panel */
          <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/10 p-12 text-center max-w-lg mx-auto flex flex-col items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-zinc-500 border border-zinc-800">
              <Heart className="h-6 w-6 text-zinc-500" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-zinc-200 font-bold text-lg">No Subscriptions Yet</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Subscribe to your favorite channels while watching videos. They will appear here completely ad-free and without needing any Google account!
              </p>
            </div>
            <Link
              href="/"
              className="flex items-center justify-center rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-600/10 mt-2"
            >
              Explore Trending Videos
            </Link>
          </div>
        ) : (
          <>
            {/* Top Row: Subscribed Channel List Row */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Subscribed Channels ({channels.length})
              </span>
              
              <div className="flex gap-4 overflow-x-auto py-2.5 px-1 scrollbar-thin">
                {channels.map((channel) => (
                  <div
                    key={channel.id}
                    className="relative flex flex-col items-center gap-2 rounded-2xl bg-zinc-900/20 border border-zinc-800/40 p-3 min-w-[110px] text-center hover:bg-zinc-900/60 transition-colors group"
                  >
                    <div className="h-12 w-12 overflow-hidden rounded-full border border-zinc-700 bg-zinc-800 shadow-md">
                      <img
                        src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(channel.name)}`}
                        alt={channel.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-zinc-300 truncate max-w-[90px]" title={channel.name}>
                      {channel.name}
                    </span>
                    
                    {/* Unsubscribe Quick Hover Button */}
                    <button 
                      onClick={(e) => handleUnsub(channel.id, e)}
                      className="absolute -top-1.5 -right-1.5 bg-zinc-800 text-zinc-400 hover:text-red-500 rounded-full p-1 border border-zinc-700 opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer shadow-lg"
                      title="Unsubscribe"
                    >
                      <HeartOff className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Combined Subscription Feed Section */}
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-red-500" />
                <h2 className="text-base font-bold text-zinc-300">
                  Latest Uploads
                </h2>
              </div>

              {loading ? (
                /* Skeletons */
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex flex-col gap-3 rounded-2xl bg-zinc-900/30 p-2.5 border border-zinc-900/50 animate-pulse">
                      <div className="aspect-video w-full rounded-xl bg-zinc-800/80" />
                      <div className="flex gap-3 px-1">
                        <div className="h-9 w-9 shrink-0 rounded-xl bg-zinc-800/80" />
                        <div className="flex-1 space-y-2 py-0.5">
                          <div className="h-4 rounded bg-zinc-800/80 w-11/12" />
                          <div className="h-3.5 rounded bg-zinc-800/80 w-2/3" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : videos.length > 0 ? (
                /* Videos Grid */
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {videos.map((video) => (
                    <VideoCard key={video.id} video={video} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
                  <Loader2 className="h-8 w-8 text-zinc-600 animate-spin" />
                  <span className="text-zinc-500 text-sm font-medium">
                    Gathering stream feeds from subscription channels...
                  </span>
                </div>
              )}
            </div>
          </>
        )}

      </div>
    </PageShell>
  );
}
