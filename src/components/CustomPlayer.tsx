"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, 
  Settings, Loader2, RotateCcw, AlertCircle, MonitorPlay, Monitor
} from "lucide-react";
import { formatDuration } from "@/lib/youtube";

interface StreamItem {
  url: string;
  quality: string;
  type: string;
  container: string;
}

interface CustomPlayerProps {
  videoId: string;
  isTheaterMode: boolean;
  onToggleTheater: () => void;
}

export default function CustomPlayer({ videoId, isTheaterMode, onToggleTheater }: CustomPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Stream state
  const [streams, setStreams] = useState<StreamItem[]>([]);
  const [selectedStream, setSelectedStream] = useState<StreamItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Playback states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // UI States
  const [showControls, setShowControls] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);

  // 1. Fetch streams from backend API
  useEffect(() => {
    async function loadStreams() {
      setLoading(true);
      setError(null);
      setStreams([]);
      setSelectedStream(null);
      setIsPlaying(false);
      setCurrentTime(0);

      try {
        const response = await fetch(`/api/stream?videoId=${videoId}`);
        if (!response.ok) {
          throw new Error(`Failed to load streams: Status ${response.status}`);
        }
        const data = await response.json();
        
        if (data.streams && data.streams.length > 0) {
          setStreams(data.streams);
          
          // Select 720p or high quality default, otherwise select first available
          const preferred = data.streams.find((s: StreamItem) => s.quality.includes("720") || s.quality === "medium") || data.streams[0];
          setSelectedStream(preferred);
        } else if (data.fallbackUrl) {
          // If no specific streams resolved, use the direct fallback proxy URL
          const fallback: StreamItem = {
            url: data.fallbackUrl,
            quality: "720p (Backup)",
            type: "video/mp4",
            container: "mp4"
          };
          setStreams([fallback]);
          setSelectedStream(fallback);
        } else {
          throw new Error("No playback streams could be resolved.");
        }
      } catch (err) {
        console.error("CustomPlayer load streams error:", err);
        // Direct backup stream construction
        const backupUrl = `https://invidious.flokinet.to/latest_version?id=${videoId}&itag=22`;
        const fallback: StreamItem = {
          url: backupUrl,
          quality: "720p (Direct)",
          type: "video/mp4",
          container: "mp4"
        };
        setStreams([fallback]);
        setSelectedStream(fallback);
      } finally {
        setLoading(false);
      }
    }

    if (videoId) {
      loadStreams();
    }
  }, [videoId]);

  // 2. Play / Pause handlers
  const handlePlayToggle = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(e => console.warn("Autoplay block / playback error:", e));
    }
  };

  // 3. Time Update & buffering handlers
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeeking = () => setIsBuffering(true);
  const handleSeeked = () => setIsBuffering(false);
  const handleWaiting = () => setIsBuffering(true);
  const handlePlaying = () => {
    setIsPlaying(true);
    setIsBuffering(false);
  };
  const handlePause = () => setIsPlaying(false);

  // Seek progress handler
  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
  };

  // Volume slider handlers
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    setIsMuted(vol === 0);
    if (videoRef.current) {
      videoRef.current.volume = vol;
      videoRef.current.muted = vol === 0;
    }
  };

  const handleMuteToggle = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    if (videoRef.current) {
      videoRef.current.muted = nextMute;
      videoRef.current.volume = nextMute ? 0 : volume;
    }
  };

  // Speed handlers
  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    setShowSettings(false);
  };

  // Quality selector
  const handleQualityChange = (stream: StreamItem) => {
    const timeBeforeSwitch = currentTime;
    const wasPlayingBeforeSwitch = isPlaying;
    setSelectedStream(stream);
    setShowSettings(false);
    
    // Smooth transition between quality feeds
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.currentTime = timeBeforeSwitch;
        if (wasPlayingBeforeSwitch) {
          videoRef.current.play().catch(e => console.warn(e));
        }
      }
    }, 100);
  };

  // Fullscreen handlers
  const handleFullscreenToggle = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(err => console.error("Fullscreen request failed:", err));
    } else {
      document.exitFullscreen()
        .then(() => setIsFullscreen(false));
    }
  };

  // Synchronize fullscreen state from esc key
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // 4. Mouse movement idle timeout to hide controls
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
        setShowSettings(false);
      }
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, []);

  // 5. Keyboard shortcuts listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore key events when the user is typing in forms/search inputs
      if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA") {
        return;
      }

      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          handlePlayToggle();
          break;
        case "m":
          e.preventDefault();
          handleMuteToggle();
          break;
        case "f":
          e.preventDefault();
          handleFullscreenToggle();
          break;
        case "t":
          e.preventDefault();
          onToggleTheater();
          break;
        case "arrowleft":
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5);
          }
          break;
        case "arrowright":
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 5);
          }
          break;
        case "arrowup":
          e.preventDefault();
          setVolume(prev => {
            const nextVol = Math.min(1, prev + 0.05);
            if (videoRef.current) {
              videoRef.current.volume = nextVol;
              videoRef.current.muted = false;
            }
            setIsMuted(false);
            return nextVol;
          });
          break;
        case "arrowdown":
          e.preventDefault();
          setVolume(prev => {
            const nextVol = Math.max(0, prev - 0.05);
            if (videoRef.current) {
              videoRef.current.volume = nextVol;
              videoRef.current.muted = nextVol === 0;
            }
            setIsMuted(nextVol === 0);
            return nextVol;
          });
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, duration, volume, isMuted]);

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className={`
        relative overflow-hidden w-full bg-black select-none group
        ${isTheaterMode && !isFullscreen ? "aspect-[21/9] max-h-[80vh]" : "aspect-video"}
        ${isFullscreen ? "h-screen w-screen" : "rounded-2xl shadow-2xl border border-zinc-800/40"}
      `}
    >
      {/* Loading state spinner */}
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/95 gap-3">
          <Loader2 className="h-10 w-10 text-red-500 animate-spin" />
          <span className="text-zinc-300 text-sm font-semibold tracking-wider">
            Resolving ad-free stream feeds...
          </span>
        </div>
      )}

      {/* Error state view */}
      {error && !loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/95 p-6 text-center gap-4">
          <AlertCircle className="h-12 w-12 text-red-500" />
          <div className="space-y-1">
            <h3 className="text-zinc-100 font-bold text-lg">Stream Error</h3>
            <p className="text-zinc-400 text-sm max-w-sm">{error}</p>
          </div>
          <button 
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reload Stream</span>
          </button>
        </div>
      )}

      {/* HTML5 Video element */}
      {selectedStream && (
        <video
          ref={videoRef}
          src={selectedStream.url}
          onClick={handlePlayToggle}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onWaiting={handleWaiting}
          onSeeking={handleSeeking}
          onSeeked={handleSeeked}
          onPlaying={handlePlaying}
          onPause={handlePause}
          className="h-full w-full object-contain cursor-pointer"
          playsInline
          autoPlay
        />
      )}

      {/* Buffering loader ring overlay */}
      {isBuffering && !loading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/10">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-950/60 backdrop-blur-md border border-zinc-800">
            <Loader2 className="h-7 w-7 text-red-500 animate-spin" />
          </div>
        </div>
      )}

      {/* Modern, glassmorphic custom controls drawer overlay */}
      {selectedStream && !loading && (
        <div className={`
          absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-transparent to-black/35 px-4 pb-4 pt-10
          transition-opacity duration-300 pointer-events-none
          ${showControls ? "opacity-100 pointer-events-auto" : "opacity-0"}
        `}>
          
          {/* Controls Bar items */}
          <div className="space-y-3 w-full">
            
            {/* Range slider Progress Bar */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-zinc-300 min-w-[40px]">
                {formatDuration(Math.floor(currentTime))}
              </span>
              <input
                type="range"
                min="0"
                max={duration || 100}
                value={currentTime}
                onChange={handleSeekChange}
                className="w-full cursor-pointer accent-red-500 h-1.5 hover:h-2 transition-all rounded-lg"
              />
              <span className="text-xs font-bold text-zinc-300 min-w-[40px]">
                {formatDuration(Math.floor(duration))}
              </span>
            </div>

            {/* Bottom Row Controls */}
            <div className="flex items-center justify-between">
              
              {/* Play & Sound controls */}
              <div className="flex items-center gap-4">
                <button
                  onClick={handlePlayToggle}
                  className="rounded-lg p-1.5 text-zinc-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  title={isPlaying ? "Pause (Space)" : "Play (Space)"}
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5 fill-zinc-200" />
                  ) : (
                    <Play className="h-5 w-5 fill-zinc-200" />
                  )}
                </button>

                <div className="flex items-center gap-1.5 group/volume">
                  <button
                    onClick={handleMuteToggle}
                    className="rounded-lg p-1.5 text-zinc-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                    title={isMuted ? "Unmute (M)" : "Mute (M)"}
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-5 w-5" />
                    ) : (
                      <Volume2 className="h-5 w-5" />
                    )}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-16 h-1 rounded-lg accent-red-500 bg-white/30 cursor-pointer"
                  />
                </div>
              </div>

              {/* Settings / Mode / Fullscreen controls */}
              <div className="flex items-center gap-2.5 relative">
                
                {/* Settings Toggle Menu */}
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className={`rounded-lg p-1.5 transition-colors cursor-pointer ${showSettings ? "bg-white/10 text-white" : "text-zinc-200 hover:bg-white/10 hover:text-white"}`}
                  title="Settings"
                >
                  <Settings className="h-5 w-5" />
                </button>

                {/* Settings Popover Menu Panel */}
                {showSettings && (
                  <div className="absolute bottom-12 right-24 w-56 rounded-xl bg-zinc-950/90 border border-zinc-800 p-3 shadow-2xl backdrop-blur-md text-zinc-200 flex flex-col gap-2.5 z-50">
                    
                    {/* Quality Submenu */}
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 px-2">Quality</span>
                      <div className="mt-1 max-h-24 overflow-y-auto space-y-0.5">
                        {streams.map((s, i) => (
                          <button
                            key={i}
                            onClick={() => handleQualityChange(s)}
                            className={`w-full text-left text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors hover:bg-white/5 ${selectedStream?.url === s.url ? "text-red-500 bg-red-500/10" : ""}`}
                          >
                            {s.quality} ({s.container})
                          </button>
                        ))}
                      </div>
                    </div>

                    <hr className="border-zinc-800" />

                    {/* Speed Submenu */}
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 px-2">Speed</span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {[0.5, 1, 1.25, 1.5, 2].map((s) => (
                          <button
                            key={s}
                            onClick={() => handleSpeedChange(s)}
                            className={`text-[10px] font-bold px-2 py-1 rounded-md transition-colors hover:bg-white/5 border ${playbackRate === s ? "text-red-500 border-red-500 bg-red-500/5" : "border-zinc-800 text-zinc-300"}`}
                          >
                            {s}x
                          </button>
                        ))}
                      </div>
                    </div>

                  </div>
                )}

                {/* Theater Mode Toggle */}
                <button
                  onClick={onToggleTheater}
                  className="rounded-lg p-1.5 text-zinc-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  title="Theater Mode (T)"
                >
                  {isTheaterMode ? (
                    <Monitor className="h-5 w-5" />
                  ) : (
                    <MonitorPlay className="h-5 w-5" />
                  )}
                </button>

                {/* Fullscreen Toggle */}
                <button
                  onClick={handleFullscreenToggle}
                  className="rounded-lg p-1.5 text-zinc-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  title={isFullscreen ? "Exit Fullscreen (F)" : "Fullscreen (F)"}
                >
                  {isFullscreen ? (
                    <Minimize className="h-5 w-5" />
                  ) : (
                    <Maximize className="h-5 w-5" />
                  )}
                </button>

              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
