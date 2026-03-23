// All API calls go to /api/* — same origin, no external backend needed

const BASE = "/api";

async function apiFetch(path, params = {}) {
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const url = new URL(BASE + path, origin);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  });
  const res = await fetch(url.toString());
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  home:     ()               => apiFetch("/anime/home"),
  search:   (q, page = 1)   => apiFetch("/anime/search", { q, page }),
  category: (cat, page = 1) => apiFetch(`/anime/category/${cat}`, { page }),
  info:     (slug)           => apiFetch(`/anime/info/${slug}`),
  episodes: (slug)           => apiFetch(`/anime/episodes/${slug}`),
};
