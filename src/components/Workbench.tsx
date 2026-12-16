"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ui, { projects, type Lang } from "@/lib/content";
import { reduced } from "@/lib/gsap";
import Build, { type BuildHandle } from "./Build";
import styles from "./Workbench.module.css";

export default function Workbench({ lang, linkable = true }: { lang: Lang; linkable?: boolean }) {
  const [i, setI] = useState(0);
  const touched = useRef(false);
  const visible = useRef(true);
  const timer = useRef<number | undefined>(undefined);
  const build = useRef<BuildHandle>(null);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const p = projects[i];

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const btn = list.current?.querySelector<HTMLElement>(`[data-i="${i}"]`);
    const sc = list.current;
    if (btn && sc && sc.scrollWidth > sc.clientWidth) sc.scrollTo({ left: btn.offsetLeft - 16, behavior: reduced() ? "auto" : "smooth" });
  }, [i]);

  const next = () => {
    window.clearTimeout(timer.current);
    if (touched.current || reduced()) return;
    timer.current = window.setTimeout(() => {
      if (touched.current) return;
      if (!visible.current) return next();
      setI((n) => (n + 1) % projects.length);
    }, 3200);
  };

  const pick = (n: number) => {
    touched.current = true;
    window.clearTimeout(timer.current);
    if (n === i) build.current?.play();
    else setI(n);
  };

  return (
    <div className={styles.bench} ref={box}>
      <div className={styles.bar}>
        <span className="mono">gabriel-gil / {ui.nav.work[lang].toLowerCase()} / {p.slug}</span>
        <span className={`mono ${styles.zoom}`}>{i + 1} / {projects.length}</span>
      </div>

      <div className={styles.pages} ref={list} role="tablist" aria-label={ui.hero.pages[lang]}>
        <p className={`mono ${styles.ph}`}>{ui.hero.pages[lang]}</p>
        {projects.map((x, n) => (
          <button key={x.slug} type="button" role="tab" aria-selected={n === i} data-i={n} className={styles.page} onClick={() => pick(n)}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3 0v12M9 0v12M0 3h12M0 9h12" stroke="currentColor" strokeWidth="1.2" fill="none" />
            </svg>
            {x.name}
          </button>
        ))}
      </div>

      <div className={styles.canvas} role="tabpanel">
        <Build key={p.slug} ref={build} img={p.img} name={p.name} host={p.host} lang={lang} mode="auto" eager={i === 0} sizes="(max-width: 900px) 92vw, 760px" onBuilt={next} />
        <p className={styles.note}>{ui.hero.note[lang]}</p>
      </div>

      <aside className={styles.inspect} aria-label={ui.hero.inspect[lang]}>
        <p className={`mono ${styles.ph}`}>{ui.hero.inspect[lang]}</p>
        <dl>
          <div>
            <dt className="mono">{ui.cs.type[lang]}</dt>
            <dd>{p.kind[lang]}</dd>
          </div>
          <div>
            <dt className="mono">{ui.cs.role[lang]}</dt>
            <dd>{p.role[lang]}</dd>
          </div>
          <div>
            <dt className="mono">Stack</dt>
            <dd className={styles.tags}>
              {p.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="mono">{ui.cs.site[lang]}</dt>
            <dd>
              <a href={p.url} target="_blank" rel="noopener">
                {p.host}
              </a>
            </dd>
          </div>
        </dl>
        <div className={styles.acts}>
          {linkable && (
            <Link href={`/${lang}/work/${p.slug}/`} className="btn solid">
              {ui.work.open[lang]}
            </Link>
          )}
          <button type="button" className="btn" onClick={() => pick(i)}>
            {ui.hero.replay[lang]}
          </button>
        </div>
      </aside>
    </div>
  );
}
