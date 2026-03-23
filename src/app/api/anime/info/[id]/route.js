import { NextResponse } from "next/server";
import { getAnimeInfo } from "@/lib/scraper";
import { getCached, setCached } from "@/lib/cache";

export async function GET(request, { params }) {
  const { id } = params;
  const key = `info:${id}`;
  try {
    const cached = getCached(key);
    if (cached) return NextResponse.json(cached);
    const data = await getAnimeInfo(id);
    setCached(key, data, 600);
    return NextResponse.json(data);
  } catch (err) {
    console.error(`GET /api/anime/info/${id}:`, err.message);
    return NextResponse.json({ error: err.message }, { status: 502 });
  }
}
