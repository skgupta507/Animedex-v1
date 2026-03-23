import { NextResponse } from "next/server";
import { getHome } from "@/lib/scraper";
import { getCached, setCached } from "@/lib/cache";

export async function GET() {
  try {
    const cached = getCached("home");
    if (cached) return NextResponse.json(cached);
    const data = await getHome();
    setCached("home", data, 300);
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/anime/home:", err.message);
    return NextResponse.json({
      spotlightAnimes: [], trendingAnimes: [], latestEpisodeAnimes: [],
      topAiringAnimes: [], mostFavoriteAnimes: [], latestCompletedAnimes: [],
      top10Animes: { today: [], week: [] }, error: err.message,
    });
  }
}
