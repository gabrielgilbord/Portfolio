"use client";
import { useEffect, useRef } from "react";
import { briefs, type Lang } from "@/lib/content";
import { gsap, ScrollTrigger, reduced } from "@/lib/gsap";
import styles from "./Briefs.module.css";

export default function Briefs({ lang }: { lang: Lang }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(el.children).forEach((li) => {
        ScrollTrigger.create({ trigger: li, start: "top 62%", end: "bottom 38%", toggleClass: { targets: li, className: styles.on } });
      });
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <ol className={styles.list} ref={ref}>
      {briefs.map((b, i) => (
        <li key={i} className={styles.item}>
          <h3>{b.t[lang]}</h3>
          <p className="serif">{b.d[lang]}</p>
        </li>
      ))}
    </ol>
  );
}
