/**
 * Episode list builder — SERVER-SIDE ONLY
 *
 * TMDB ID resolution (in order):
 *   1. AniList externalLinks  — direct, instant
 *   2. Cached from prior search — instant on repeat visits
 *   3. Hardcoded TMDB map       — instant for popular anime
 *   4. TMDB text search         — network call, may ECONNRESET
 */

import axios from "axios";
import { findTmdbId, getTmdbSeason, getAllTmdbEpisodes } from "./tmdb.js";
import { lookupTmdbMap } from "./tmdb-map.js";

const ANIWATCH = "https://aniwatch-api.vercel.app/api/v2/hianime";

// ── Helpers ────────────────────────────────────────────────────────────────────

function wordSim(a = "", b = "") {
  const norm = s => s.toLowerCase().replace(/[^\w\s]/g, " ").trim();
  const wa = new Set(norm(a).split(/\s+/).filter(w => w.length > 1));
  const wb = new Set(norm(b).split(/\s+/).filter(w => w.length > 1));
  if (!wa.size || !wb.size) return 0;
  let n = 0; for (const w of wa) if (wb.has(w)) n++;
  return n / Math.max(wa.size, wb.size);
}

function toTitleCase(s = "") {
  const words = s.trim().split(" ");
  if (words.filter(w => /[A-Z]/.test(w) && w === w.toUpperCase()).length >= Math.ceil(words.length * 0.6))
    return words.map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
  return s.trim();
}

function buildVariants(title = "") {
  const tc = toTitleCase(title);
  const noSeason = title.replace(/[\s:,\-]*(?:Season|Part|Cour)\s*\d+\b.*/gi, "").trim();
  return [...new Set([
    title, tc, noSeason, toTitleCase(noSeason),
    title.replace(/:\s*.+$/, "").trim(), tc.replace(/:\s*.+$/, "").trim(),
    title.split(":")[0].trim(),
  ])].filter(q => q.length > 2);
}

function extractSeason(title = "") {
  const m = title.match(/\bSeason\s+(\d+)\b/i) || title.match(/\b(\d+)(?:st|nd|rd|th)\s+Season\b/i);
  return m ? parseInt(m[1]) : 1;
}

// ── Aniwatch: hianime IDs ──────────────────────────────────────────────────────

async function fetchAniwatchEpisodes(allTitles = []) {
  const queries = [...new Set(allTitles.flatMap(t => buildVariants(t)))];
  for (const q of queries) {
    try {
      const { data: sd } = await axios.get(`${ANIWATCH}/search`, {
        params: { q, page: 1 }, timeout: 8000,
        headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" },
      });
      const results = sd?.data?.animes || [];
      if (!results.length) continue;
      const best = results.map(r => ({ ...r, _s: wordSim(q, r.name || "") })).sort((a, b) => b._s - a._s)[0];
      if (!best || best._s < 0.35) continue;
      const { data: ed } = await axios.get(`${ANIWATCH}/episode/list/${best.id}`, {
        timeout: 8000, headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" },
      });
      const eps = ed?.data?.episodes || [];
      if (eps.length) {
        console.log(`[aniwatch] "${q}" → "${best.id}" score=${best._s.toFixed(2)} eps=${eps.length}`);
        return eps;
      }
    } catch { /* unavailable */ }
  }
  return [];
}

// ── Main export ────────────────────────────────────────────────────────────────

export async function buildEpisodeList({
  anilistId, malId, title, allTitles = [], tmdbId,
  totalEpisodes, seasonYear,
}) {
  const titleList = [...new Set([title, ...allTitles].filter(Boolean))];

  // Resolve TMDB ID with 4 fallbacks
  let resolvedTmdbId = tmdbId || null;
  let resolvedSeason = extractSeason(title);

  if (!resolvedTmdbId) {
    // Fallback 3: hardcoded map (instant, no network)
    const mapped = lookupTmdbMap(anilistId);
    if (mapped) {
      resolvedTmdbId = mapped.tmdbId;
      resolvedSeason = mapped.season;
      console.log(`[episodes] "${title}" | map lookup → tmdb=${resolvedTmdbId} season=${resolvedSeason}`);
    }
  }

  if (!resolvedTmdbId) {
    // Fallback 4: TMDB text search (network, may fail)
    console.log(`[episodes] "${title}" | no cached/mapped ID — trying TMDB search`);
    const found = await findTmdbId(title, seasonYear, titleList);
    if (found) {
      resolvedTmdbId = found.tmdbId;
      resolvedSeason = found.season;
    }
  } else {
    console.log(`[episodes] "${title}" | tmdbId=${resolvedTmdbId} season=${resolvedSeason}`);
  }

  const isLong = (totalEpisodes || 0) > 100;

  // Fetch TMDB episodes + aniwatch IDs in parallel
  const [tmdbResult, aniwatchResult] = await Promise.allSettled([
    resolvedTmdbId
      ? (isLong ? getAllTmdbEpisodes(resolvedTmdbId) : getTmdbSeason(resolvedTmdbId, resolvedSeason))
      : Promise.resolve([]),
    fetchAniwatchEpisodes(titleList),
  ]);

  const tmdbEps     = tmdbResult.status    === "fulfilled" ? tmdbResult.value    : [];
  const aniwatchEps = aniwatchResult.status === "fulfilled" ? aniwatchResult.value : [];

  // Build lookup maps
  const hianimeMap = new Map();
  for (const ep of aniwatchEps) {
    const id = ep.episodeId?.split("?ep=")[1] || "";
    if (ep.number && id) hianimeMap.set(ep.number, id);
  }
  const tmdbMap    = new Map(); for (const ep of tmdbEps) tmdbMap.set(ep.number, ep);
  const awTitleMap = new Map(); for (const ep of aniwatchEps) if (ep.title) awTitleMap.set(ep.number, ep.title);
  const awFiller   = new Set(aniwatchEps.filter(e => e.isFiller).map(e => e.number));

  const count = Math.max(totalEpisodes || 0, aniwatchEps.length, tmdbEps.length);
  if (count === 0) { console.warn(`[episodes] zero count "${title}"`); return []; }

  const episodes = Array.from({ length: count }, (_, i) => {
    const num = i + 1;
    const td  = tmdbMap.get(num);
    return {
      number:      num,
      epSlug:      `ep-${num}`,
      title:       td?.title   || awTitleMap.get(num) || "",
      airDate:     td?.airDate || "",
      image:       td?.still   || "",
      hianimeId:   hianimeMap.get(num) || "",
      tmdbId:      resolvedTmdbId,
      tmdbSeason:  td?.tmdbSeason  ?? resolvedSeason,
      tmdbEpisode: td?.tmdbEpisode ?? num,
      isFiller:    awFiller.has(num),
    };
  });

  console.log(
    `[episodes] "${title}" → ${episodes.length} eps | ` +
    `tmdb=${resolvedTmdbId ?? "none"} | tmdbTitles=${tmdbMap.size} | ` +
    `aniwatch=${aniwatchEps.length} | hianimeIds=${hianimeMap.size}`
  );
  return episodes;
}
