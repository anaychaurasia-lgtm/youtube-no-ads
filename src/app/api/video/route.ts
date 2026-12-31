import { NextResponse } from "next/server";
import { fetchVideoDetails } from "@/lib/youtube";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing video ID parameter 'id'" }, { status: 400 });
  }

  try {
    const details = await fetchVideoDetails(id);
    if (!details) {
      return NextResponse.json({ error: "Video details not found" }, { status: 404 });
    }
    return NextResponse.json(details);
  } catch (error) {
    console.error(`API Error in /api/video for ID ${id}:`, error);
    return NextResponse.json(
      { error: "Failed to fetch video details on server" },
      { status: 500 }
    );
  }
}
