import { NextResponse } from "next/server";
import { getCategoryAnimes } from "@/lib/scraper";
import { getCached, setCached } from "@/lib/cache";

export async function GET(request, { params }) {
  const { slug } = params;
  const { searchParams } = new URL(request.url);
  const page = searchParams.get("page") || "1";
  const category = Array.isArray(slug) ? slug.join("/") : slug;
  const key = `cat:${category}:${page}`;

  try {
    const cached = getCached(key);
    if (cached) return NextResponse.json(cached);
    const data = await getCategoryAnimes(category, page);
    setCached(key, data, 300);
    return NextResponse.json(data);
  } catch (err) {
    console.error(`Category error [${category}]:`, err.message);
    // Return empty result instead of 502 so UI shows graceful empty state
    return NextResponse.json({ animes: [], totalPages: 1, hasNextPage: false, category, currentPage: Number(page), error: err.message });
  }
}
