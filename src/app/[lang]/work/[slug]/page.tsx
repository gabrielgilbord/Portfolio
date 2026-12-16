import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ui, { projects, LANGS, isLang, type Lang } from "@/lib/content";
import Reveal from "@/components/Reveal";
import Build from "@/components/Build";
import Quote from "@/components/Quote";
import s from "./case.module.css";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.flatMap((lang) => projects.map((p) => ({ lang, slug: p.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = projects.find((x) => x.slug === slug);
  if (!p || !isLang(lang)) return {};
  return {
    title: `${p.name}, ${p.kind[lang]}`,
    description: p.summary[lang],
    alternates: { canonical: `/${lang}/work/${slug}/`, languages: { en: `/en/work/${slug}/`, es: `/es/work/${slug}/` } },
    openGraph: { title: `${p.name} · Gabriel Gil`, description: p.summary[lang], images: [{ url: `/work/${p.img}-1600.webp`, width: 1600, height: 1000 }] },
  };
}

export default async function Case({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang: l, slug } = await params;
  const i = projects.findIndex((x) => x.slug === slug);
  if (i < 0 || !isLang(l)) notFound();
  const lang: Lang = l;
  const p = projects[i];
  const next = projects[(i + 1) % projects.length];
  const t = ui.cs;
  return (
    <article className={s.cs}>
      <header className={`wrap ${s.head}`}>
        <Link href={`/${lang}/#work`} className={s.back}>
          ← {t.back[lang]}
        </Link>
        <p className={s.kind}>{p.kind[lang]}</p>
        <Reveal as="h1" className={s.title} now delay={0.2}>
          {p.name}
        </Reveal>
        <dl className={s.meta}>
          <div>
            <dt>{t.role[lang]}</dt>
            <dd>{p.role[lang]}</dd>
          </div>
          <div>
            <dt>{t.type[lang]}</dt>
            <dd>{p.tags.join(", ")}</dd>
          </div>
          <div>
            <dt>{t.site[lang]}</dt>
            <dd>
              <a href={p.url} target="_blank" rel="noopener">
                {p.host} ↗
              </a>
            </dd>
          </div>
        </dl>
      </header>

      <div className={`wrap ${s.shot}`}>
        <Build img={p.img} name={p.name} host={p.host} lang={lang} mode="auto" eager sizes="(max-width: 900px) 100vw, 1300px" />
      </div>

      <section className={`wrap ${s.body}`}>
        <p className={`${s.summary} serif`}>{p.summary[lang]}</p>
        {p.quote && (
          <div className={s.quote}>
            <Quote q={p.quote} lang={lang} />
          </div>
        )}
        <div className={s.cols}>
          <div>
            <h2 className={s.h}>{t.brief[lang]}</h2>
            <p className={`${s.brief} serif`}>{p.brief[lang]}</p>
          </div>
          <div>
            <h2 className={s.h}>{t.built[lang]}</h2>
            <ul className={s.built}>
              {p.built[lang].map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {p.extra && (
        <div className={`wrap ${s.shot}`}>
          <Build img={p.extra} name={p.name} host={p.host} lang={lang} mode="scroll" sizes="(max-width: 900px) 100vw, 1300px" />
        </div>
      )}

      <section className={`wrap ${s.cta}`}>
        <p className="serif">{t.cta[lang]}</p>
        <div className={s.ctaRow}>
          <Link className="btn solid" href={`/${lang}/#contact`}>
            {ui.contact.title[lang]}
          </Link>
          <a className="btn" href={p.url} target="_blank" rel="noopener">
            {t.visit[lang]} ↗
          </a>
        </div>
      </section>

      <Link href={`/${lang}/work/${next.slug}/`} className={s.next}>
        <span className={s.nextLabel}>{t.next[lang]}</span>
        <span className={s.nextName}>{next.name}</span>
        <span className={s.nextImg} aria-hidden="true">
          <img src={`/work/${next.img}-800.webp`} alt="" loading="lazy" width={800} height={500} />
        </span>
      </Link>
    </article>
  );
}
