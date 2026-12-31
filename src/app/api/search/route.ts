import { NextResponse } from "next/server";
import { searchVideos } from "@/lib/youtube";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || "";

  if (!query) {
    return NextResponse.json({ error: "Missing query parameter 'q'" }, { status: 400 });
  }

  try {
    const videos = await searchVideos(query);
    return NextResponse.json(videos);
  } catch (error) {
    console.error(`API Error in /api/search for query "${query}":`, error);
    return NextResponse.json(
      { error: "Failed to perform search on server" },
      { status: 500 }
    );
  }
}
