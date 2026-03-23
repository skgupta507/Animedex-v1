"use client";
import { createContext, useContext, useState, useEffect, useCallback } from "react";

const AuthContext = createContext(null);

const ANILIST_CLIENT_ID = process.env.NEXT_PUBLIC_ANILIST_CLIENT_ID || "";
const REDIRECT_URI      = typeof window !== "undefined"
  ? `${window.location.origin}/auth/callback`
  : "";

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [token,   setToken]   = useState(null);
  const [loading, setLoading] = useState(true);

  // Load token + user from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem("anilist_token");
    const storedUser  = localStorage.getItem("anilist_user");
    if (storedToken) {
      setToken(storedToken);
      if (storedUser) { try { setUser(JSON.parse(storedUser)); } catch {} }
      else fetchUser(storedToken);
    }
    setLoading(false);
  }, []);

  async function fetchUser(tkn) {
    try {
      const { data } = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tkn}` },
        body: JSON.stringify({
          query: `{ Viewer { id name avatar { large } statistics { anime { count episodesWatched } } } }`,
        }),
      }).then(r => r.json());
      if (data?.Viewer) {
        setUser(data.Viewer);
        localStorage.setItem("anilist_user", JSON.stringify(data.Viewer));
      }
    } catch {}
  }

  function login() {
    if (!ANILIST_CLIENT_ID) {
      alert("AniList Client ID not configured.\nAdd NEXT_PUBLIC_ANILIST_CLIENT_ID to .env.local");
      return;
    }
    const url = `https://anilist.co/api/v2/oauth/authorize?client_id=${ANILIST_CLIENT_ID}&redirect_uri=${encodeURIComponent(typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : "")}&response_type=token`;
    window.location.href = url;
  }

  function logout() {
    setUser(null); setToken(null);
    localStorage.removeItem("anilist_token");
    localStorage.removeItem("anilist_user");
  }

  // Called from callback page after OAuth redirect
  function handleToken(tkn) {
    setToken(tkn);
    localStorage.setItem("anilist_token", tkn);
    fetchUser(tkn);
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, handleToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
