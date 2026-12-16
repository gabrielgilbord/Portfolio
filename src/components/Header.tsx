"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ui, { type Lang } from "@/lib/content";
import styles from "./Header.module.css";

const PROFILE =
  "M0 56 L0 54 L40 50.6 L80 49.2 L120 47.9 L160 45 L200 43.6 L240 41.2 L280 41.8 L320 38.4 L360 35.2 L400 35.9 L440 32.3 L480 30.7 L520 28.9 L560 26.4 L600 27.3 L640 23.8 L680 21.1 L720 21.6 L760 17.9 L800 15.4 L840 14.8 L880 11.2 L920 9.1 L960 6.4 L1000 2 L1000 56Z";

export default function Header({ lang }: { lang: Lang }) {
  const path = usePathname() || `/${lang}/`;
  const other: Lang = lang === "en" ? "es" : "en";
  const otherPath = path.replace(/^\/(en|es)(?=\/|$)/, `/${other}`);
  const [alt, setAlt] = useState(0);
  const [solid, setSolid] = useState(false);
  const clip = useRef<SVGRectElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const f = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      setAlt(Math.round(f * 1949));
      setSolid(window.scrollY > 24);
      clip.current?.setAttribute("width", (f * 1000).toFixed(1));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, [path]);

  const remember = () => {
    try {
      localStorage.setItem("gg-lang", other);
    } catch {}
  };

  return (
    <header className={`${styles.h} ${solid ? styles.solid : ""}`}>
      <div className={styles.row}>
        <Link href={`/${lang}/`} className={styles.logo} aria-label="Gabriel Gil">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path d="M30.5 13A13 13 0 1 0 33 21.5" />
            <path d="M25.5 15.5A7.4 7.4 0 1 0 27.2 21.5H20" />
          </svg>
          <b>Gabriel Gil</b>
        </Link>
        <nav className={styles.nav} aria-label="Main">
          <Link href={`/${lang}/#work`}>{ui.nav.work[lang]}</Link>
          <Link href={`/${lang}/#briefs`}>{ui.nav.briefs[lang]}</Link>
          <Link href={`/${lang}/#terms`}>{ui.nav.terms[lang]}</Link>
        </nav>
        <span className={styles.alt} aria-hidden="true">
          <b>{alt}</b> m
        </span>
        <Link href={otherPath} className={styles.lang} hrefLang={other} onClick={remember} aria-label={lang === "en" ? "Ver en español" : "View in English"}>
          {other.toUpperCase()}
        </Link>
        <Link href={`/${lang}/#contact`} className={styles.cta}>
          {ui.nav.contact[lang]}
        </Link>
      </div>
      <svg className={styles.prof} viewBox="0 0 1000 56" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <clipPath id="hdr-clip">
            <rect ref={clip} x="0" y="0" width="0" height="56" />
          </clipPath>
        </defs>
        <path className={styles.bg} d={PROFILE} />
        <path className={styles.fg} d={PROFILE} clipPath="url(#hdr-clip)" />
      </svg>
    </header>
  );
}
