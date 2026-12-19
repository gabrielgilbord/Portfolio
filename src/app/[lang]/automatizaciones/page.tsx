import type { Metadata } from "next";
import Link from "next/link";
import ui, { EMAIL, isLang, type Lang } from "@/lib/content";
import { bloques, demos, tx } from "@/lib/automatizaciones/contenido";
import Reveal from "@/components/Reveal";
import CopyEmail from "@/components/CopyEmail";
import s from "./auto.module.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : "es";
  return {
    title: tx.nav[lang],
    description: tx.lema[lang],
    alternates: { canonical: `/${lang}/automatizaciones/`, languages: { es: "/es/automatizaciones/", en: "/en/automatizaciones/" } },
    openGraph: { title: `${tx.titular[lang]} · Gabriel Gil`, description: tx.lema[lang], images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
  };
}

export default async function Automatizaciones({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : "es";
  const mailto = `mailto:${EMAIL}?subject=${encodeURIComponent(tx.asunto[lang])}`;
  return (
    <div className={s.page}>
      <header className="wrap">
        <p className={s.kicker}>{tx.kicker[lang]}</p>
        <Reveal as="h1" className={s.title} now delay={0.1}>
          {tx.titular[lang]}
        </Reveal>
        <p className={s.lema}>{tx.lema[lang]}</p>
        <div className={s.ctas}>
          <a className="btn solid" href={`/${lang}/automatizaciones/${demos[0].slug}/`}>
            {tx.probar[lang]}: {demos[0].titulo[lang].toLowerCase()}
          </a>
          <a className="btn" href="#contacto">
            {tx.escribir[lang]}
          </a>
        </div>
      </header>

      <section className={`wrap ${s.section}`} aria-labelledby="demos">
        <h2 id="demos" className={s.h2}>
          {tx.demosTitulo[lang]}
        </h2>
        <p className={s.intro}>{tx.demosIntro[lang]}</p>
        {bloques.map((b, bi) => (
          <div key={b.t.es}>
            <div className={s.blockHead}>
              <h3 id={`bloque-${bi}`}>{b.t[lang]}</h3>
              <p>{b.d[lang]}</p>
            </div>
            <ol className={s.list} aria-labelledby={`bloque-${bi}`}>
              {b.slugs.map((slug) => {
                const d = demos.find((x) => x.slug === slug)!;
                return (
                  <li key={d.slug} className={s.item}>
                    <Link href={`/${lang}/automatizaciones/${d.slug}/`}>
                      <span className={s.n}>{d.n}</span>
                      <b>
                        {d.titulo[lang]}
                        <span className={s.forWho}>{d.para[lang]}</span>
                      </b>
                      <p>{d.linea[lang]}</p>
                      <span className={s.go}>{tx.probar[lang]} →</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}

        <aside className={s.gestoria} aria-labelledby="gestorias">
          <div>
            <h2 id="gestorias">{tx.gestorias[lang]}</h2>
            <p>{tx.gestoriasP[lang]}</p>
          </div>
          <a className="btn light solid" href={`mailto:${EMAIL}?subject=${encodeURIComponent(tx.gestoriasAsunto[lang])}`}>
            {tx.escribir[lang]}
          </a>
        </aside>
      </section>

      <section className={`wrap ${s.section}`} aria-labelledby="como">
        <h2 id="como" className={s.h2}>
          {tx.como[lang]}
        </h2>
        <ol className={s.steps}>
          {tx.pasos.map((p) => (
            <li key={p.t.es}>
              <b>{p.t[lang]}</b>
              <p>{p.d[lang]}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={s.contact} id="contacto" aria-labelledby="contacto-t">
        <div className="wrap">
          <h2 id="contacto-t" className={s.h2}>
            {tx.contactoTitulo[lang]}
          </h2>
          <p className={s.contactP}>{tx.contactoP[lang]}</p>
          <div className={s.mail}>
            <span id="email">{EMAIL}</span>
            <a className="btn light solid" href={mailto}>
              {tx.escribir[lang]}
            </a>
            <CopyEmail email={EMAIL} label={ui.contact.copy[lang]} done={ui.contact.copied[lang]} className="btn light" />
          </div>
        </div>
        <footer className={`wrap ${s.foot}`}>
          <span>© 2026 Gabriel Gil</span>
          <span>
            <Link href={`/${lang}/`}>{lang === "es" ? "Volver al portfolio" : "Back to the portfolio"}</Link>
          </span>
        </footer>
      </section>
    </div>
  );
}
