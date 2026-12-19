"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import ui, { type Lang } from "@/lib/content";
import { rutaIndice, rutaTraducida, tx } from "@/lib/automatizaciones/contenido";
import Logo from "./Logo";
import styles from "./Header.module.css";

export default function Header({ lang }: { lang: Lang }) {
  const path = usePathname() || `/${lang}/`;
  const other: Lang = lang === "en" ? "es" : "en";
  const otherPath = rutaTraducida(path, other) ?? path.replace(/^\/(en|es)(?=\/|$)/, `/${other}`);
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 16);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [path]);

  const remember = () => {
    try {
      localStorage.setItem("gg-lang", other);
    } catch {}
  };

  return (
    <header className={`${styles.h} ${solid ? styles.solid : ""}`}>
      <div className={styles.row}>
        <Link href={`/${lang}/`} className={styles.logo}>
          <Logo />
          <b>Gabriel Gil</b>
        </Link>
        <nav className={styles.nav} aria-label="Main">
          <Link href={`/${lang}/#work`}>{ui.nav.work[lang]}</Link>
          <Link href={`/${lang}/#briefs`}>{ui.nav.briefs[lang]}</Link>
          <Link href={rutaIndice(lang)} aria-current={/\/(automatizaciones|automations)\//.test(path) ? "page" : undefined}>
            {tx.nav[lang]}
          </Link>
          <Link href={`/${lang}/#terms`}>{ui.nav.terms[lang]}</Link>
        </nav>
        <Link href={otherPath} className={styles.lang} hrefLang={other} onClick={remember} aria-label={lang === "en" ? "Ver en español" : "View in English"}>
          {other === "es" ? "Español" : "English"}
        </Link>
        <Link href={`/${lang}/#contact`} className={styles.cta}>
          {ui.nav.contact[lang]}
        </Link>
      </div>
    </header>
  );
}
