import ui, { type Lang, type Project } from "@/lib/content";
import s from "./Quote.module.css";

/** A real client quote, shown as a comment from the client on the canvas. */
export default function Quote({ q, lang }: { q: NonNullable<Project["quote"]>; lang: Lang }) {
  const initials = q.by.replace(/^Centro de Danza /, "").split(" ").map((w) => w[0]).join("").slice(0, 2);
  return (
    <figure className={s.q}>
      <span className={s.pin} aria-hidden="true">{initials}</span>
      <div className={s.bubble}>
        <p className={`mono ${s.who}`}>
          {q.by} · {ui.cs.client[lang]}
        </p>
        <blockquote lang="es">«{q.text.es}»</blockquote>
        {lang === "en" && (
          <p className={s.tr}>
            {q.text.en} <span className="mono">({ui.cs.translated.en})</span>
          </p>
        )}
      </div>
    </figure>
  );
}
