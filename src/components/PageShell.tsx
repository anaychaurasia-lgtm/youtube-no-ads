"use client";

import React, { useState, Suspense } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

interface PageShellProps {
  children: React.ReactNode;
}

export default function PageShell({ children }: PageShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      {/* Shared Sticky Header wrapped in Suspense to support useSearchParams without static bailing */}
      <Suspense fallback={<div className="h-16 border-b border-zinc-800 bg-zinc-950" />}>
        <Navbar onToggleSidebar={() => setIsSidebarOpen(prev => !prev)} />
      </Suspense>
      
      {/* Navigation Layout Panel */}
      <div className="flex flex-1">
        <Sidebar 
          isOpen={isSidebarOpen} 
          onClose={() => setIsSidebarOpen(false)} 
        />
        
        {/* Main Content Pane */}
        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 max-w-7xl mx-auto w-full transition-all">
          {children}
        </main>
      </div>
    </div>
  );
}
