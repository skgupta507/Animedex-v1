/**
 * TMDB API client — SERVER-SIDE ONLY
 * Key in .env.local — never sent to browser.
 */

import axios from "axios";

const BASE = "https://api.themoviedb.org/3";
const KEY  = () => process.env.TMDB_API_KEY || "";

function client(ms = 12000) {
  return axios.create({
    baseURL: BASE, timeout: ms,
    headers: { Accept: "application/json" },
  });
}

async function get(path, params = {}, ms = 12000) {
  const key = KEY();
  if (!key) { console.warn("[tmdb] TMDB_API_KEY not set"); return null; }
  try {
    const { data } = await client(ms).get(path, { params: { api_key: key, ...params } });
    return data;
  } catch (e) {
    // Single silent retry on connection errors
    if (["ECONNRESET","ECONNABORTED","ETIMEDOUT"].includes(e.code)) {
      await new Promise(r => setTimeout(r, 600));
      try {
        const { data } = await client(ms).get(path, { params: { api_key: key, ...params } });
        return data;
      } catch {}
    }
    const status = e.response?.status;
    if (status === 401) console.error("[tmdb] ❌ Invalid API key");
    else if (status !== 404) console.log(`[tmdb] ${path} → ${status || e.code}`);
    return null;
  }
}

/** Word-overlap similarity, case-insensitive */
function sim(a = "", b = "") {
  const n = s => s.toLowerCase().replace(/[^\w\s]/g, " ").trim();
  const wa = new Set(n(a).split(/\s+/).filter(w => w.length > 1));
  const wb = new Set(n(b).split(/\s+/).filter(w => w.length > 1));
  if (!wa.size || !wb.size) return 0;
  let c = 0; for (const w of wa) if (wb.has(w)) c++;
  return c / Math.max(wa.size, wb.size);
}

/** "ONE PIECE" → "One Piece" */
function tc(s = "") {
  const words = s.trim().split(" ");
  if (words.filter(w => /[A-Z]/.test(w) && w === w.toUpperCase()).length >= Math.ceil(words.length * 0.6))
    return words.map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
  return s.trim();
}

/** Build all search variants from a title */
function variants(title = "") {
  const t = title.trim();
  const titleCase = tc(t);
  // Strip season suffix for the base search query
  const noSeason = t.replace(/[\s:,]*(?:Season|Part|Cour)\s*\d+\b.*/gi, "").trim();
  const noSeasonTC = tc(noSeason);
  const noColon = t.replace(/:\s*.+$/, "").trim();
  return [...new Set([
    t, titleCase, noSeason, noSeasonTC, noColon, tc(noColon),
    t.split(":")[0].trim(), titleCase.split(":")[0].trim(),
    titleCase.split(" ").slice(0, 5).join(" "),
  ])].filter(q => q.length > 2);
}

/**
 * Extract TMDB TV ID from AniList externalLinks.
 * AniList uses "Themoviedb", "TheMovieDb", "TMDB" inconsistently.
 */
export function extractTmdbIdFromLinks(links = []) {
  const link = links.find(l => {
    const s = (l.site || "").toLowerCase();
    return s.includes("themovie") || s === "tmdb";
  });
  if (!link?.url) return null;
  const m = link.url.match(/\/(tv|movie)\/(\d+)/);
  return m ? { tmdbId: parseInt(m[2]), mediaType: m[1] } : null;
}

/**
 * Search TMDB for a TV show.
 * Uses all title variants including allTitles (from AniList synonyms).
 * Returns { tmdbId, season, name } or null.
 */
export async function findTmdbId(title = "", year = null, allTitles = []) {
  const allVariants = [...new Set(
    [title, ...allTitles].flatMap(t => variants(t))
  )];
  console.log(`[tmdb] searching "${title}" (${allVariants.length} variants)`);

  for (const q of allVariants) {
    const data = await get("/search/tv", {
      query: q,
      ...(year ? { first_air_date_year: year } : {}),
    });
    const results = data?.results || [];
    if (!results.length) continue;

    const scored = results
      .map(r => ({ id: r.id, name: r.name, score: Math.max(sim(q, r.name||""), sim(q, r.original_name||"")) }))
      .sort((a, b) => b.score - a.score);

    const best = scored[0];
    console.log(`[tmdb]  "${q}" → "${best.name}" id=${best.id} score=${best.score.toFixed(2)}`);
    if (best.score < 0.20) continue;

    // Detect correct season number from the original title
    const seasonMatch = title.match(/\bSeason\s+(\d+)\b/i)
                     || title.match(/\b(\d+)(?:st|nd|rd|th)\s+Season\b/i);
    const season = seasonMatch ? parseInt(seasonMatch[1]) : 1;

    console.log(`[tmdb] ✓ "${title}" → id=${best.id} season=${season}`);
    return { tmdbId: best.id, season, name: best.name };
  }

  console.log(`[tmdb] ✗ no match for "${title}"`);
  return null;
}

/**
 * Fetch episodes for a single TMDB season.
 */
export async function getTmdbSeason(tmdbId, season = 1) {
  const data = await get(`/tv/${tmdbId}/season/${season}`);
  if (!data) return [];
  return (data.episodes || []).map(e => ({
    number:      e.episode_number,
    title:       e.name      || "",
    airDate:     e.air_date  || "",
    still:       e.still_path ? `https://image.tmdb.org/t/p/w300${e.still_path}` : "",
    tmdbSeason:  season,
    tmdbEpisode: e.episode_number,
  }));
}

/**
 * Fetch ALL episodes across all TMDB seasons (for long-running anime).
 * Uses sequential fetching with concurrency limit to avoid triggering ECONNRESET.
 */
export async function getAllTmdbEpisodes(tmdbId) {
  const show = await get(`/tv/${tmdbId}`);
  if (!show) return [];

  const totalSeasons = show.number_of_seasons || 1;
  console.log(`[tmdb] getAllTmdbEpisodes id=${tmdbId}: ${totalSeasons} seasons`);

  // Fetch seasons sequentially in batches of 3 to avoid overwhelming the connection
  const BATCH = 3;
  const allEps = [];
  let globalNum = 1;

  for (let i = 1; i <= totalSeasons; i += BATCH) {
    const batch = Array.from(
      { length: Math.min(BATCH, totalSeasons - i + 1) },
      (_, j) => get(`/tv/${tmdbId}/season/${i + j}`)
    );
    const results = await Promise.all(batch);

    for (const data of results) {
      if (!data) continue;
      for (const e of data.episodes || []) {
        allEps.push({
          number:      globalNum++,
          tmdbSeason:  data.season_number,
          tmdbEpisode: e.episode_number,
          title:       e.name     || "",
          airDate:     e.air_date || "",
          still:       e.still_path ? `https://image.tmdb.org/t/p/w300${e.still_path}` : "",
        });
      }
    }
  }

  console.log(`[tmdb] getAllTmdbEpisodes id=${tmdbId}: ${allEps.length} total eps`);
  return allEps;
}
