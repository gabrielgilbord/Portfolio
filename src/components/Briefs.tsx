import { briefs, type Lang } from "@/lib/content";
import styles from "./Briefs.module.css";

/** What agencies send me, written as comments pinned on the canvas, the way a design tool shows them. */
export default function Briefs({ lang }: { lang: Lang }) {
  return (
    <ul className={styles.board}>
      {briefs.map((b, i) => (
        <li key={i} className={styles.c}>
          <span className={styles.pin} aria-hidden="true">
            <img src="/me-160.webp" alt="" width={34} height={34} loading="lazy" />
          </span>
          <div className={styles.bubble}>
            <p className={`mono ${styles.who}`}>Gabriel Gil</p>
            <h3>{b.t[lang]}</h3>
            <p className={styles.d}>{b.d[lang]}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
