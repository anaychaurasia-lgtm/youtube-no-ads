"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Tv, Bookmark, Clock, Flame, Info } from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  const navigation = [
    { name: "Home", href: "/", icon: Home },
    { name: "Subscriptions", href: "/subscriptions", icon: Tv },
    { name: "Watch Later", href: "/bookmarks", icon: Clock },
  ];

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden transition-opacity"
        />
      )}

      {/* Sidebar Panel Container */}
      <aside className={`
        fixed top-16 bottom-0 left-0 z-40 w-64 border-r border-zinc-800/40 bg-zinc-950 px-4 py-6
        transform transition-transform duration-300 ease-in-out md:translate-x-0 md:sticky
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        <div className="flex h-full flex-col justify-between">
          <nav className="space-y-1.5">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={onClose}
                  className={`
                    flex items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-medium transition-all group
                    ${active 
                      ? "bg-red-500/10 text-red-500" 
                      : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                    }
                  `}
                >
                  <Icon className={`h-5 w-5 transition-transform duration-200 group-hover:scale-110 ${active ? "text-red-500" : "text-zinc-400 group-hover:text-white"}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}

            <div className="pt-4 border-t border-zinc-800/50 my-4" />

            <div className="px-4 py-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Premium Shell
              </span>
            </div>
            
            <div className="rounded-2xl bg-zinc-900/40 border border-zinc-800/30 p-4 text-xs text-zinc-400 space-y-2 mt-2">
              <div className="flex items-center gap-2 text-zinc-200 font-medium">
                <Flame className="h-4 w-4 text-red-500 animate-pulse" />
                <span>100% Ad-Free</span>
              </div>
              <p className="leading-relaxed">
                Enjoy zero pre-roll, mid-roll, or overlay ads. Playlists, streaming, and metadata are served securely.
              </p>
            </div>
          </nav>

          {/* Footer Info */}
          <div className="text-[11px] text-zinc-500 px-4 leading-normal">
            <div className="flex items-center gap-1 mb-1 font-semibold text-zinc-400">
              <Info className="h-3 w-3" />
              <span>No-Login Privacy</span>
            </div>
            <p>
              Your data remains completely local. Saved bookmarks and channel subscriptions are saved only inside your browser.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
