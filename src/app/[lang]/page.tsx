import type { Metadata } from "next";
import Link from "next/link";
import ui, { terms, timeline, EMAIL, isLang, type Lang } from "@/lib/content";
import Deck from "@/components/Deck";
import Reveal from "@/components/Reveal";
import WorkGallery from "@/components/WorkGallery";
import WorkIndex from "@/components/WorkIndex";
import Briefs from "@/components/Briefs";
import CopyEmail from "@/components/CopyEmail";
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
        <div className={s.heroCopy}>
          <p className={s.kicker}>{ui.hero.kicker[lang]}</p>
          <Reveal as="h1" className={s.title} now delay={0.15}>
            {ui.hero.title[lang]}
          </Reveal>
          <p className={`${s.lead} serif`}>{ui.hero.lead[lang]}</p>
          <div className={s.ctas}>
            <a className="btn solid" href={`/${lang}/#contact`}>
              {ui.hero.cta[lang]}
            </a>
            <a className="btn" href={`/${lang}/#work`}>
              {ui.hero.cta2[lang]}
            </a>
          </div>
        </div>
        <div className={s.deck}>
          <Deck lang={lang} hint={ui.hero.deck[lang]} hintTouch={ui.hero.deckTouch[lang]} />
        </div>
      </section>

      <section className={s.work} id="work">
        <div className={`wrap ${s.workHead}`}>
          <Reveal className={s.h2}>{ui.work.title[lang]}</Reveal>
          <p className={`${s.intro} serif`}>{ui.work.intro[lang]}</p>
        </div>
        <WorkGallery lang={lang} />
        <div className="wrap">
          <h3 className={s.h3}>{ui.work.all[lang]}</h3>
          <WorkIndex lang={lang} />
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
            <p className={`${s.termsP} serif`}>{ui.terms.p1[lang]}</p>
            <p className={`${s.termsP} serif`}>{ui.terms.p2[lang]}</p>
          </div>
          <dl className={s.dl}>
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
          <div>
            <Reveal className={s.h2}>{ui.about.title[lang]}</Reveal>
            <p className={`${s.say} serif`}>{ui.about.p[lang]}</p>
          </div>
          <ol className={s.tl}>
            {timeline.map(([a, b]) => (
              <li key={a.en}>
                <b>{a[lang]}</b>
                <span>{b[lang]}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={s.contact} id="contact">
        <div className="wrap">
          <p className={s.summit}>{ui.contact.kicker[lang]}</p>
          <Reveal className={s.big}>{ui.contact.title[lang]}</Reveal>
          <p className={`${s.contactP} serif`}>{ui.contact.p[lang]}</p>
          <div className={s.mail}>
            <span id="email">{EMAIL}</span>
            <CopyEmail email={EMAIL} label={ui.contact.copy[lang]} done={ui.contact.copied[lang]} className="btn light solid" />
            <a className="btn light" href={`mailto:${EMAIL}`}>
              {ui.contact.mail[lang]}
            </a>
          </div>
        </div>
        <svg className={s.ridge} viewBox="0 0 1600 240" preserveAspectRatio="none" aria-hidden="true">
          <path fill="#2633C4" d="M0 120 C 200 90, 380 110, 560 70 S 900 30, 1120 8 S 1400 60, 1600 50 L1600 240 L0 240Z" />
          <path fill="#1E29A6" d="M0 180 C 220 150, 420 170, 620 140 S 1000 130, 1240 160 S 1500 170, 1600 150 L1600 240 L0 240Z" />
        </svg>
        <footer className={s.foot}>
          <span>© 2026 Gabriel Gil</span>
          <span>
            <a href="https://github.com/gabrielgilbord">GitHub</a>
            {"  ·  "}
            <a href="https://cota-studio-kohl.vercel.app">Cota</a>
            {"  ·  "}
            <Link href={lang === "en" ? "/es/" : "/en/"}>{lang === "en" ? "Español" : "English"}</Link>
          </span>
        </footer>
      </section>
    </>
  );
}
