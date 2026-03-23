"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { getRecentlyWatched } from "@/lib/watchProgress";
import SpotlightBanner from "./SpotlightBanner";
import Section from "./Section";
import styles from "./HomeClient.module.css";

export default function HomeClient({ initialData }) {
  const [data,    setData]    = useState(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [error,   setError]   = useState(null);
  const [recent,  setRecent]  = useState([]);

  useEffect(() => {
    setRecent(getRecentlyWatched(10));
    if (initialData) return;
    api.home()
      .then(d => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [initialData]);

  if (error) return (
    <div className={styles.errWrap}>
      <p>⚠️ Could not load home page: {error}</p>
      <button className={styles.retryBtn} onClick={() => window.location.reload()}>Retry</button>
      {!data && <p className={styles.hint}>Tip: try <code>/api/debug/home</code> to check the API status.</p>}
    </div>
  );

  const spotlight  = data?.spotlightAnimes       || [];
  const trending   = data?.trendingAnimes         || [];
  const latest     = data?.latestEpisodeAnimes    || [];
  const topAiring  = data?.topAiringAnimes        || [];
  const favorites  = data?.mostFavoriteAnimes     || [];
  const top10Today = data?.top10Animes?.today      || [];

  return (
    <div>
      <SpotlightBanner spotlights={spotlight} loading={loading} />

      <div className={`container ${styles.page}`}>

        {/* Continue Watching — only shown if user has history */}
        {recent.length > 0 && (
          <section className={styles.continueSection}>
            <div className={styles.continueHeader}>
              <h2 className="section-title">Continue Watching</h2>
              <Link href="/profile" className={styles.seeAll}>See All →</Link>
            </div>
            <div className={styles.continueRow}>
              {recent.slice(0, 8).map(item => (
                <Link key={item.animeId}
                  href={`/watch/${item.animeId}/${item.epSlug}`}
                  className={styles.continueCard}>
                  <div className={styles.continuePoster}>
                    {item.poster && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.poster} alt={item.animeName} />
                    )}
                    <div className={styles.playOverlay}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                        <polygon points="5,3 19,12 5,21"/>
                      </svg>
                    </div>
                    <div className={styles.continueEpBadge}>Ep {item.epNumber}</div>
                  </div>
                  <p className={styles.continueName}>{item.animeName}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Main two-col layout */}
        <div className={styles.twoCol}>
          <div>
            <Section title="Trending"         animes={trending}  loading={loading} viewAllHref="/browse?category=top-airing" />
            <Section title="Latest Episodes"  animes={latest}    loading={loading} viewAllHref="/browse?category=recently-updated" />
            <Section title="Top Airing"       animes={topAiring} loading={loading} viewAllHref="/browse?category=top-airing" />
            <Section title="Most Favorited"   animes={favorites} loading={loading} viewAllHref="/browse?category=most-favorite" />
          </div>

          {/* Sidebar: top 10 */}
          <aside className={styles.sidebar}>
            <div className={styles.sideCard}>
              <h3 className={styles.sideTitle}>Top 10 Today</h3>
              {loading
                ? Array.from({length:10}).map((_,i) => (
                    <div key={i} className={styles.skelRow}>
                      <div className={`skeleton ${styles.skelNum}`} />
                      <div style={{flex:1}}>
                        <div className={`skeleton ${styles.skelLine}`} style={{width:"80%",marginBottom:5}} />
                        <div className={`skeleton ${styles.skelLine}`} style={{width:"50%"}} />
                      </div>
                    </div>
                  ))
                : top10Today.map((a, i) => (
                    <Link key={a.id} href={`/anime/${a.id}`} className={styles.top10Row}>
                      <span className={`${styles.rank} ${i < 3 ? styles.rankTop : ""}`}>{i + 1}</span>
                      <div style={{flex:1, minWidth:0}}>
                        <p className={styles.top10Name}>{a.name}</p>
                        <div className={styles.rowBadges}>
                          {a.episodes?.sub > 0 && <span className="badge badge-sub">{a.episodes.sub}</span>}
                          {a.type && <span style={{fontSize:11,color:"var(--text-3)"}}>{a.type}</span>}
                        </div>
                      </div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={a.poster} alt="" style={{width:38,height:52,objectFit:"cover",borderRadius:5,flexShrink:0}} />
                    </Link>
                  ))
              }
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
