import { NextResponse } from "next/server";
import { fetchAniListUser } from "@/lib/auth";
import { getCached, setCached } from "@/lib/cache";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const token = request.cookies.get("al_token")?.value;
  if (!token) return NextResponse.json({ user: null });
  const key = `user:${token.slice(-8)}`;
  const cached = getCached(key);
  if (cached) return NextResponse.json({ user: cached });
  try {
    const user = await fetchAniListUser(token);
    if (user) setCached(key, user, 300);
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ user: null });
  }
}
