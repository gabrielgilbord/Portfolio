import Link from "next/link";
import ui, { projects, type Lang } from "@/lib/content";
import Build from "./Build";
import Quote from "./Quote";
import s from "./WorkRows.module.css";

type Extra = { kind: "phone" | "page"; img: string; label: { en: string; es: string } };

const FEATURED: { slug: string; extra?: Extra }[] = [
  { slug: "syncbiosis", extra: { kind: "phone", img: "syncbiosis-m", label: { en: "Mobile", es: "Móvil" } } },
  { slug: "planit", extra: { kind: "page", img: "planit-map", label: { en: "Explore page", es: "Página Explorar" } } },
  { slug: "atenta", extra: { kind: "phone", img: "atenta-m", label: { en: "Mobile", es: "Móvil" } } },
  { slug: "luxops", extra: { kind: "page", img: "luxops-2", label: { en: "Further down the home page", es: "Más abajo en la portada" } } },
  { slug: "muxgo", extra: { kind: "phone", img: "muxgo-m", label: { en: "Mobile", es: "Móvil" } } },
  { slug: "frantana-booking" },
];

export default function WorkRows({ lang }: { lang: Lang }) {
  return (
    <div className={s.rows}>
      {FEATURED.map(({ slug, extra }, n) => {
        const p = projects.find((x) => x.slug === slug)!;
        return (
          <article key={slug} className={`${s.row} ${n % 2 ? s.flip : ""}`}>
            <div className={s.text}>
              <p className={`mono ${s.kind}`}>{p.kind[lang]}</p>
              <h3 className={s.name}>{p.name}</h3>
              <p className={s.sum}>{p.summary[lang]}</p>
              <ul className={s.built}>
                {p.built[lang].map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              {p.quote && <Quote q={p.quote} lang={lang} />}
              <Link href={`/${lang}/work/${slug}/`} className="btn">
                {ui.work.open[lang]}: {p.name}
              </Link>
            </div>
            <div className={`${s.shot} ${extra ? s[extra.kind] : ""}`}>
              <Build img={p.img} name={p.name} host={p.host} lang={lang} mode="scroll" sizes="(max-width: 900px) 92vw, 800px" className={s.main} />
              {extra && (
                <div className={s.extra}>
                  <Build
                    img={extra.img}
                    name={`${p.name}, ${extra.label[lang]}`}
                    host={extra.label[lang]}
                    lang={lang}
                    mode="scroll"
                    phone={extra.kind === "phone"}
                    sizes={extra.kind === "phone" ? "260px" : "(max-width: 900px) 80vw, 560px"}
                  />
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
