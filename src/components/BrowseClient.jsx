"use client";
import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import AnimeGrid from "./AnimeGrid";
import styles from "./BrowseClient.module.css";

const CATS = [
  { label:"Top Airing",        value:"top-airing" },
  { label:"Most Popular",      value:"most-popular" },
  { label:"Most Favorite",     value:"most-favorite" },
  { label:"Upcoming",          value:"upcoming" },
  { label:"Recently Updated",  value:"recently-updated" },
  { label:"Completed",         value:"completed" },
  { label:"Recently Added",    value:"recently-added" },
  { label:"─── Genres ───",    value:"", disabled:true },
  { label:"Action",            value:"genre/action" },
  { label:"Adventure",         value:"genre/adventure" },
  { label:"Comedy",            value:"genre/comedy" },
  { label:"Drama",             value:"genre/drama" },
  { label:"Fantasy",           value:"genre/fantasy" },
  { label:"Horror",            value:"genre/horror" },
  { label:"Mystery",           value:"genre/mystery" },
  { label:"Romance",           value:"genre/romance" },
  { label:"Sci-Fi",            value:"genre/sci-fi" },
  { label:"Slice of Life",     value:"genre/slice-of-life" },
  { label:"Sports",            value:"genre/sports" },
  { label:"Supernatural",      value:"genre/supernatural" },
  { label:"Thriller",          value:"genre/thriller" },
];

function buildPages(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, current, current - 1, current + 1].filter(p => p >= 1 && p <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out = []; let prev = 0;
  for (const p of sorted) { if (p - prev > 1) out.push("…"); out.push(p); prev = p; }
  return out;
}

export default function BrowseClient() {
  const sp     = useSearchParams();
  const router = useRouter();
  const cat    = sp.get("category") || "top-airing";
  const page   = parseInt(sp.get("page") || "1");

  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    setLoading(true); setError(null); setData(null);
    api.category(cat, page)
      .then(d => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [cat, page]);

  function setCategory(c) { router.push(`/browse?category=${c}&page=1`); }
  function goPage(p)       { router.push(`/browse?category=${cat}&page=${p}`); }

  const animes     = data?.animes || [];
  const totalPages = data?.totalPages || 1;
  const activeLabel = CATS.find(c => c.value === cat)?.label || cat;

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.layout}>
        {/* Sidebar */}
        <aside className={styles.sidebar}>
          <p className={styles.sideTitle}>Browse</p>
          <ul className={styles.catList}>
            {CATS.map((c, i) => c.disabled
              ? <li key={i} className={styles.divider}>{c.label}</li>
              : (
                <li key={c.value}>
                  <button
                    className={`${styles.catBtn} ${c.value === cat ? styles.catActive : ""}`}
                    onClick={() => setCategory(c.value)}
                  >{c.label}</button>
                </li>
              )
            )}
          </ul>
        </aside>

        {/* Main */}
        <div className={styles.main}>
          <div className={styles.pageHeader}>
            <h1 className="section-title" style={{ fontSize:22 }}>{activeLabel}</h1>
            {data && <span className={styles.count}>{animes.length} titles · p{page}</span>}
          </div>

          {error && <div className={styles.errorMsg}>⚠️ {error}</div>}

          {loading ? (
            <div className={styles.skelGrid}>
              {Array.from({ length: 20 }).map((_, i) => (
                <div key={i}>
                  <div className="skeleton" style={{ aspectRatio:"2/3", borderRadius:"var(--r-md)" }} />
                  <div className="skeleton" style={{ height:11, marginTop:8, borderRadius:4, width:"80%" }} />
                  <div className="skeleton" style={{ height:9, marginTop:5, borderRadius:4, width:"50%" }} />
                </div>
              ))}
            </div>
          ) : <AnimeGrid animes={animes} />}

          {!loading && totalPages > 1 && (
            <div className={styles.pagination}>
              <button className={styles.pgBtn} disabled={page<=1} onClick={() => goPage(page-1)}>← Prev</button>
              {buildPages(page, totalPages).map((p, i) =>
                p === "…"
                  ? <span key={`e${i}`} className={styles.ellipsis}>…</span>
                  : <button key={p} className={`${styles.pgBtn} ${p===page?styles.pgActive:""}`} onClick={() => goPage(p)}>{p}</button>
              )}
              <button className={styles.pgBtn} disabled={page>=totalPages} onClick={() => goPage(page+1)}>Next →</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
