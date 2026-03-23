/**
 * Debug: GET /api/debug/<slug>
 * e.g. http://localhost:3000/api/debug/one-piece-21
 */
import { NextResponse } from "next/server";
import { idFromSlug, getAniListEpisodeMeta } from "@/lib/anilist";
import { buildEpisodeList } from "@/lib/episodes";
import { PROVIDERS, buildEmbedUrl } from "@/lib/providers";

export async function GET(request, { params }) {
  const { slug } = params;
  const anilistId = idFromSlug(slug);
  if (!anilistId) return NextResponse.json({ error: "No AniList ID in slug" });

  const result = { slug, anilistId };

  try {
    const meta = await getAniListEpisodeMeta(anilistId);
    result.meta = {
      title:         meta.title,
      allTitles:     meta.allTitles,
      totalEpisodes: meta.totalEpisodes,
      malId:         meta.malId,
      seasonYear:    meta.seasonYear,
      tmdbIdFromAniList: meta.tmdbId,  // ← direct from AniList externalLinks
    };

    const episodes = await buildEpisodeList({
      anilistId, malId: meta.malId,
      title: meta.title, allTitles: meta.allTitles || [],
      tmdbId: meta.tmdbId,
      totalEpisodes: meta.totalEpisodes, seasonYear: meta.seasonYear,
    });

    const ep1 = episodes[0];
    result.episodeCount      = episodes.length;
    result.withTmdbTitle     = episodes.filter(e => e.title).length;
    result.withHianimeId     = episodes.filter(e => e.hianimeId).length;
    result.episode1          = ep1 || null;

    if (ep1) {
      const ctx = {
        tmdbId: ep1.tmdbId, season: ep1.tmdbSeason || 1,
        episode: 1, type: "tv", hianimeId: ep1.hianimeId, lang: "sub",
      };
      result.providers = {};
      for (const p of PROVIDERS) {
        result.providers[p.name] = buildEmbedUrl(p.id, ctx) || "❌ unavailable";
      }
    }
  } catch (e) {
    result.error = e.message;
  }

  return NextResponse.json(result);
}
