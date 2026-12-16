import Deck from "@/components/Deck";
import Pick from "@/components/Pick";
import ui from "@/lib/content";
import s from "./pick.module.css";

export default function Chooser() {
  return (
    <main className={s.pick}>
      <div className={s.top}>
        <span className={s.logo}>
          <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#161817" /><path d="M21.5 11.2A7 7 0 1 0 23 17h-6.5" fill="none" stroke="#F3F2EE" strokeWidth="3.2" strokeLinecap="round" /><circle cx="24.5" cy="8" r="2.4" fill="#4A57FF" /></svg>
          Gabriel Gil
        </span>
        <span className={s.where}>Gran Canaria · 28.0° N</span>
      </div>
      <div className={s.copy}>
        <h1 className={s.title}>
          <span lang="en">Your agency designs it. I build it.</span>
          <span lang="es" className={s.es}>Tu agencia lo diseña. Yo lo construyo.</span>
        </h1>
        <Pick lineEn={ui.pick.line} lineEs={ui.pick.line2} />
      </div>
      <div className={s.deck} aria-hidden="true">
        <Deck deal hint="" hintTouch="" linkable={false} />
      </div>
    </main>
  );
}
