"use client";
import { useEffect, useRef } from "react";
import { gsap, reduced } from "@/lib/gsap";
import styles from "./ParallaxShot.module.css";

export default function ParallaxShot({ img, alt, host, eager = false }: { img: string; alt: string; host: string; eager?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const pic = el.querySelector("img");
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { clipPath: "inset(10% 8% 0% 8% round 18px)" }, { clipPath: "inset(0% 0% 0% 0% round 14px)", ease: "none", scrollTrigger: { trigger: el, start: "top 95%", end: "top 25%", scrub: true } });
      gsap.fromTo(pic, { scale: 1.12, yPercent: -3 }, { scale: 1, yPercent: 3, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <div className={styles.frame} ref={ref}>
      <span className={styles.bar}>
        <i />
        <i />
        <i />
        <em>{host}</em>
      </span>
      <div className={styles.vp}>
        <img
          src={`/work/${img}-1600.webp`}
          srcSet={`/work/${img}-800.webp 800w, /work/${img}-1600.webp 1600w`}
          sizes="(max-width: 900px) 100vw, 1280px"
          alt={alt}
          width={1600}
          height={1000}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          decoding="async"
        />
      </div>
    </div>
  );
}
