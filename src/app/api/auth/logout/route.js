import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export function GET(request) {
  const res = NextResponse.redirect(new URL("/", request.url));
  res.cookies.delete("al_token");
  res.cookies.delete("al_user");
  return res;
}
