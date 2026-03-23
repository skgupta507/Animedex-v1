/**
 * TMDB Debug: GET /api/debug/tmdb?q=Solo+Leveling
 * Tests the TMDB API directly and returns raw results.
 * Use this to diagnose why TMDB matching fails.
 */
import { NextResponse } from "next/server";
import axios from "axios";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "Solo Leveling";
  const key = process.env.TMDB_API_KEY;

  const result = {
    query: q,
    keySet: !!key,
    keyPreview: key ? `${key.slice(0, 4)}...${key.slice(-4)}` : "NOT SET",
  };

  if (!key) {
    return NextResponse.json({ ...result, error: "TMDB_API_KEY not set in .env.local" });
  }

  try {
    const { data, status } = await axios.get("https://api.themoviedb.org/3/search/tv", {
      params: { api_key: key, query: q },
      timeout: 10000,
      headers: { Accept: "application/json" },
    });
    result.status = status;
    result.totalResults = data.total_results;
    result.results = (data.results || []).slice(0, 5).map(r => ({
      id: r.id, name: r.name, original_name: r.original_name,
      first_air_date: r.first_air_date,
    }));
    result.rawError = null;
  } catch (e) {
    result.status = e.response?.status;
    result.error = e.message;
    result.rawResponse = e.response?.data;
  }

  return NextResponse.json(result);
}
