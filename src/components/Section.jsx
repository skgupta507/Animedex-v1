import Link from "next/link";
import AnimeCard from "./AnimeCard";
import styles from "./Section.module.css";

export default function Section({ title, animes = [], viewAllLink, ranked = false, loading = false }) {
  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <h2 className="section-title">{title}</h2>
        {viewAllLink && (
          <Link href={viewAllLink} className={styles.viewAll}>
            View All
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </Link>
        )}
      </div>

      {loading ? (
        <div className={`scroll-row ${styles.row}`}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={styles.skelCard}>
              <div className={`skeleton ${styles.skelPoster}`} />
              <div className={`skeleton ${styles.skelLine}`} style={{ width:"80%", marginTop:8 }} />
              <div className={`skeleton ${styles.skelLine}`} style={{ width:"50%", marginTop:5 }} />
            </div>
          ))}
        </div>
      ) : animes.length === 0 ? (
        <div className={styles.empty}>
          <span>No data available</span>
          {viewAllLink && <Link href={viewAllLink} className={styles.emptyLink}>Try browsing →</Link>}
        </div>
      ) : (
        <div className={`scroll-row ${styles.row}`}>
          {animes.map((a, i) => (
            <AnimeCard key={a.id || i} anime={a} rank={ranked ? i + 1 : null} />
          ))}
        </div>
      )}
    </section>
  );
}
