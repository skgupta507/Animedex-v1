import Link from "next/link";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <span className={styles.logo}>▶ Animedex</span>
          <p>Your anime universe — Sub & Dub in HD.</p>
        </div>
        <div className={styles.col}>
          <h4>Browse</h4>
          <Link href="/browse?category=top-airing">Top Airing</Link>
          <Link href="/browse?category=most-popular">Most Popular</Link>
          <Link href="/browse?category=most-favorite">Most Favorite</Link>
          <Link href="/browse?category=upcoming">Upcoming</Link>
          <Link href="/browse?category=recently-updated">Recently Updated</Link>
        </div>
        <div className={styles.col}>
          <h4>Genres</h4>
          <Link href="/browse?category=genre/action">Action</Link>
          <Link href="/browse?category=genre/romance">Romance</Link>
          <Link href="/browse?category=genre/fantasy">Fantasy</Link>
          <Link href="/browse?category=genre/comedy">Comedy</Link>
          <Link href="/browse?category=genre/thriller">Thriller</Link>
        </div>
        <div className={styles.col}>
          <h4>Info</h4>
          <a href="https://hianime.dk" target="_blank" rel="noreferrer">Source</a>
          <a href="https://github.com" target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </div>
      <div className={styles.bottom}>
        <p>Animedex does not host video files. All content is aggregated from third-party public sources.</p>
        <p>© {new Date().getFullYear()} Animedex</p>
      </div>
    </footer>
  );
}
