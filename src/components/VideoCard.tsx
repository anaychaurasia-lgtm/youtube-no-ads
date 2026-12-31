"use client";

import React from "react";
import Link from "next/link";
import { Play, Eye, Calendar, Clock } from "lucide-react";
import { UnifiedVideo, formatViews, formatDuration } from "@/lib/youtube";

interface VideoCardProps {
  video: UnifiedVideo;
}

export default function VideoCard({ video }: VideoCardProps) {
  // Safe parsing for title/description HTML entities
  const decodeEntities = (html: string) => {
    if (typeof window === "undefined") return html;
    const txt = document.createElement("textarea");
    txt.innerHTML = html;
    return txt.value;
  };

  const title = decodeEntities(video.title);

  return (
    <div className="group flex flex-col gap-2.5 rounded-2xl bg-zinc-900/10 hover:bg-zinc-900/30 p-2.5 border border-transparent hover:border-zinc-800/40 transition-all duration-300">
      
      {/* Video Thumbnail Section */}
      <Link 
        href={`/watch?v=${video.id}`}
        className="relative aspect-video w-full overflow-hidden rounded-xl bg-zinc-800 shadow-md group-hover:shadow-[0_8px_30px_rgb(0,0,0,0.4)] transition-all duration-300 cursor-pointer"
      >
        <img
          src={video.thumbnail}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
          onError={(e) => {
            // Fallback thumbnail if loading fails
            (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`;
          }}
        />
        
        {/* Play Overlay Hover Effect */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity duration-300 backdrop-blur-[1px]">
          <div className="flex h-11 w-11 scale-90 group-hover:scale-100 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition-transform duration-300">
            <Play className="h-5 w-5 fill-white translate-x-[1px]" />
          </div>
        </div>

        {/* Video Duration Badge */}
        {video.duration > 0 && (
          <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-md bg-zinc-950/85 px-1.5 py-0.5 text-[11px] font-bold text-zinc-100 backdrop-blur-sm border border-zinc-800/30">
            <Clock className="h-3 w-3 text-red-500" />
            <span>{formatDuration(video.duration)}</span>
          </div>
        )}
      </Link>

      {/* Video Details Info Section */}
      <div className="flex gap-3 px-1 pt-0.5">
        
        {/* Mock Channel Avatar */}
        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-zinc-800 border border-zinc-700/40">
          <img
            src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(video.channelName)}&backgroundColor=b91c1c,f43f5e,dc2626`}
            alt={video.channelName}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Title, Channel and Metadata */}
        <div className="flex flex-col gap-1 min-w-0">
          <Link 
            href={`/watch?v=${video.id}`}
            className="font-sans text-sm font-semibold text-zinc-100 line-clamp-2 leading-snug group-hover:text-red-400 transition-colors cursor-pointer"
            title={title}
          >
            {title}
          </Link>

          <div className="flex flex-col gap-0.5">
            <span className="font-sans text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors truncate">
              {video.channelName}
            </span>

            <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-zinc-500 font-medium">
              <span className="flex items-center gap-0.5">
                <Eye className="h-3.5 w-3.5" />
                {formatViews(video.views)}
              </span>
              <span className="text-zinc-600">•</span>
              <span className="flex items-center gap-0.5">
                <Calendar className="h-3.5 w-3.5" />
                {video.publishedText}
              </span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
