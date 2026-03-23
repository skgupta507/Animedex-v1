/**
 * Known AniList ID → TMDB ID mappings
 *
 * Used as final fallback when:
 *   1. AniList has no externalLinks for the anime
 *   2. TMDB text search fails (e.g. ECONNRESET)
 *
 * Format: anilistId → { tmdbId, season }
 *
 * To add entries: find the AniList ID from the URL (/anime/slug-XXXXXX)
 * and the TMDB ID from themoviedb.org/tv/XXXXX
 */
export const TMDB_MAP = {
  // ── One Piece ────────────────────────────────────────────────────────────
  21:      { tmdbId: 37854,  season: 1  },   // One Piece
  // ── Attack on Titan ──────────────────────────────────────────────────────
  16498:   { tmdbId: 1429,   season: 1  },   // Attack on Titan S1
  20958:   { tmdbId: 1429,   season: 2  },   // AoT S2
  99147:   { tmdbId: 1429,   season: 3  },   // AoT S3
  104578:  { tmdbId: 1429,   season: 3  },   // AoT S3 Part 2
  110277:  { tmdbId: 1429,   season: 4  },   // AoT Final Season
  131681:  { tmdbId: 1429,   season: 4  },   // AoT Final Part 2
  // ── Demon Slayer ─────────────────────────────────────────────────────────
  101922:  { tmdbId: 85937,  season: 1  },   // Demon Slayer S1
  108849:  { tmdbId: 85937,  season: 2  },   // Mugen Train Arc
  129874:  { tmdbId: 85937,  season: 3  },   // Entertainment District
  146065:  { tmdbId: 85937,  season: 4  },   // Swordsmith Village
  // ── Jujutsu Kaisen ───────────────────────────────────────────────────────
  113415:  { tmdbId: 95479,  season: 1  },   // JJK S1
  145064:  { tmdbId: 95479,  season: 2  },   // JJK S2
  172463:  { tmdbId: 95479,  season: 3  },   // JJK S3
  // ── Hell's Paradise ──────────────────────────────────────────────────────
  153518:  { tmdbId: 209867, season: 1  },   // Hell's Paradise S1
  166613:  { tmdbId: 209867, season: 2  },   // Hell's Paradise S2 (note: may be S2 on TMDB)
  // ── Solo Leveling ────────────────────────────────────────────────────────
  151807:  { tmdbId: 127532, season: 1  },   // Solo Leveling S1
  176496:  { tmdbId: 314712, season: 2  },   // Solo Leveling S2
  // ── Naruto ───────────────────────────────────────────────────────────────
  20:      { tmdbId: 46260,  season: 1  },   // Naruto
  // ── Naruto Shippuden ─────────────────────────────────────────────────────
  1735:    { tmdbId: 71912,  season: 1  },   // Naruto: Shippuden
  // ── Bleach ───────────────────────────────────────────────────────────────
  269:     { tmdbId: 30984,  season: 1  },   // Bleach
  // ── Dragon Ball ──────────────────────────────────────────────────────────
  223:     { tmdbId: 12971,  season: 1  },   // Dragon Ball Z
  // ── My Hero Academia ─────────────────────────────────────────────────────
  21459:   { tmdbId: 65930,  season: 1  },   // MHA S1
  // ── Chainsaw Man ─────────────────────────────────────────────────────────
  127230:  { tmdbId: 111478, season: 1  },
  // ── Spy x Family ─────────────────────────────────────────────────────────
  140960:  { tmdbId: 127532, season: 1  },
  // ── Vinland Saga ─────────────────────────────────────────────────────────
  101348:  { tmdbId: 97614,  season: 1  },
  108725:  { tmdbId: 97614,  season: 2  },
  // ── Mushoku Tensei ───────────────────────────────────────────────────────
  108465:  { tmdbId: 91586,  season: 1  },
  // ── Frieren ──────────────────────────────────────────────────────────────
  154587:  { tmdbId: 209867, season: 1  },   // placeholder — update if wrong
  182255:  { tmdbId: 242814, season: 2  },   // Frieren S2
};

/**
 * Look up TMDB info for an AniList ID.
 * @param {number} anilistId
 * @returns {{ tmdbId: number, season: number } | null}
 */
export function lookupTmdbMap(anilistId) {
  return TMDB_MAP[anilistId] || null;
}
