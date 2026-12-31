"use client";

import React, { useState, useEffect } from "react";
import { Search, Play, Bookmark, FolderHeart, Menu, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

interface NavbarProps {
  onToggleSidebar?: () => void;
}

export default function Navbar({ onToggleSidebar }: NavbarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");

  // Sync search input with URL search param
  useEffect(() => {
    const q = searchParams.get("q");
    if (q) setSearchQuery(q);
  }, [searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between px-4 md:px-6">
        
        {/* Left Section: Logo & Toggle */}
        <div className="flex items-center gap-3">
          {onToggleSidebar && (
            <button 
              onClick={onToggleSidebar}
              className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800/50 hover:text-white transition-colors md:hidden"
              aria-label="Toggle Sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 shadow-[0_0_15px_rgba(239,68,68,0.4)] group-hover:scale-105 transition-all">
              <Play className="h-5 w-5 fill-white text-white translate-x-[1px]" />
            </div>
            <span className="hidden sm:inline-block font-sans text-xl font-bold tracking-tight text-white group-hover:text-red-500 transition-colors">
              AdFree<span className="text-red-500 group-hover:text-white transition-colors">Tube</span>
            </span>
          </Link>
        </div>

        {/* Center Section: Search Bar */}
        <form 
          onSubmit={handleSearchSubmit} 
          className="flex flex-1 max-w-lg items-center gap-0 px-4"
        >
          <div className="relative w-full flex items-center">
            <input
              type="text"
              placeholder="Search ad-free videos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 rounded-l-full bg-zinc-900 border border-zinc-800 pl-4 pr-10 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-600/80 focus:ring-1 focus:ring-red-600/20 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 text-zinc-500 hover:text-zinc-300 p-0.5 rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="flex h-10 items-center justify-center rounded-r-full border-y border-r border-zinc-800 bg-zinc-800/50 px-5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-all cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        {/* Right Section: Icons / Shortcuts */}
        <div className="flex items-center gap-1 md:gap-2">
          <Link
            href="/subscriptions"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-900 hover:text-white transition-all"
            title="Subscriptions"
          >
            <FolderHeart className="h-5 w-5" />
          </Link>
          <Link
            href="/bookmarks"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-900 hover:text-white transition-all"
            title="Bookmarked / Watch Later"
          >
            <Bookmark className="h-5 w-5" />
          </Link>
        </div>

      </div>
    </header>
  );
}
