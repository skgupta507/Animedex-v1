"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import styles from "./SpotlightBanner.module.css";

export default function SpotlightBanner({ spotlights = [], loading = false }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (spotlights.length < 2) return;
    const t = setInterval(() => setIdx(i => (i + 1) % spotlights.length), 6000);
    return () => clearInterval(t);
  }, [spotlights.length]);

  if (loading) return <div className={styles.skeleton} />;

  if (!spotlights.length) return (
    <div className={styles.empty}>
      <div className={styles.emptyInner}>
        <h1 className={styles.emptyTitle}>Watch Anime Free</h1>
        <p className={styles.emptyDesc}>Sub &amp; Dub — no account needed</p>
        <Link href="/browse?category=top-airing" className={styles.emptyBtn}>Browse Anime →</Link>
      </div>
    </div>
  );

  const item = spotlights[idx];
  // Strip HTML tags from description
  const desc = (item.description || "").replace(/<[^>]*>/g, "");

  return (
    <div className={styles.banner}>
      <div key={idx} className={styles.bg} style={{ backgroundImage: `url(${item.banner || item.poster})` }} />
      <div className={styles.gradient} />

      <div className={styles.content}>
        <div className={styles.rankBadge}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
          #{idx + 1} Spotlight
        </div>
        <h1 className={styles.title}>{item.name}</h1>
        {desc && <p className={styles.desc}>{desc}</p>}
        {item.otherInfo?.length > 0 && (
          <div className={styles.tags}>
            {item.otherInfo.slice(0, 3).map(t => <span key={t} className="tag">{t}</span>)}
          </div>
        )}
        <div className={styles.epBadges}>
          {item.episodes?.sub > 0 && <span className="badge badge-sub">SUB {item.episodes.sub}</span>}
          {item.episodes?.dub > 0 && <span className="badge badge-dub">DUB {item.episodes.dub}</span>}
        </div>
        {/* Buttons always visible — pushed by flex layout, not by description length */}
        <div className={styles.actions}>
          <Link href={`/anime/${item.id}`} className={styles.btnPlay}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>
            Watch Now
          </Link>
          <Link href={`/anime/${item.id}`} className={styles.btnInfo}>Details</Link>
        </div>
      </div>

      <div className={styles.dots}>
        {spotlights.slice(0, 8).map((_, i) => (
          <button key={i} className={`${styles.dot} ${i === idx ? styles.dotActive : ""}`}
            onClick={() => setIdx(i)} aria-label={`Slide ${i + 1}`} />
        ))}
      </div>
    </div>
  );
}
