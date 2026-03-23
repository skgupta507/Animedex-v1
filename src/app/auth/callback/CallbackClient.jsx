"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

export default function CallbackClient() {
  const { handleToken } = useAuth();
  const router = useRouter();
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.substring(1));
    const token  = params.get("access_token");
    if (token) { handleToken(token); router.replace("/profile"); }
    else router.replace("/");
  }, [handleToken, router]);
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"60vh", flexDirection:"column", gap:16 }}>
      <div className="spinner" />
      <p style={{ color:"var(--text-2)" }}>Logging in with AniList…</p>
    </div>
  );
}
