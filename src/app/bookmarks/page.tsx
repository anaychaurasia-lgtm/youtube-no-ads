"use client";

import React, { useState, useEffect } from "react";
import PageShell from "@/components/PageShell";
import VideoCard from "@/components/VideoCard";
import { getStoredWatchLater, StoredVideo, removeVideoFromWatchLater } from "@/lib/storage";
import { Bookmark, Clock, Trash2 } from "lucide-react";
import Link from "next/link";

export default function Bookmarks() {
  const [savedVideos, setSavedVideos] = useState<StoredVideo[]>([]);
  const [loading, setLoading] = useState(true);

  // Load Watch Later videos on mount
  useEffect(() => {
    function loadWatchLater() {
      setLoading(true);
      const watchLater = getStoredWatchLater();
      // Sort chronologically (most recently bookmarked first)
      const sorted = [...watchLater].sort((a, b) => b.bookmarkedAt - a.bookmarkedAt);
      setSavedVideos(sorted);
      setLoading(false);
    }

    loadWatchLater();

    // Listen to changes in other views
    const handleStorageChange = () => {
      loadWatchLater();
    };
    window.addEventListener("watchlater_changed", handleStorageChange);
    return () => window.removeEventListener("watchlater_changed", handleStorageChange);
  }, []);

  const handleRemove = (videoId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = removeVideoFromWatchLater(videoId);
    // Sort updated
    const sorted = [...updated].sort((a, b) => b.bookmarkedAt - a.bookmarkedAt);
    setSavedVideos(sorted);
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
            <Clock className="h-6 w-6 text-red-500 fill-red-500/10" />
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">
              Watch Later / Saved Videos
            </h1>
          </div>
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
        ) : savedVideos.length === 0 ? (
          /* Watch Later Onboarding Panel */
          <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/10 p-12 text-center max-w-lg mx-auto flex flex-col items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-zinc-500 border border-zinc-800">
              <Bookmark className="h-6 w-6 text-zinc-500" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-zinc-200 font-bold text-lg">Your Library is Empty</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Add interesting videos to your Watch Later list while browsing or watching. Everything is stored locally in your browser so your history remains 100% private.
              </p>
            </div>
            <Link
              href="/"
              className="flex items-center justify-center rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-600/10 mt-2"
            >
              Discover Videos
            </Link>
          </div>
        ) : (
          /* Bookmarks Grid Feed */
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {savedVideos.map((video) => (
              <div key={video.id} className="relative group/wrapper">
                <VideoCard video={video} />
                
                {/* Trash overlay button to instantly remove */}
                <button
                  onClick={(e) => handleRemove(video.id, e)}
                  className="absolute top-4 right-4 bg-zinc-950/80 border border-zinc-800 hover:bg-red-600 hover:text-white text-zinc-400 p-2 rounded-xl backdrop-blur-md opacity-0 group-hover/wrapper:opacity-100 transition-all duration-200 cursor-pointer shadow-xl z-20"
                  title="Remove from Watch Later"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

      </div>
    </PageShell>
  );
}
