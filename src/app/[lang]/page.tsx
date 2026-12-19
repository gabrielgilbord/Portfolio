import type { Metadata } from "next";
import Link from "next/link";
import ui, { terms, timeline, EMAIL, isLang, type Lang } from "@/lib/content";
import Reveal from "@/components/Reveal";
import Workbench from "@/components/Workbench";
import WorkRows from "@/components/WorkRows";
import WorkIndex from "@/components/WorkIndex";
import Briefs from "@/components/Briefs";
import CopyEmail from "@/components/CopyEmail";
import { rutaIndice, tx } from "@/lib/automatizaciones/contenido";
import s from "./home.module.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return {
    alternates: { canonical: `/${lang}/`, languages: { en: "/en/", es: "/es/", "x-default": "/" } },
  };
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : "en";
  return (
    <>
      <section className={s.hero}>
        <div className={`wrap ${s.heroTop}`}>
          <Reveal as="h1" className={s.title} now delay={0.1}>
            {ui.hero.title[lang]}
          </Reveal>
          <div className={s.heroSide}>
            <p className={`mono ${s.kicker}`}>{ui.hero.kicker[lang]}</p>
            <p className={s.lead}>{ui.hero.lead[lang]}</p>
            <div className={s.ctas}>
              <a className="btn solid" href={`/${lang}/#contact`}>
                {ui.hero.cta[lang]}
              </a>
              <a className="btn" href={`/${lang}/#work`}>
                {ui.hero.cta2[lang]}
              </a>
            </div>
          </div>
        </div>
        <div className={`wrap ${s.bench}`}>
          <Workbench lang={lang} />
        </div>
      </section>

      <section className={s.work} id="work">
        <div className={`wrap ${s.head}`}>
          <Reveal className={s.h2}>{ui.work.title[lang]}</Reveal>
          <p className={s.intro}>{ui.work.intro[lang]}</p>
        </div>
        <div className="wrap">
          <WorkRows lang={lang} />
          <h3 className={s.h3}>{ui.work.all[lang]}</h3>
          <WorkIndex lang={lang} />
        </div>
      </section>

      <section className={s.auto} id="automatizaciones" aria-labelledby="auto-t">
        <div className={`wrap ${s.autoGrid}`}>
          <div>
            <p className={`mono ${s.kicker}`}>{tx.kicker[lang]}</p>
            <h2 id="auto-t" className={s.autoTitle}>
              {tx.titular[lang]}
            </h2>
          </div>
          <div>
            <p className={s.intro}>{tx.lema[lang]}</p>
            <div className={s.ctas}>
              <Link className="btn solid" href={rutaIndice(lang)}>
                {lang === "es" ? "Ver las 5 demos" : "See the 5 demos"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className={s.briefs} id="briefs">
        <div className="wrap">
          <Reveal className={s.h2}>{ui.briefs.title[lang]}</Reveal>
          <Briefs lang={lang} />
        </div>
      </section>

      <section className={s.terms} id="terms">
        <div className={`wrap ${s.termsGrid}`}>
          <div>
            <Reveal className={s.h2}>{ui.terms.title[lang]}</Reveal>
            <p className={s.termsP}>{ui.terms.p1[lang]}</p>
            <p className={s.termsP}>{ui.terms.p2[lang]}</p>
          </div>
          <dl className={s.dl}>
            <p className={`mono ${s.dlHead}`}>{lang === "es" ? "Notas de entrega" : "Handoff notes"}</p>
            {terms.map(([a, b]) => (
              <div key={a.en}>
                <dt>{a[lang]}</dt>
                <dd>{b[lang]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={s.about} id="about">
        <div className={`wrap ${s.aboutGrid}`}>
          <figure className={`sel ${s.photo}`}>
            <i className="h" />
            <i className="h" />
            <i className="h" />
            <i className="h" />
            <span className={`mono ${s.photoTag}`}>gabriel-gil.jpg</span>
            <img src="/me-800.webp" alt="Gabriel Gil" width={800} height={868} loading="lazy" />
          </figure>
          <div>
            <Reveal className={s.h2}>{ui.about.title[lang]}</Reveal>
            <p className={s.say}>{ui.about.p[lang]}</p>
            <ol className={s.tl}>
              {timeline.map(([a, b]) => (
                <li key={a.en}>
                  <b>{a[lang]}</b>
                  <span>{b[lang]}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className={s.contact} id="contact">
        <div className="wrap">
          <div className={`sel ${s.selBox}`}>
            <i className="h" />
            <i className="h" />
            <i className="h" />
            <i className="h" />
            <span className={`mono ${s.selTag}`}>{EMAIL}</span>
            <Reveal className={s.big}>{ui.contact.title[lang]}</Reveal>
          </div>
          <p className={s.contactP}>{ui.contact.p[lang]}</p>
          <div className={s.mail}>
            <span id="email">{EMAIL}</span>
            <CopyEmail email={EMAIL} label={ui.contact.copy[lang]} done={ui.contact.copied[lang]} className="btn light solid" />
            <a className="btn light" href={`mailto:${EMAIL}`}>
              {ui.contact.mail[lang]}
            </a>
          </div>
        </div>
        <footer className={`wrap ${s.foot}`}>
          <span>© 2026 Gabriel Gil</span>
          <span className={s.links}>
            <a href="https://github.com/gabrielgilbord">GitHub</a>
            <a href="https://cota-studio-kohl.vercel.app">Cota</a>
            <Link href={lang === "en" ? "/es/" : "/en/"}>{lang === "en" ? "Español" : "English"}</Link>
          </span>
        </footer>
      </section>
    </>
  );
}
