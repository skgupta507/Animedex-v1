"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const [query, setQuery]     = useState("");
  const [suggestions, setSug] = useState([]);
  const [showSug, setShowSug] = useState(false);
  const [scrolled, setScroll] = useState(false);
  const [mobileOpen, setMob]  = useState(false);
  const debounce = useRef(null);
  const router   = useRouter();
  const pathname = usePathname();
  const { user, login } = useAuth();

  useEffect(() => {
    const fn = () => setScroll(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);
  useEffect(() => { setMob(false); }, [pathname]);

  function handleInput(e) {
    const v = e.target.value; setQuery(v);
    clearTimeout(debounce.current);
    if (!v.trim()) { setSug([]); setShowSug(false); return; }
    debounce.current = setTimeout(async () => {
      try { const d = await api.search(v, 1); setSug((d.animes||[]).slice(0,6)); setShowSug(true); } catch {}
    }, 320);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setShowSug(false);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  function pick(anime) { setQuery(""); setShowSug(false); router.push(`/anime/${anime.id}`); }

  const navLinks = [
    { href:"/",                           label:"Home"     },
    { href:"/browse?category=top-airing", label:"Airing"   },
    { href:"/browse?category=most-popular",label:"Popular" },
    { href:"/browse?category=upcoming",   label:"Upcoming" },
  ];

  return (
    <nav className={`${styles.nav} ${scrolled ? styles.scrolled : ""}`}>
      <div className={styles.inner}>
        {/* Logo */}
        <Link href="/" className={styles.logo}>
          <span className={styles.logoMark}>🎌</span>
          <span className={styles.logoText}>Animedex</span>
        </Link>

        {/* Nav links */}
        <div className={styles.links}>
          {navLinks.map(l => (
            <Link key={l.href} href={l.href}
              className={`${styles.link} ${pathname === l.href.split("?")[0] ? styles.active : ""}`}>
              {l.label}
            </Link>
          ))}
        </div>

        {/* Search */}
        <form className={styles.searchForm} onSubmit={handleSubmit}>
          <input value={query} onChange={handleInput}
            onFocus={() => suggestions.length && setShowSug(true)}
            onBlur={() => setTimeout(() => setShowSug(false), 180)}
            placeholder="Search anime…" className={styles.input} aria-label="Search" />
          <button type="submit" className={styles.searchBtn} aria-label="Search">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
          </button>
          {showSug && suggestions.length > 0 && (
            <ul className={styles.dropdown}>
              {suggestions.map(a => (
                <li key={a.id} className={styles.dropItem} onMouseDown={() => pick(a)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.poster} alt="" className={styles.dropImg} />
                  <div>
                    <p className={styles.dropTitle}>{a.name}</p>
                    <span className={styles.dropMeta}>{a.type} · {a.episodes?.sub ?? "?"} eps</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </form>

        {/* Auth */}
        <div className={styles.authArea}>
          {user ? (
            <Link href="/profile" className={styles.avatarBtn} title={user.name}>
              {user.avatar?.large
                ? <img src={user.avatar.large} alt={user.name} className={styles.avatarImg} />
                : <span className={styles.avatarInitial}>{user.name?.[0]?.toUpperCase()}</span>
              }
            </Link>
          ) : (
            <button className={styles.loginBtn} onClick={login}>Login</button>
          )}
        </div>

        {/* Burger */}
        <button className={styles.burger} onClick={() => setMob(!mobileOpen)} aria-label="Menu">
          {mobileOpen
            ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
            : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
          }
        </button>
      </div>

      {mobileOpen && (
        <div className={styles.mobileMenu}>
          {navLinks.map(l => <Link key={l.href} href={l.href} className={styles.mobileLink}>{l.label}</Link>)}
          {user
            ? <Link href="/profile" className={styles.mobileLink}>👤 {user.name}</Link>
            : <button className={styles.mobileLink} style={{textAlign:"left"}} onClick={login}>Login with AniList</button>
          }
        </div>
      )}
    </nav>
  );
}
