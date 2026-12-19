import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EMAIL, LANGS, isLang, type Lang } from "@/lib/content";
import { demos, tx } from "@/lib/automatizaciones/contenido";
import Reveal from "@/components/Reveal";
import Flujo from "@/components/automatizaciones/Flujo";
import DemoWidget from "@/components/automatizaciones/DemoWidget";
import s from "../auto.module.css";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.flatMap((lang) => demos.map((d) => ({ lang, slug: d.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const d = demos.find((x) => x.slug === slug);
  if (!d || !isLang(lang)) return {};
  return {
    title: `${d.titulo[lang]} · ${tx.demo[lang]}`,
    description: `${d.problema[lang]} ${d.linea[lang]}`,
    alternates: { canonical: `/${lang}/automatizaciones/${slug}/`, languages: { es: `/es/automatizaciones/${slug}/`, en: `/en/automatizaciones/${slug}/` } },
  };
}

export default async function DemoPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang: l, slug } = await params;
  const i = demos.findIndex((x) => x.slug === slug);
  if (i < 0 || !isLang(l)) notFound();
  const lang: Lang = l;
  const d = demos[i];
  const next = demos[(i + 1) % demos.length];
  return (
    <article className={s.page}>
      <header className="wrap">
        <Link href={`/${lang}/automatizaciones/`} className={s.back}>
          ← {tx.volver[lang]}
        </Link>
        <p className={s.kicker}>
          {tx.demo[lang]} {d.n} · {d.para[lang]}
        </p>
        <Reveal as="h1" className={s.dTitle} now delay={0.1}>
          {d.titulo[lang]}
        </Reveal>
        <dl className={s.problem}>
          <dt>{tx.problema[lang]}</dt>
          <dd>{d.problema[lang]}</dd>
        </dl>
      </header>

      <section className={`wrap ${s.demoBox}`} aria-labelledby="demo">
        <p id="demo" className={s.label}>
          {tx.pruebalo[lang]}
        </p>
        {(() => {
          const bilingue = tx.bilingues.includes(d.slug);
          return (
            <>
              {!bilingue && tx.enEspanol[lang] && (
                <p className={s.lang} lang="en">
                  {tx.enEspanol[lang]}
                </p>
              )}
              <div lang={bilingue ? lang : "es"}>
                <DemoWidget slug={d.slug} lang={bilingue ? lang : "es"} />
              </div>
            </>
          );
        })()}
        {d.n8n && (
          <p className={s.n8n}>
            <a className="btn" href={d.n8n} download>
              {tx.n8n[lang]} (.json)
            </a>
            <span>{tx.n8nNota[lang]}</span>
          </p>
        )}
      </section>

      <section className={`wrap ${s.section}`} aria-labelledby="dentro">
        <h2 id="dentro" className={s.h2}>
          {tx.dentro[lang]}
        </h2>
        <div style={{ marginTop: 32 }}>
          <Flujo pasos={d.flujo} lang={lang} titulo={`${tx.dentro[lang]}: ${d.flujo.map((p) => p.t[lang]).join(" → ")}`} />
        </div>
      </section>

      <section className={`wrap ${s.section}`} aria-labelledby="falta">
        <h2 id="falta" className={s.h2}>
          {tx.falta[lang]}
        </h2>
        <ul className={s.need}>
          {d.necesita.map((n) => (
            <li key={n.es}>{n[lang]}</li>
          ))}
        </ul>
        <div className={s.ctas}>
          <a className="btn solid" href={`mailto:${EMAIL}?subject=${encodeURIComponent(`${tx.asunto[lang]}: ${d.titulo[lang]}`)}`}>
            {tx.escribir[lang]}
          </a>
          <Link className="btn" href={`/${lang}/automatizaciones/`}>
            {tx.volver[lang]}
          </Link>
        </div>
      </section>

      <Link href={`/${lang}/automatizaciones/${next.slug}/`} className={s.next}>
        <span>{tx.siguiente[lang]}</span>
        <b>{next.titulo[lang]}</b>
      </Link>
    </article>
  );
}
