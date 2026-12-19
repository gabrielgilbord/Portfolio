"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { projects, type Lang } from "@/lib/content";
import { tx } from "@/lib/automatizaciones/contenido";
import { gsap, finePointer, reduced } from "@/lib/gsap";
import styles from "./WorkIndex.module.css";

export default function WorkIndex({ lang }: { lang: Lang }) {
  const wrap = useRef<HTMLDivElement>(null);
  const prev = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState<number | null>(null);

  useEffect(() => {
    const w = wrap.current;
    const pv = prev.current;
    if (!w || !pv || !finePointer()) return;
    const qx = gsap.quickTo(pv, "x", { duration: 0.55, ease: "power3.out" });
    const qy = gsap.quickTo(pv, "y", { duration: 0.55, ease: "power3.out" });
    const qr = gsap.quickTo(pv, "rotation", { duration: 0.8, ease: "power3.out" });
    let lx = 0;
    const move = (e: PointerEvent) => {
      const r = w.getBoundingClientRect();
      qx(e.clientX - r.left);
      qy(e.clientY - r.top);
      qr(gsap.utils.clamp(-8, 8, (e.clientX - lx) * 0.6));
      lx = e.clientX;
    };
    w.addEventListener("pointermove", move);
    return () => w.removeEventListener("pointermove", move);
  }, []);

  useEffect(() => {
    const pv = prev.current;
    if (!pv || !finePointer()) return;
    gsap.to(pv, { autoAlpha: cur === null ? 0 : 1, scale: cur === null ? 0.85 : 1, duration: reduced() ? 0 : 0.35, ease: "power3.out" });
  }, [cur]);

  return (
    <div className={styles.idx} ref={wrap} onPointerLeave={() => setCur(null)}>
      {projects.map((p, i) => (
        <Link key={p.slug} href={`/${lang}/work/${p.slug}/`} className={styles.row} onPointerEnter={() => setCur(i)} onFocus={() => setCur(i)} onBlur={() => setCur(null)}>
          <b>{p.name}</b>
          <span>{p.kind[lang]}</span>
          <em>{p.host}</em>
        </Link>
      ))}
      <Link href={`/${lang}/automatizaciones/`} className={styles.row} onPointerEnter={() => setCur(projects.length)} onFocus={() => setCur(projects.length)} onBlur={() => setCur(null)}>
        <b>{tx.nav[lang]}</b>
        <span>{tx.tarjeta[lang]}</span>
        <em>{lang === "es" ? "5 demos" : "5 demos"}</em>
      </Link>
      <div className={styles.preview} ref={prev} aria-hidden="true">
        {projects.map((p, i) => (
          <img key={p.slug} src={`/work/${p.img}-800.webp`} alt="" loading="lazy" decoding="async" width={800} height={500} className={i === cur ? styles.on : undefined} />
        ))}
        <img src="/work/automatizaciones-800.webp" alt="" loading="lazy" decoding="async" width={800} height={500} className={cur === projects.length ? styles.on : undefined} />
      </div>
    </div>
  );
}
