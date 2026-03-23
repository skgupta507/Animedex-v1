import { NextResponse } from "next/server";
import { searchAnime } from "@/lib/scraper";
import { getCached, setCached } from "@/lib/cache";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const page = searchParams.get("page") || "1";

  if (!q.trim()) return NextResponse.json({ animes: [], totalPages: 0 });

  const key = `search:${q}:${page}`;
  try {
    const cached = getCached(key);
    if (cached) return NextResponse.json(cached);

    const data = await searchAnime(q, page);
    setCached(key, data, 180);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 });
  }
}
