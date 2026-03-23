"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import styles from "./AnimeDetailClient.module.css";
import CharacterSection from "./CharacterSection";

export default function AnimeDetailClient({ id }) {
  const router = useRouter();
  const [info,        setInfo]  = useState(null);
  const [eps,         setEps]   = useState(null);
  const [infoLoading, setIL]    = useState(true);
  const [epsLoading,  setEL]    = useState(true);
  const [error,       setError] = useState(null);
  const [showAllEps,  setSAE]   = useState(false);

  useEffect(() => {
    setIL(true); setError(null);
    api.info(id)
      .then(d => { setInfo(d); setIL(false); })
      .catch(e => { setError(e.message); setIL(false); });
    api.episodes(id)
      .then(d => { setEps(d); setEL(false); })
      .catch(() => setEL(false));
  }, [id]);

  if (infoLoading) return <DetailSkeleton />;
  if (error) return (
    <div className={styles.errPage}>
      <p>⚠️ {error}</p>
      <button onClick={() => router.back()}>← Go Back</button>
    </div>
  );

  // AniList data shape — info is the flat normalizeMedia object
  const anime    = info?.anime?.info;
  const moreInfo = info?.anime?.moreInfo;
  const related  = info?.relatedAnimes     || [];
  const recs     = info?.recommendedAnimes || [];
  const seasons    = info?.seasons           || [];
  const characters  = info?.characters         || [];
  const episodes = eps?.episodes           || [];
  const displayEps = showAllEps ? episodes : episodes.slice(0, 60);

  if (!anime) return null;

  function watchFirst() {
    if (!episodes.length) return;
    router.push(`/watch/${id}/${episodes[0].epSlug}`);
  }

  return (
    <div>
      {/* Hero banner */}
      <div className={styles.hero}>
        <div className={styles.heroBg} style={{ backgroundImage: `url(${anime.banner || anime.poster})` }} />
        <div className={styles.heroGrad} />
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.posterWrap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={anime.poster} alt={anime.name} className={styles.poster} />
          </div>
          <div className={styles.heroInfo}>
            {anime.type && <span className={styles.typeTag}>{anime.type}</span>}
            <h1 className={styles.title}>{anime.name}</h1>
            {anime.jname && anime.jname !== anime.name && (
              <p className={styles.jname}>{anime.jname}</p>
            )}

            <div className={styles.stats}>
              {anime.rating    && <Stat gold>★ {anime.rating}</Stat>}
              {anime.status    && <Stat>{anime.status.replace(/_/g, " ")}</Stat>}
              {anime.episodes?.sub > 0 && <span className="badge badge-sub">{anime.episodes.sub} EPS</span>}
              {anime.duration  && <Stat>⏱ {anime.duration}</Stat>}
            </div>

            {anime.description && (
              <p className={styles.desc}
                dangerouslySetInnerHTML={{ __html: anime.description.replace(/<br>/gi, " ").replace(/<[^>]*>/g, "").slice(0, 400) + (anime.description.length > 400 ? "…" : "") }}
              />
            )}

            <div className={styles.metaGrid}>
              {moreInfo?.aired   && <MetaRow label="Aired"    val={moreInfo.aired} />}
              {moreInfo?.status  && <MetaRow label="Status"   val={moreInfo.status.replace(/_/g," ")} />}
              {moreInfo?.studios && <MetaRow label="Studio"   val={moreInfo.studios} />}
              {moreInfo?.season  && <MetaRow label="Season"   val={moreInfo.season} />}
              {moreInfo?.genres?.length > 0 && (
                <div className={styles.metaRow}>
                  <span className={styles.metaLabel}>Genres</span>
                  <div className={styles.genreTags}>
                    {moreInfo.genres.map(g => (
                      <Link key={g} href={`/browse?category=genre/${g.toLowerCase().replace(/ /g,"-")}`} className="tag">{g}</Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {!epsLoading && episodes.length > 0 ? (
              <button className={styles.watchBtn} onClick={watchFirst}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>
                Watch Episode 1
              </button>
            ) : epsLoading ? (
              <div className={styles.watchBtnLoading}>Loading episodes…</div>
            ) : (
              <div className={styles.watchBtnLoading}>No episodes available yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className={`container ${styles.body}`}>
        <div className={styles.mainGrid}>
          <div>
            {/* Seasons */}
            {seasons.length > 1 && (
              <section className={styles.section}>
                <h2 className="section-title">Seasons</h2>
                <div className={styles.seasonRow}>
                  {seasons.map(s => (
                    <Link key={s.id} href={`/anime/${s.id}`}
                      className={`${styles.seasonCard} ${s.id === id ? styles.seasonActive : ""}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.poster} alt={s.name} loading="lazy" />
                      <span>{s.name}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Episodes */}
            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className="section-title">Episodes</h2>
                <span className={styles.epTotal}>{episodes.length} total</span>
              </div>

              {epsLoading ? (
                <div className={styles.epGrid}>
                  {Array.from({ length: 24 }).map((_, i) => (
                    <div key={i} className={`skeleton ${styles.epSkel}`} />
                  ))}
                </div>
              ) : episodes.length === 0 ? (
                <p className={styles.noEps}>No episodes found via streaming provider.</p>
              ) : (
                <>
                  <div className={styles.epGrid}>
                    {displayEps.map(ep => (
                      <Link
                        key={ep.epSlug}
                        href={`/watch/${id}/${ep.epSlug}`}
                        className={styles.epBtn}
                        title={ep.title || `Episode ${ep.number}`}
                      >
                        {ep.number}
                        {ep.isFiller && <span className={styles.fillerDot} title="Filler" />}
                      </Link>
                    ))}
                  </div>
                  {episodes.length > 60 && (
                    <button className={styles.showMore} onClick={() => setSAE(!showAllEps)}>
                      {showAllEps ? "Show Less" : `Show All ${episodes.length} Episodes`}
                    </button>
                  )}
                </>
              )}
            </section>

            {/* Characters */}
            <CharacterSection characters={characters} />
          </div>

          {/* Sidebar */}
          <aside>
            {related.length > 0 && (
              <section className={styles.section}>
                <h2 className="section-title" style={{ fontSize: 15, marginBottom: 14 }}>Related</h2>
                <SideList items={related.slice(0, 8)} />
              </section>
            )}
            {recs.length > 0 && (
              <section className={styles.section}>
                <h2 className="section-title" style={{ fontSize: 15, marginBottom: 14 }}>Recommended</h2>
                <SideList items={recs.slice(0, 8)} />
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

function Stat({ children, gold }) {
  return <span className={styles.stat} style={gold ? { color: "#f59e0b" } : {}}>{children}</span>;
}
function MetaRow({ label, val }) {
  return (
    <div className={styles.metaRow}>
      <span className={styles.metaLabel}>{label}</span>
      <span className={styles.metaVal}>{val}</span>
    </div>
  );
}
function SideList({ items }) {
  return (
    <div className={styles.sideList}>
      {items.map(a => (
        <Link key={a.id} href={`/anime/${a.id}`} className={styles.sideCard}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a.poster} alt={a.name} loading="lazy" className={styles.sideImg} />
          <div>
            <p className={styles.sideTitle}>{a.name}</p>
            <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
              {a.episodes?.sub > 0 && <span className="badge badge-sub">{a.episodes.sub} eps</span>}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
function DetailSkeleton() {
  return (
    <div>
      <div className="skeleton" style={{ height: 440 }} />
      <div className="container" style={{ paddingTop: 36 }}>
        <div className="skeleton" style={{ height: 280, borderRadius: "var(--r-lg)" }} />
      </div>
    </div>
  );
}
