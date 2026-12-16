"use client";
import { useRouter } from "next/navigation";
import styles from "./Pick.module.css";

export default function Pick({ lineEn, lineEs }: { lineEn: string; lineEs: string }) {
  const router = useRouter();
  const go = (l: "en" | "es") => (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem("gg-lang", l);
    } catch {}
    window.scrollTo(0, 0);
    router.push(`/${l}/`, { scroll: true });
  };
  return (
    <div className={styles.pick}>
      <p className="serif">
        <span lang="en">{lineEn}</span> <span lang="es">{lineEs}</span>
      </p>
      <div className={styles.row}>
        <a href="/en/" lang="en" hrefLang="en" className="btn solid" onClick={go("en")}>
          Enter in English
        </a>
        <a href="/es/" lang="es" hrefLang="es" className="btn" onClick={go("es")}>
          Entrar en español
        </a>
      </div>
    </div>
  );
}
