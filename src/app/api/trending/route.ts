import { NextResponse } from "next/server";
import { fetchTrending } from "@/lib/youtube";

// Force dynamic execution since we are calling an external API
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const videos = await fetchTrending();
    return NextResponse.json(videos);
  } catch (error) {
    console.error("API Error in /api/trending:", error);
    return NextResponse.json(
      { error: "Failed to fetch trending videos on server" },
      { status: 500 }
    );
  }
}
