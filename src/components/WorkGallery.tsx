"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { projects, type Lang } from "@/lib/content";
import ui from "@/lib/content";
import { gsap, ScrollTrigger, reduced, finePointer } from "@/lib/gsap";
import styles from "./WorkGallery.module.css";

const FEATURED = ["syncbiosis", "atenta", "luxops", "planit", "muxgo", "frantana", "la-casa-del-abuelo"];

export default function WorkGallery({ lang }: { lang: Lang }) {
  const pin = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const list = FEATURED.map((s) => projects.find((p) => p.slug === s)!);

  useEffect(() => {
    const p = pin.current;
    const t = track.current;
    if (!p || !t || reduced() || !finePointer() || window.innerWidth < 900) return;
    const ctx = gsap.context(() => {
      const dist = () => t.scrollWidth - window.innerWidth + parseFloat(getComputedStyle(t).paddingLeft);
      const tween = gsap.to(t, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: {
          trigger: p,
          start: "top top",
          end: () => `+=${dist()}`,
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });
      gsap.utils.toArray<HTMLElement>(t.querySelectorAll("[data-img]")).forEach((img) => {
        gsap.fromTo(
          img,
          { xPercent: -6 },
          {
            xPercent: 6,
            ease: "none",
            scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
          },
        );
      });
    }, p);
    const ro = new ResizeObserver(() => ScrollTrigger.refresh());
    ro.observe(document.body);
    return () => {
      ro.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <div className={styles.pin} ref={pin}>
      <div className={styles.track} ref={track}>
        {list.map((p, i) => (
          <Link key={p.slug} href={`/${lang}/work/${p.slug}/`} className={styles.panel}>
            <div className={styles.frame}>
              <span className={styles.bar}>
                <i />
                <i />
                <i />
                <em>{p.host}</em>
              </span>
              <div className={styles.viewport}>
                <img
                  data-img
                  src={`/work/${p.img}-1600.webp`}
                  srcSet={`/work/${p.img}-800.webp 800w, /work/${p.img}-1600.webp 1600w`}
                  sizes="(max-width: 900px) 86vw, 62vw"
                  alt={`${p.name}: ${p.kind[lang]}`}
                  width={1600}
                  height={1000}
                  loading={i < 2 ? "eager" : "lazy"}
                  decoding="async"
                />
              </div>
            </div>
            <div className={styles.cap}>
              <span className={styles.idx}>
                {String(i + 1).padStart(2, "0")}/{String(list.length).padStart(2, "0")}
              </span>
              <h3>{p.name}</h3>
              <p>{p.kind[lang]}</p>
              <span className={styles.open}>{ui.work.open[lang]}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
