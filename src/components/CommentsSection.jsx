"use client";
import { useState, useEffect } from "react";
import styles from "./CommentsSection.module.css";

// Disqus shortname — user sets this in .env.local:
// NEXT_PUBLIC_DISQUS_SHORTNAME=your-disqus-shortname
// Get a free shortname at: https://disqus.com/admin/create/
const DISQUS_SHORTNAME = process.env.NEXT_PUBLIC_DISQUS_SHORTNAME || "";

export default function CommentsSection({ animeId, animeName, epSlug, epNumber }) {
  const [loaded,  setLoaded]  = useState(false);
  const [enabled, setEnabled] = useState(false);

  // Generate a stable Disqus identifier per episode
  const identifier = `animedex-${animeId}-${epSlug}`;
  const title      = `${animeName} — Episode ${epNumber ?? epSlug}`;
  const url        = typeof window !== "undefined"
    ? `${window.location.origin}/watch/${animeId}/${epSlug}`
    : "";

  useEffect(() => {
    // Reset when episode changes
    setLoaded(false);
    setEnabled(false);
  }, [animeId, epSlug]);

  useEffect(() => {
    if (!enabled || !DISQUS_SHORTNAME) return;

    // If Disqus already loaded, reset it for the new page
    if (window.DISQUS) {
      window.DISQUS.reset({
        reload: true,
        config: function () {
          this.page.identifier = identifier;
          this.page.url        = url;
          this.page.title      = title;
        },
      });
      setLoaded(true);
      return;
    }

    // Initial Disqus load
    window.disqus_config = function () {
      this.page.url        = url;
      this.page.identifier = identifier;
      this.page.title      = title;
    };

    const script    = document.createElement("script");
    script.src      = `https://${DISQUS_SHORTNAME}.disqus.com/embed.js`;
    script.async    = true;
    script.setAttribute("data-timestamp", Date.now().toString());
    script.onload   = () => setLoaded(true);
    script.onerror  = () => setLoaded(false);
    document.body.appendChild(script);

    return () => {
      // Cleanup on unmount
      try { document.body.removeChild(script); } catch {}
    };
  }, [enabled, identifier, url, title]);

  // No shortname configured — show setup instructions
  if (!DISQUS_SHORTNAME) {
    return (
      <div className={styles.section}>
        <h3 className={styles.heading}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          Comments
        </h3>
        <div className={styles.setupCard}>
          <p className={styles.setupTitle}>💬 Enable Comments</p>
          <p className={styles.setupDesc}>
            Add a free Disqus comment section by setting{" "}
            <code>NEXT_PUBLIC_DISQUS_SHORTNAME</code> in your{" "}
            <code>.env.local</code> file.
          </p>
          <ol className={styles.setupSteps}>
            <li>Go to <a href="https://disqus.com/admin/create/" target="_blank" rel="noreferrer">disqus.com/admin/create</a></li>
            <li>Create a free site and copy your shortname</li>
            <li>Add to <code>.env.local</code>: <code>NEXT_PUBLIC_DISQUS_SHORTNAME=your-shortname</code></li>
            <li>Restart the server</li>
          </ol>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.section}>
      <h3 className={styles.heading}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        Comments
      </h3>

      {!enabled ? (
        <div className={styles.loadPrompt}>
          <p>Join the discussion for Episode {epNumber}</p>
          <button className={styles.loadBtn} onClick={() => setEnabled(true)}>
            Load Comments
          </button>
        </div>
      ) : (
        <div className={styles.disqusWrap}>
          {!loaded && <div className={styles.loadingRow}><div className="spinner" /><span>Loading comments…</span></div>}
          <div id="disqus_thread" className={styles.thread} />
        </div>
      )}
    </div>
  );
}
