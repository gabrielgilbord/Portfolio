import Workbench from "@/components/Workbench";
import Pick from "@/components/Pick";
import Logo from "@/components/Logo";
import ui from "@/lib/content";
import s from "./pick.module.css";

export default function Chooser() {
  return (
    <main className={s.pick}>
      <div className={`wrap ${s.top}`}>
        <span className={s.logo}>
          <Logo />
          Gabriel Gil
        </span>
      </div>
      <div className={`wrap ${s.grid}`}>
        <h1 className={s.title}>
          <span lang="en">Your agency designs it. I build it.</span>
          <span lang="es" className={s.es}>
            Tu agencia lo diseña. Yo lo construyo.
          </span>
        </h1>
        <Pick lineEn={ui.pick.line} lineEs={ui.pick.line2} />
      </div>
      <div className={`wrap ${s.bench}`} aria-hidden="true" inert>
        <Workbench lang="en" linkable={false} />
      </div>
    </main>
  );
}
