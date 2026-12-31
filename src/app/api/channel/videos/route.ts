import { NextResponse } from "next/server";
import { fetchChannelVideos } from "@/lib/youtube";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing channel ID parameter 'id'" }, { status: 400 });
  }

  try {
    const videos = await fetchChannelVideos(id);
    return NextResponse.json(videos);
  } catch (error) {
    console.error(`API Error in /api/channel/videos for ID ${id}:`, error);
    return NextResponse.json(
      { error: "Failed to fetch channel videos on server" },
      { status: 500 }
    );
  }
}
