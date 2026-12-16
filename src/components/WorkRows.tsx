import Link from "next/link";
import ui, { projects, type Lang } from "@/lib/content";
import Build from "./Build";
import s from "./WorkRows.module.css";

const FEATURED = ["syncbiosis", "atenta", "luxops", "muxgo", "planit", "frantana-booking"];

export default function WorkRows({ lang }: { lang: Lang }) {
  return (
    <div className={s.rows}>
      {FEATURED.map((slug) => {
        const p = projects.find((x) => x.slug === slug)!;
        return (
          <article key={slug} className={s.row}>
            <div className={s.text}>
              <p className={`mono ${s.kind}`}>{p.kind[lang]}</p>
              <h3 className={s.name}>{p.name}</h3>
              <p className={s.sum}>{p.summary[lang]}</p>
              <ul className={s.built}>
                {p.built[lang].map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <Link href={`/${lang}/work/${slug}/`} className="btn">
                {ui.work.open[lang]}: {p.name}
              </Link>
            </div>
            <div className={s.shot}>
              <Build img={p.img} name={p.name} host={p.host} lang={lang} mode="scroll" sizes="(max-width: 900px) 92vw, 800px" />
            </div>
          </article>
        );
      })}
    </div>
  );
}
