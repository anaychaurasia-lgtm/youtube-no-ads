import { NextResponse } from "next/server";
import { fetchChannelDetails } from "@/lib/youtube";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing channel ID parameter 'id'" }, { status: 400 });
  }

  try {
    const details = await fetchChannelDetails(id);
    if (!details) {
      return NextResponse.json({ error: "Channel details not found" }, { status: 404 });
    }
    return NextResponse.json(details);
  } catch (error) {
    console.error(`API Error in /api/channel for ID ${id}:`, error);
    return NextResponse.json(
      { error: "Failed to fetch channel details on server" },
      { status: 500 }
    );
  }
}
