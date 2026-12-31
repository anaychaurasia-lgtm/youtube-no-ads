"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import PageShell from "@/components/PageShell";
import VideoCard from "@/components/VideoCard";
import { UnifiedVideo } from "@/lib/youtube";
import { Search, Loader2 } from "lucide-react";

function SearchContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";

  const [videos, setVideos] = useState<UnifiedVideo[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query) return;

    async function executeSearch() {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (!res.ok) throw new Error("Failed to load search results");
        const results = await res.json();
        setVideos(results);
      } catch (err) {
        console.error("Search execution error:", err);
      } finally {
        setLoading(false);
      }
    }

    executeSearch();
  }, [query]);

  if (!query) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
        <Search className="h-10 w-10 text-zinc-500 animate-pulse" />
        <h3 className="text-zinc-100 font-bold text-lg">Start Searching</h3>
        <p className="text-zinc-400 text-sm max-w-xs">Use the search bar above to look up ad-free YouTube videos, playlists, and channels.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Search Header Info */}
      <div className="flex flex-col gap-1">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
          Search Results
        </span>
        <h2 className="text-lg md:text-xl font-bold text-white">
          Showing results for &ldquo;<span className="text-red-500">{query}</span>&rdquo;
        </h2>
      </div>

      {loading ? (
        /* Search Skeletons */
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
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
        /* Results Grid */
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      ) : (
        /* Empty results state */
        <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
          <Loader2 className="h-8 w-8 text-zinc-600 animate-spin" />
          <span className="text-zinc-500 text-sm font-medium">
            Searching public streaming nodes for clean links...
          </span>
        </div>
      )}

    </div>
  );
}

export default function SearchPage() {
  return (
    <PageShell>
      <Suspense fallback={
        <div className="flex h-[50vh] items-center justify-center">
          <Loader2 className="h-8 w-8 text-red-500 animate-spin" />
        </div>
      }>
        <SearchContent />
      </Suspense>
    </PageShell>
  );
}
