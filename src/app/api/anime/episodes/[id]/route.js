import { NextResponse } from "next/server";
import { idFromSlug, getAniListEpisodeMeta } from "@/lib/anilist";
import { buildEpisodeList } from "@/lib/episodes";
import { getCached, setCached } from "@/lib/cache";

export async function GET(request, { params }) {
  const { id } = params;
  const anilistId = idFromSlug(id);
  if (!anilistId) return NextResponse.json({ episodes: [], totalEpisodes: 0, error: "Invalid slug" });

  // Check episode cache first (10 min TTL for episode lists)
  const epKey  = `eps:${anilistId}`;
  const cached = getCached(epKey);
  if (cached) return NextResponse.json(cached);

  try {
    const meta = await getAniListEpisodeMeta(anilistId);
    console.log(`[episodes route] "${meta.title}" tmdbId=${meta.tmdbId ?? "none"} total=${meta.totalEpisodes}`);

    // Check if we have a cached TMDB ID from a previous search (avoids re-searching)
    const tmdbCacheKey = `tmdb_id:${anilistId}`;
    const cachedTmdbId = getCached(tmdbCacheKey);
    const tmdbId = meta.tmdbId ?? cachedTmdbId ?? null;

    const episodes = await buildEpisodeList({
      anilistId:     meta.anilistId || anilistId,
      malId:         meta.malId,
      title:         meta.title,
      allTitles:     meta.allTitles || [],
      tmdbId,
      totalEpisodes: meta.totalEpisodes,
      seasonYear:    meta.seasonYear,
    });

    // Cache the resolved TMDB ID for 24h so we don't search again
    if (!meta.tmdbId && episodes[0]?.tmdbId) {
      setCached(tmdbCacheKey, episodes[0].tmdbId, 86400);
    }

    const result = { episodes, totalEpisodes: episodes.length };
    // Cache episodes for 10 min (or 30 min if no TMDB titles yet — will refresh)
    if (episodes.length > 0) {
      const ttl = episodes.filter(e => e.title).length > 0 ? 600 : 120;
      setCached(epKey, result, ttl);
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error(`[episodes/${id}]:`, err.message);
    return NextResponse.json({ episodes: [], totalEpisodes: 0, error: err.message });
  }
}
