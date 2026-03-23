"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { idFromSlug } from "@/lib/utils";
import { PROVIDERS, buildEmbedUrl, SAFE_PROVIDERS } from "@/lib/providers";
import { saveProgress } from "@/lib/watchProgress";
import CommentsSection from "./CommentsSection";
import styles from "./WatchClient.module.css";

const PRIMARY_PROVIDERS = PROVIDERS.filter(p => SAFE_PROVIDERS.includes(p.id));

export default function WatchClient({ animeId, epSlug }) {
  const router    = useRouter();
  const anilistId = idFromSlug(animeId);

  const [info,         setInfo]    = useState(null);
  const [eps,          setEps]     = useState([]);
  const [epsLoading,   setEL]      = useState(true);
  const [provider,     setProvider]= useState("autoembed");
  const [lang,         setLang]    = useState("sub");
  const [showAll,      setShowAll] = useState(false);
  const [reload,       setReload]  = useState(0);
  const [showMoreProv, setShowMoreProv] = useState(false);
  const progressSaved = useRef(false);

  useEffect(() => {
    api.info(animeId).then(setInfo).catch(() => {});
    setEL(true);
    api.episodes(animeId)
      .then(d => { setEps(d?.episodes || []); setEL(false); })
      .catch(() => setEL(false));
    // Reset progress save flag on episode change
    progressSaved.current = false;
  }, [animeId, epSlug]);

  const currentEp  = eps.find(e => e.epSlug === epSlug) || null;
  const currentIdx = eps.findIndex(e => e.epSlug === epSlug);
  const prevEp     = currentIdx > 0            ? eps[currentIdx - 1] : null;
  const nextEp     = currentIdx < eps.length-1 ? eps[currentIdx + 1] : null;
  const anime      = info?.anime?.info;
  const moreInfo   = info?.anime?.moreInfo;
  const related    = info?.relatedAnimes     || [];
  const recs       = info?.recommendedAnimes || [];
  const seasons    = info?.seasons           || [];
  const displayEps = showAll ? eps : eps.slice(0, 60);

  // Save progress once anime info + episode are both loaded
  useEffect(() => {
    if (!anime || !currentEp || progressSaved.current) return;
    saveProgress({
      animeId,
      animeName:  anime.name,
      poster:     anime.poster,
      epSlug:     currentEp.epSlug,
      epNumber:   currentEp.number,
      epTitle:    currentEp.title || "",
    });
    progressSaved.current = true;
  }, [anime, currentEp, animeId]);

  const embedCtx = currentEp ? {
    tmdbId:    currentEp.tmdbId,
    season:    currentEp.tmdbSeason || 1,
    episode:   currentEp.tmdbEpisode || currentEp.number,
    type:      "tv",
    hianimeId: currentEp.hianimeId || "",
    lang,
  } : null;

  const embedUrl     = embedCtx ? buildEmbedUrl(provider, embedCtx) : null;
  const availableIds = embedCtx
    ? PROVIDERS.filter(p => buildEmbedUrl(p.id, embedCtx) !== null).map(p => p.id)
    : [];
  const visibleProviders = showMoreProv ? PROVIDERS : PRIMARY_PROVIDERS;

  useEffect(() => {
    if (!embedCtx) return;
    const avail = PROVIDERS.filter(p => buildEmbedUrl(p.id, embedCtx) !== null);
    if (avail.length && !avail.find(p => p.id === provider)) setProvider(avail[0].id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentEp?.epSlug]);

  function selectProvider(pid) { setProvider(pid); setReload(r => r + 1); }
  function selectLang(l)       { setLang(l);       setReload(r => r + 1); }

  const sidebarSections = [
    ...(seasons.length > 0 ? [{ label: "Seasons",            items: seasons }]           : []),
    ...(related.length  > 0 ? [{ label: "Related",           items: related.slice(0,6) }]: []),
    ...(recs.length     > 0 ? [{ label: "You May Also Like", items: recs.slice(0,6) }]   : []),
  ];

  return (
    <div className={styles.watchPage}>

      {/* ── Left column ───────────────────────────────────── */}
      <div className={styles.playerSection}>

        {/* Breadcrumb */}
        <nav className={styles.breadcrumb}>
          <Link href="/">Home</Link><span>›</span>
          {anime && <Link href={`/anime/${animeId}`}>{anime.name}</Link>}
          <span>›</span>
          <span>Episode {currentEp?.number ?? epSlug}</span>
        </nav>

        {/* Player */}
        <div className={styles.playerWrap}>
          {epsLoading && !currentEp && (
            <div className={styles.centred}><div className="spinner" /><p>Loading…</p></div>
          )}
          {!epsLoading && !currentEp && (
            <div className={styles.centred}><span>⚠️</span><p>Episode not found.</p></div>
          )}
          {currentEp && !embedUrl && (
            <div className={styles.centred}>
              <span>📡</span>
              <p>No stream available — try another source below.</p>
            </div>
          )}
          {currentEp && embedUrl && (
            <iframe
              key={`${provider}-${embedUrl}-${reload}`}
              src={embedUrl}
              className={styles.iframe}
              frameBorder="0" scrolling="no" allowFullScreen
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              title={`${anime?.name || "Anime"} Episode ${currentEp.number}`}
            />
          )}
        </div>

        {/* Control panel */}
        <div className={styles.controlPanel}>
          <div className={styles.controlRow}>
            <span className={styles.ctrlLabel}>Source</span>
            <div className={styles.provGrid}>
              {visibleProviders.map(p => {
                const avail  = availableIds.includes(p.id);
                const active = p.id === provider;
                return (
                  <button key={p.id}
                    className={`${styles.provBtn} ${active ? styles.provActive : ""} ${!avail ? styles.provDim : ""}`}
                    onClick={() => avail && selectProvider(p.id)}
                    disabled={!avail} title={p.name}>
                    {p.name}{avail && <span className={styles.dot} />}
                  </button>
                );
              })}
              <button className={styles.moreBtn} onClick={() => setShowMoreProv(v => !v)}>
                {showMoreProv ? "Less ↑" : `+${PROVIDERS.length - PRIMARY_PROVIDERS.length} more`}
              </button>
            </div>
          </div>
          <div className={styles.controlRow}>
            <span className={styles.ctrlLabel}>Audio</span>
            <div className={styles.langRow}>
              {["sub","dub"].map(l => (
                <button key={l}
                  className={`${styles.langBtn} ${lang===l ? styles.langActive : ""}`}
                  onClick={() => selectLang(l)}>
                  {l === "sub" ? "Subbed" : "Dubbed"}
                </button>
              ))}
              <button className={styles.reloadBtn} onClick={() => setReload(r => r+1)}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="23 4 23 10 17 10"/>
                  <path d="M20.49 15a9 9 0 1 1-.49-4.5"/>
                </svg>
                Reload
              </button>
            </div>
          </div>
        </div>

        {/* Episode nav */}
        <div className={styles.epNav}>
          <button className={styles.navBtn} disabled={!prevEp}
            onClick={() => prevEp && router.push(`/watch/${animeId}/${prevEp.epSlug}`)}>
            ← Prev
          </button>
          <div className={styles.navMid}>
            <span className={styles.epLabel}>
              {currentEp ? `Ep ${currentEp.number}${currentEp.title ? ` — ${currentEp.title}` : ""}` : epSlug}
            </span>
            {currentEp?.airDate && <span className={styles.airDate}>{currentEp.airDate}</span>}
          </div>
          <button className={styles.navBtn} disabled={!nextEp}
            onClick={() => nextEp && router.push(`/watch/${animeId}/${nextEp.epSlug}`)}>
            Next →
          </button>
        </div>

        {/* Anime info panel */}
        {anime && (
          <div className={styles.infoPanel}>
            <div className={styles.infoPoster}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={anime.poster} alt={anime.name} />
            </div>
            <div className={styles.infoBody}>
              <Link href={`/anime/${animeId}`} className={styles.infoTitle}>{anime.name}</Link>
              {anime.jname && anime.jname !== anime.name && (
                <p className={styles.infoJname}>{anime.jname}</p>
              )}
              <div className={styles.infoMeta}>
                {anime.rating  && <span className={styles.infoRating}>★ {anime.rating}</span>}
                {anime.type    && <span className={styles.infoTag}>{anime.type}</span>}
                {anime.status  && <span className={styles.infoTag}>{(anime.status||"").replace(/_/g," ")}</span>}
                {moreInfo?.studios && <span className={styles.infoTag}>{moreInfo.studios}</span>}
              </div>
              {moreInfo?.genres?.length > 0 && (
                <div className={styles.infoGenres}>
                  {moreInfo.genres.slice(0,5).map(g => (
                    <Link key={g} href={`/browse?category=genre/${g.toLowerCase().replace(/ /g,"-")}`}
                      className="tag">{g}</Link>
                  ))}
                </div>
              )}
              {anime.description && (
                <p className={styles.infoDesc}>
                  {anime.description.replace(/<[^>]*>/g,"").slice(0,220)}
                  {anime.description.length > 220 ? "…" : ""}
                </p>
              )}
              <div className={styles.infoActions}>
                <Link href={`/anime/${animeId}`} className={styles.infoViewMore}>View full details →</Link>
                {nextEp && (
                  <button className={styles.nextEpBtn}
                    onClick={() => router.push(`/watch/${animeId}/${nextEp.epSlug}`)}>
                    Next Episode →
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Episode thumbnail */}
        {currentEp?.image && (
          <div className={styles.epThumb}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={currentEp.image} alt="" />
            {currentEp.title && <p>{currentEp.title}</p>}
          </div>
        )}

        {/* Comments */}
        <CommentsSection
          animeId={animeId}
          animeName={anime?.name || ""}
          epSlug={epSlug}
          epNumber={currentEp?.number}
        />
      </div>

      {/* ── Right column ──────────────────────────────────── */}
      <div className={styles.rightCol}>

        {/* Episode list */}
        <div className={styles.epSidebar}>
          <div className={styles.sideHead}>
            <p className={styles.sideTitle}>{anime?.name || "Episodes"}</p>
            <span className={styles.sideCount}>{eps.length} eps</span>
          </div>
          <div className={styles.epList}>
            {epsLoading && eps.length === 0 && (
              <div className={styles.skelWrap}>
                {Array.from({length:12}).map((_,i) => <div key={i} className={`skeleton ${styles.epSkel}`}/>)}
              </div>
            )}
            {displayEps.map(ep => (
              <Link key={ep.epSlug} href={`/watch/${animeId}/${ep.epSlug}`}
                className={`${styles.epItem} ${ep.epSlug===epSlug ? styles.epActive : ""}`}>
                <span className={styles.epNum}>Ep {ep.number}</span>
                <div className={styles.epBody}>
                  {ep.title && <span className={styles.epTitle}>{ep.title}</span>}
                  {ep.isFiller && <span className={styles.filler}>Filler</span>}
                </div>
              </Link>
            ))}
            {eps.length > 60 && !showAll && (
              <button className={styles.showAll} onClick={() => setShowAll(true)}>
                Show all {eps.length} episodes
              </button>
            )}
          </div>
        </div>

        {/* Seasons + Related + Recommended */}
        {sidebarSections.map(sec => (
          <div key={sec.label} className={styles.relatedBlock}>
            <h3 className={styles.relatedTitle}>{sec.label}</h3>
            <div className={styles.relatedList}>
              {sec.items.map(item => (
                <Link key={item.id} href={`/anime/${item.id}`} className={styles.relatedCard}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.poster} alt={item.name} className={styles.relatedPoster} loading="lazy" />
                  <div className={styles.relatedInfo}>
                    <p className={styles.relatedName}>{item.name}</p>
                    <div className={styles.relatedMeta}>
                      {item.type && <span>{item.type}</span>}
                      {item.episodes?.sub > 0 && <span className="badge badge-sub">{item.episodes.sub} eps</span>}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
