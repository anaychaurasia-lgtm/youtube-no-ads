"use client";

import React, { useState, useEffect } from "react";
import PageShell from "@/components/PageShell";
import VideoCard from "@/components/VideoCard";
import { UnifiedVideo } from "@/lib/youtube";
import { Flame, Loader2, Sparkles } from "lucide-react";

export default function Home() {
  const [videos, setVideos] = useState<UnifiedVideo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTrending() {
      try {
        const res = await fetch("/api/trending");
        if (!res.ok) throw new Error("Failed to load trending");
        const trending = await res.json();
        setVideos(trending);
      } catch (err) {
        console.error("Error loading trending content:", err);
      } finally {
        setLoading(false);
      }
    }

    loadTrending();
  }, []);

  return (
    <PageShell>
      <div className="space-y-8">
        
        {/* Welcome Premium Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-red-900/40 via-red-950/20 to-zinc-900 border border-red-500/10 p-6 md:p-8">
          <div className="absolute right-0 top-0 h-full w-1/3 opacity-10 bg-[radial-gradient(circle_at_top_right,var(--color-accent),transparent)]" />
          <div className="max-w-xl space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold text-red-500 border border-red-500/10">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              <span>Sleek YouTube Client</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white leading-tight">
              Enjoy 100% Ad-Free Video Streaming & Privacy
            </h1>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Bypass video ads, trackers, and page bloat. Watch your favorite content with a premium custom video player, custom shortcuts, and direct local subscriptions.
            </p>
          </div>
        </div>

        {/* Trending Section Header */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/10 text-red-500 border border-red-500/5">
              <Flame className="h-5 w-5 fill-red-500/10" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Trending Now
            </h2>
          </div>

          {loading ? (
            /* Elegant Skeleton Loading Grid */
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex flex-col gap-3 rounded-2xl bg-zinc-900/30 p-2.5 border border-zinc-900/50 animate-pulse">
                  <div className="aspect-video w-full rounded-xl bg-zinc-800/80" />
                  <div className="flex gap-3 px-1">
                    <div className="h-9 w-9 shrink-0 rounded-xl bg-zinc-800/80" />
                    <div className="flex-1 space-y-2 py-0.5">
                      <div className="h-4 rounded bg-zinc-800/80 w-11/12" />
                      <div className="h-3.5 rounded bg-zinc-800/80 w-2/3" />
                      <div className="h-3 rounded bg-zinc-800/80 w-1/2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : videos.length > 0 ? (
            /* Videos Grid list */
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {videos.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          ) : (
            /* Fallback empty message */
            <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
              <Loader2 className="h-8 w-8 text-zinc-600 animate-spin" />
              <span className="text-zinc-500 text-sm font-medium">
                No videos available right now. Trying alternative streaming nodes...
              </span>
            </div>
          )}
        </div>

      </div>
    </PageShell>
  );
}
