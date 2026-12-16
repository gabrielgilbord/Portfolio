"use client";
import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";
import ui, { type Lang } from "@/lib/content";
import { gsap, ScrollTrigger, reduced } from "@/lib/gsap";
import styles from "./Build.module.css";

export type BuildHandle = { play: () => void };

type Props = {
  img: string;
  name: string;
  host: string;
  lang: Lang;
  mode: "auto" | "scroll";
  eager?: boolean;
  sizes?: string;
  onBuilt?: () => void;
  phone?: boolean;
  className?: string;
};

/**
 * A frame that goes from the wireframe (traced from the live site) to the live screenshot.
 * The progress lives in one CSS variable, --p, so the clip, the build line and the label stay in step.
 */
const Build = forwardRef<BuildHandle, Props>(function Build({ img, name, host, lang, mode, eager, sizes = "(max-width: 900px) 100vw, 900px", onBuilt, phone, className }, ref) {
  const root = useRef<HTMLElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  const built = useRef(onBuilt);
  built.current = onBuilt;

  const set = (p: number) => {
    const el = root.current;
    if (!el) return;
    el.style.setProperty("--p", String(p));
    el.dataset.state = p >= 1 ? "live" : p <= 0 ? "wire" : "build";
    if (pct.current) pct.current.textContent = `${ui.hero.building[lang]} ${Math.round(p * 100)}%`;
  };

  const play = () => {
    tween.current?.kill();
    if (reduced()) {
      set(1);
      return;
    }
    const o = { p: 0 };
    set(0);
    tween.current = gsap.to(o, {
      p: 1,
      duration: 2.1,
      delay: 0.5,
      ease: "power2.inOut",
      onUpdate: () => set(o.p),
      onComplete: () => built.current?.(),
    });
  };

  useImperativeHandle(ref, () => ({ play }));

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (reduced()) {
      set(1);
      return;
    }
    if (mode === "auto") {
      play();
      return () => {
        tween.current?.kill();
      };
    }
    set(0);
    const o = { p: 0 };
    const t = gsap.to(o, {
      p: 1,
      ease: "none",
      onUpdate: () => set(o.p),
      scrollTrigger: { trigger: el, start: "top 78%", end: "center 42%", scrub: 0.5 },
    });
    return () => {
      t.scrollTrigger?.kill();
      t.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, mode]);

  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <figure className={`${styles.b} ${phone ? styles.phone : ""} ${className || ""}`} ref={root} data-state="wire" style={{ ["--p" as string]: 0 }}>
      <figcaption className={styles.cap}>
        <span className="mono" ref={tag}>
          {name}
        </span>
        <span className={`mono ${styles.state}`}>
          <i className={styles.wireL}>{ui.hero.wire[lang]}</i>
          <i className={styles.buildL} ref={pct} />
          <i className={styles.liveL}>
            {ui.hero.live[lang]} · {host}
          </i>
        </span>
      </figcaption>
      <div className={styles.frame}>
        <img
          className={styles.wire}
          src={`/work/${img}-wf-1600.webp`}
          srcSet={phone ? `/work/${img}-wf-800.webp 520w, /work/${img}-wf-1600.webp 780w` : `/work/${img}-wf-800.webp 800w, /work/${img}-wf-1600.webp 1600w`}
          sizes={sizes}
          alt=""
          width={phone ? 780 : 1600}
          height={phone ? 1688 : 1000}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
        />
        <div className={styles.live}>
          <img
            src={`/work/${img}-1600.webp`}
            srcSet={phone ? `/work/${img}-800.webp 520w, /work/${img}-1600.webp 780w` : `/work/${img}-800.webp 800w, /work/${img}-1600.webp 1600w`}
            sizes={sizes}
            alt={`${name}, ${host}`}
            width={phone ? 780 : 1600}
            height={phone ? 1688 : 1000}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : "auto"}
            decoding="async"
          />
        </div>
        <span className={styles.line} aria-hidden="true" />
        <i className={styles.hd} aria-hidden="true" />
        <i className={styles.hd} aria-hidden="true" />
        <i className={styles.hd} aria-hidden="true" />
        <i className={styles.hd} aria-hidden="true" />
      </div>
      <div className={`mono ${styles.dim}`} aria-hidden="true">
        <span>{phone ? 390 : 1440}</span>
      </div>
    </figure>
  );
});

export default Build;
