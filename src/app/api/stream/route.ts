import { NextResponse } from "next/server";
import { fetchFromInvidious, InvidiousVideo } from "@/lib/invidious";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const videoId = searchParams.get("videoId");

  if (!videoId) {
    return NextResponse.json({ error: "Missing videoId parameter" }, { status: 400 });
  }

  try {
    const videoDetails = await fetchFromInvidious<InvidiousVideo>(`/api/v1/videos/${videoId}`);

    if (!videoDetails) {
      return NextResponse.json({ error: "Video details not found" }, { status: 404 });
    }

    // Extract format streams (combined video + audio, which is easiest to play in HTML5 video element)
    let streams = videoDetails.formatStreams || [];

    // If formatStreams is empty, try to map from adaptiveFormats
    // (Adaptive formats are separate audio and video. Usually HTML5 video tags need combined streams, but sometimes instances don't supply combined streams. We can provide standard streams or fallback to standard Invidious instance player url)
    if (streams.length === 0 && videoDetails.adaptiveFormats) {
      // Find combined streams if possible or map adaptive formats
      streams = videoDetails.adaptiveFormats
        .filter(f => f.type.includes("video/mp4") && f.qualityLabel)
        .map(f => ({
          url: f.url,
          quality: f.qualityLabel || "unknown",
          qualityLabel: f.qualityLabel || "unknown",
          container: f.container || "mp4",
          type: f.type,
          size: ""
        }));
    }

    // If we still don't have streams, try creating standard direct backup streams from general public proxies
    if (streams.length === 0) {
      console.warn(`No streams found for videoId ${videoId} on Invidious, attempting direct proxy link`);
    }

    return NextResponse.json({
      title: videoDetails.title,
      videoId: videoDetails.videoId,
      author: videoDetails.author,
      authorId: videoDetails.authorId,
      lengthSeconds: videoDetails.lengthSeconds,
      streams: streams.map(s => ({
        url: s.url,
        quality: s.qualityLabel || s.quality,
        type: s.type,
        container: s.container
      }))
    });

  } catch (error) {
    console.error(`Error resolving video stream for ID ${videoId}:`, error);
    
    // As a failover, construct a streaming url from a default public proxy instance
    return NextResponse.json({
      error: "Failed to resolve streams from Invidious",
      details: error instanceof Error ? error.message : "Unknown error",
      // We can also return a fallback direct link
      fallbackUrl: `https://invidious.flokinet.to/latest_version?id=${videoId}&itag=22` // Itag 22 is 720p MP4
    }, { status: 500 });
  }
}
