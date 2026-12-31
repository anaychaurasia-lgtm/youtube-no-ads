"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import PageShell from "@/components/PageShell";
import CustomPlayer from "@/components/CustomPlayer";
import VideoCard from "@/components/VideoCard";
import { UnifiedVideo, formatViews } from "@/lib/youtube";
import { 
  isChannelSubscribed, subscribeToChannel, unsubscribeFromChannel,
  isVideoInWatchLater, addVideoToWatchLater, removeVideoFromWatchLater
} from "@/lib/storage";
import { 
  Bookmark, BookmarkCheck, Heart, HeartOff, Eye, Calendar, 
  ChevronDown, ChevronUp, Loader2, Play 
} from "lucide-react";

function WatchContent() {
  const searchParams = useSearchParams();
  const videoId = searchParams.get("v") || "";

  // Video State
  const [video, setVideo] = useState<UnifiedVideo | null>(null);
  const [loading, setLoading] = useState(true);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  // Recommendations
  const [recommendations, setRecommendations] = useState<UnifiedVideo[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(true);

  // Storage / User States
  const [isSubbed, setIsSubbed] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isTheaterMode, setIsTheaterMode] = useState(false);

  // 1. Fetch video details on mount / ID change
  useEffect(() => {
    if (!videoId) return;
    
    async function loadVideo() {
      setLoading(true);
      setLoadingRecs(true);
      try {
        const detailsRes = await fetch(`/api/video?id=${videoId}`);
        if (!detailsRes.ok) throw new Error("Failed to load video details");
        const details = await detailsRes.json() as UnifiedVideo;
        
        if (details) {
          setVideo(details);
          
          // Verify user subscriptions and bookmark state
          setIsSubbed(isChannelSubscribed(details.channelId));
          setIsBookmarked(isVideoInWatchLater(details.id));
          
          // Fetch channel videos as recommendation source (highly relevant!)
          const recsRes = await fetch(`/api/channel/videos?id=${details.channelId}`);
          if (recsRes.ok) {
            const recs = await recsRes.json() as UnifiedVideo[];
            // Filter out current video
            setRecommendations(recs.filter(r => r.id !== videoId).slice(0, 10));
          }
        }
      } catch (err) {
        console.error("Error loading watch details:", err);
      } finally {
        setLoading(false);
        setLoadingRecs(false);
      }
    }

    loadVideo();
  }, [videoId]);

  // Sync sub/bookmark states on trigger
  const handleSubscribeToggle = () => {
    if (!video) return;
    if (isSubbed) {
      unsubscribeFromChannel(video.channelId);
      setIsSubbed(false);
    } else {
      subscribeToChannel({
        id: video.channelId,
        name: video.channelName,
        thumbnail: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(video.channelName)}`
      });
      setIsSubbed(true);
    }
  };

  const handleBookmarkToggle = () => {
    if (!video) return;
    if (isBookmarked) {
      removeVideoFromWatchLater(video.id);
      setIsBookmarked(false);
    } else {
      addVideoToWatchLater(video);
      setIsBookmarked(true);
    }
  };

  if (!videoId) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center gap-2">
        <Play className="h-10 w-10 text-red-500 animate-pulse" />
        <h3 className="text-zinc-100 font-bold text-lg">No Video Selected</h3>
        <p className="text-zinc-500 text-sm max-w-xs">Use the search bar or go back home to choose a video to watch.</p>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-6 ${isTheaterMode ? "w-full max-w-none px-0" : ""}`}>
      
      {/* 2-Column Grid Layout: Player + Recommendations */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 ${isTheaterMode ? "lg:gap-0" : ""}`}>
        
        {/* Left Column: Player & Meta */}
        <div className={`
          flex flex-col gap-4 
          ${isTheaterMode ? "lg:col-span-12" : "lg:col-span-8"}
        `}>
          <CustomPlayer 
            videoId={videoId} 
            isTheaterMode={isTheaterMode}
            onToggleTheater={() => setIsTheaterMode(prev => !prev)}
          />

          {/* Under-player details inside normal view width container */}
          <div className={`flex flex-col gap-4 mt-2 ${isTheaterMode ? "max-w-7xl mx-auto w-full px-4 md:px-8" : ""}`}>
            
            {loading ? (
              // Loading Title Details Skeleton
              <div className="space-y-3 animate-pulse">
                <div className="h-6 rounded bg-zinc-900 w-11/12" />
                <div className="h-4 rounded bg-zinc-900 w-1/4" />
                <div className="flex items-center gap-4 pt-2">
                  <div className="h-10 w-10 rounded-xl bg-zinc-900" />
                  <div className="h-9 rounded bg-zinc-900 w-24" />
                  <div className="h-9 rounded bg-zinc-900 w-32" />
                </div>
              </div>
            ) : video ? (
              <>
                {/* Title */}
                <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white leading-snug">
                  {video.title}
                </h1>

                {/* Engagement Bar (Channel Info + Sub + Bookmark) */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-1.5 border-b border-zinc-800/40">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-zinc-800 border border-zinc-700/30">
                      <img
                        src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(video.channelName)}&backgroundColor=b91c1c,f43f5e,dc2626`}
                        alt={video.channelName}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-zinc-100 truncate text-sm md:text-base">
                        {video.channelName}
                      </span>
                      <span className="text-zinc-500 text-xs">
                        Local Subscriber Aggregation Enabled
                      </span>
                    </div>
                    
                    {/* Subscribe Button */}
                    <button
                      onClick={handleSubscribeToggle}
                      className={`
                        ml-4 flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all duration-200 cursor-pointer
                        ${isSubbed 
                          ? "bg-zinc-800 text-zinc-400 hover:bg-zinc-700/80 hover:text-white" 
                          : "bg-red-600 text-white hover:bg-red-700 shadow-md shadow-red-600/10"
                        }
                      `}
                    >
                      {isSubbed ? <HeartOff className="h-4 w-4" /> : <Heart className="h-4 w-4 fill-white" />}
                      <span>{isSubbed ? "Subscribed" : "Subscribe"}</span>
                    </button>
                  </div>

                  {/* Bookmark Button */}
                  <button
                    onClick={handleBookmarkToggle}
                    className={`
                      flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold border transition-all cursor-pointer
                      ${isBookmarked 
                        ? "border-red-500/30 bg-red-500/10 text-red-500 hover:bg-red-500/15" 
                        : "border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                      }
                    `}
                  >
                    {isBookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                    <span>{isBookmarked ? "In Watch Later" : "Watch Later"}</span>
                  </button>
                </div>

                {/* Collapsible Video Description Accordion */}
                <div className="rounded-2xl bg-zinc-900/40 border border-zinc-800/30 p-4">
                  <div className="flex items-center justify-between text-xs text-zinc-400 font-semibold mb-3">
                    <div className="flex items-center gap-3.5">
                      <span className="flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        {formatViews(video.views)}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {video.publishedText}
                      </span>
                    </div>
                    
                    <button 
                      onClick={() => setDescriptionExpanded(prev => !prev)}
                      className="flex items-center gap-1 text-red-400 hover:text-red-300 transition-colors cursor-pointer text-xs"
                    >
                      <span>{descriptionExpanded ? "Show less" : "Show more"}</span>
                      {descriptionExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>

                  <p className={`
                    text-zinc-300 text-sm whitespace-pre-wrap leading-relaxed break-words font-sans
                    ${descriptionExpanded ? "" : "line-clamp-3"}
                  `}>
                    {video.description || "No description provided for this video."}
                  </p>
                </div>
              </>
            ) : (
              <div className="text-zinc-500 text-center py-6 text-sm">
                Could not retrieve details for this video. Stream can still be played above.
              </div>
            )}

          </div>
        </div>

        {/* Right Column: Recommended Videos (Only display if not in theater mode or as sidebar below) */}
        <div className={`
          flex flex-col gap-5
          ${isTheaterMode ? "lg:col-span-12 max-w-7xl mx-auto w-full px-4 md:px-8 mt-6" : "lg:col-span-4"}
        `}>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-wider uppercase text-zinc-500">
              Up Next
            </span>
          </div>

          {loadingRecs ? (
            /* recommendations Skeleton loader */
            <div className="flex flex-col gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-3 bg-zinc-900/10 p-2 rounded-xl animate-pulse">
                  <div className="aspect-video h-20 rounded-lg bg-zinc-900" />
                  <div className="flex-1 space-y-1.5 py-1">
                    <div className="h-3.5 rounded bg-zinc-900 w-full" />
                    <div className="h-3 rounded bg-zinc-900 w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : recommendations.length > 0 ? (
            /* recommendations grid list */
            <div className={`
              ${isTheaterMode 
                ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6" 
                : "flex flex-col gap-4"}
            `}>
              {recommendations.map((rec) => (
                isTheaterMode ? (
                  <VideoCard key={rec.id} video={rec} />
                ) : (
                  // Compact horizontal recommendation card for sidebar
                  <div 
                    key={rec.id} 
                    className="group flex gap-3 rounded-xl bg-zinc-900/10 hover:bg-zinc-900/40 p-2 border border-transparent hover:border-zinc-800/20 transition-all duration-300"
                  >
                    <a 
                      href={`/watch?v=${rec.id}`}
                      className="relative aspect-video h-20 w-32 shrink-0 overflow-hidden rounded-lg bg-zinc-800 cursor-pointer"
                    >
                      <img
                        src={rec.thumbnail}
                        alt={rec.title}
                        className="h-full w-full object-cover"
                      />
                    </a>
                    
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <a 
                        href={`/watch?v=${rec.id}`}
                        className="text-xs font-semibold text-zinc-100 line-clamp-2 leading-snug group-hover:text-red-400 transition-colors cursor-pointer"
                        title={rec.title}
                      >
                        {rec.title}
                      </a>
                      <span className="text-[10px] text-zinc-400 truncate">{rec.channelName}</span>
                      <span className="text-[9px] text-zinc-500 font-medium">{formatViews(rec.views)}</span>
                    </div>
                  </div>
                )
              ))}
            </div>
          ) : (
            <div className="text-zinc-600 text-center py-6 text-xs border border-dashed border-zinc-800 rounded-xl">
              No recommendations resolved for this feed.
            </div>
          )}
        </div>

      </div>

    </div>
  );
}

export default function Watch() {
  return (
    <PageShell>
      <Suspense fallback={
        <div className="flex h-[50vh] items-center justify-center">
          <Loader2 className="h-8 w-8 text-red-500 animate-spin" />
        </div>
      }>
        <WatchContent />
      </Suspense>
    </PageShell>
  );
}
