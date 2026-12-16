"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { projects, type Lang } from "@/lib/content";
import { gsap, reduced, finePointer } from "@/lib/gsap";
import styles from "./Deck.module.css";

type Props = { lang?: Lang; deal?: boolean; hint: string; hintTouch: string; linkable?: boolean };

export default function Deck({ lang = "en", deal = true, hint, hintTouch, linkable = true }: Props) {
  const fan = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);
  const n = projects.length;

  useEffect(() => {
    const root = fan.current;
    if (!root || !finePointer()) return;
    const cards = gsap.utils.toArray<HTMLElement>(root.querySelectorAll("[data-card]"));
    const mid = (n - 1) / 2;
    const pose = (i: number, spread: number, lift = -1) => {
      const d = i - mid;
      const isLift = i === lift;
      const near = lift >= 0 ? Math.max(0, 1 - Math.abs(i - lift) / 2.2) : 0;
      return {
        rotation: d * spread,
        x: d * spread * 4.2,
        y: Math.abs(d) * spread * 0.9 - (isLift ? 70 : near * 22),
        scale: isLift ? 1.08 : 1,
        zIndex: isLift ? 100 : 50 - Math.round(Math.abs(d)),
      };
    };
    const SPREAD = 5.2;
    const dealt = sessionStorage.getItem("gg-dealt") === "1";
    if (deal && !dealt && !reduced()) {
      gsap.set(cards, { y: () => window.innerHeight * 0.9, rotation: () => gsap.utils.random(-14, 14), opacity: 0, scale: 0.9 });
      gsap.to(cards, {
        opacity: 1,
        scale: 1,
        duration: 1.25,
        ease: "expo.out",
        stagger: { each: 0.075, from: "center" },
        delay: 0.25,
        rotation: (i) => pose(i, SPREAD).rotation,
        x: (i) => pose(i, SPREAD).x,
        y: (i) => pose(i, SPREAD).y,
        onComplete: () => sessionStorage.setItem("gg-dealt", "1"),
      });
    } else {
      cards.forEach((c, i) => gsap.set(c, pose(i, SPREAD)));
    }
    gsap.set(cards, { zIndex: (i) => pose(i, SPREAD).zIndex });

    const tiltX = gsap.quickTo(root, "rotationX", { duration: 0.9, ease: "power3.out" });
    const tiltY = gsap.quickTo(root, "rotationY", { duration: 0.9, ease: "power3.out" });
    let spread = SPREAD;
    let lift = -1;
    const apply = () => {
      cards.forEach((c, i) => {
        const p = pose(i, spread, lift);
        gsap.to(c, { ...p, duration: 0.7, ease: "power3.out", overwrite: "auto" });
      });
    };
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const ny = (e.clientY - (r.top + r.height / 2)) / r.height;
      tiltY(gsap.utils.clamp(-14, 14, nx * 18));
      tiltX(gsap.utils.clamp(-8, 10, 6 - ny * 10));
      const inside = e.clientX > r.left - 80 && e.clientX < r.right + 80 && e.clientY > r.top - 60 && e.clientY < r.bottom + 60;
      const ns = inside ? 7.4 : SPREAD;
      let nl = -1;
      if (inside) {
        const t = gsap.utils.clamp(0, 1, (e.clientX - r.left) / r.width);
        nl = Math.round(t * (n - 1));
      }
      if (ns !== spread || nl !== lift) {
        spread = ns;
        lift = nl;
        setActive(nl);
        apply();
      }
    };
    const onLeave = () => {
      spread = SPREAD;
      lift = -1;
      setActive(-1);
      apply();
      tiltX(6);
      tiltY(0);
    };
    gsap.set(root, { rotationX: 6 });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      gsap.killTweensOf(cards);
    };
  }, [deal, n]);

  const cur = active >= 0 ? projects[active] : null;

  const Card = ({ p, i }: { p: (typeof projects)[number]; i: number }) => {
    const inner = (
      <>
        <span className={styles.bar}>
          <i />
          <i />
          <i />
          <em>{p.host}</em>
        </span>
        <img src={`/work/${p.img}-800.webp`} alt="" width={800} height={500} loading={i < 4 ? "eager" : "lazy"} decoding="async" draggable={false} />
      </>
    );
    return linkable ? (
      <Link href={`/${lang}/work/${p.slug}/`} className={styles.card} data-card aria-label={`${p.name}, ${p.kind[lang]}`}>
        {inner}
      </Link>
    ) : (
      <div className={styles.card} data-card aria-hidden="true">
        {inner}
      </div>
    );
  };

  return (
    <>
    <div className={styles.touch}>
      <div className={styles.rail}>
        {projects.map((p, i) => (
          <Card key={p.slug} p={p} i={i} />
        ))}
      </div>
      <p className={styles.hint}>{hintTouch}</p>
    </div>
    <div className={styles.stage}>
      <div className={styles.fan} ref={fan}>
        {projects.map((p, i) => (
          <Card key={p.slug} p={p} i={i} />
        ))}
      </div>
      <p className={styles.hint} aria-live="polite">
        {cur ? (
          <>
            <b>{cur.name}</b> {cur.kind[lang]}
          </>
        ) : (
          hint
        )}
      </p>
    </div>
    </>
  );
}
