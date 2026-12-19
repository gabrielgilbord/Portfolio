import type { Lang, L } from "@/lib/content";
import s from "./Flujo.module.css";

type Paso = { t: L; d: L };

/** Parte un texto en líneas de como mucho `max` caracteres. */
function partir(texto: string, max: number): string[] {
  const out: string[] = [];
  let linea = "";
  for (const w of texto.split(" ")) {
    if ((linea + " " + w).trim().length > max && linea) {
      out.push(linea);
      linea = w;
    } else linea = (linea + " " + w).trim();
  }
  if (linea) out.push(linea);
  return out;
}

const W = 188;
const H = 112;
const GAP = 46;

/** Diagrama del flujo en SVG: horizontal en pantallas anchas y vertical en el móvil. */
export default function Flujo({ pasos, lang, titulo }: { pasos: Paso[]; lang: Lang; titulo: string }) {
  const n = pasos.length;
  const ancho = n * W + (n - 1) * GAP;
  const auto = lang === "es" ? "automático" : "automatic";

  const caja = (p: Paso, i: number, x: number, y: number, w: number) => {
    const lineas = partir(p.d[lang], w > 220 ? 38 : 24);
    return (
      <g key={i} transform={`translate(${x} ${y})`}>
        <rect width={w} height={H} rx={6} className={i === 0 ? s.boxFirst : s.box} />
        <text x={14} y={24} className={s.num}>
          {String(i + 1).padStart(2, "0")}
        </text>
        <text x={14} y={48} className={s.t}>
          {p.t[lang]}
        </text>
        {lineas.slice(0, 3).map((l, k) => (
          <text key={k} x={14} y={70 + k * 17} className={s.d}>
            {l}
          </text>
        ))}
      </g>
    );
  };

  const hAlto = H + 70;
  const vW = 320;
  const vGap = 40;
  const vAlto = n * H + (n - 1) * vGap + 10;

  return (
    <figure className={s.fig}>
      <svg className={s.h} viewBox={`-2 -2 ${ancho + 4} ${hAlto}`} role="img" aria-label={titulo}>
        <title>{titulo}</title>
        <defs>
          <marker id="fl-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" className={s.head} />
          </marker>
        </defs>
        {pasos.map((p, i) => caja(p, i, i * (W + GAP), 0, W))}
        {pasos.slice(1).map((_, i) => {
          const x1 = (i + 1) * W + i * GAP + 4;
          return <line key={i} x1={x1} x2={x1 + GAP - 10} y1={H / 2} y2={H / 2} className={s.arrow} markerEnd="url(#fl-arrow)" />;
        })}
        <g className={s.cota}>
          <line x1={W + GAP} x2={ancho} y1={H + 30} y2={H + 30} />
          <line x1={W + GAP} x2={W + GAP} y1={H + 22} y2={H + 38} />
          <line x1={ancho} x2={ancho} y1={H + 22} y2={H + 38} />
          <text x={(W + GAP + ancho) / 2} y={H + 56} textAnchor="middle">
            {auto}
          </text>
        </g>
      </svg>

      <svg className={s.v} viewBox={`-2 -2 ${vW + 60} ${vAlto}`} role="img" aria-label={titulo}>
        <title>{titulo}</title>
        <defs>
          <marker id="fl-arrow-v" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" className={s.head} />
          </marker>
        </defs>
        {pasos.map((p, i) => caja(p, i, 0, i * (H + vGap), vW))}
        {pasos.slice(1).map((_, i) => {
          const y1 = (i + 1) * H + i * vGap + 4;
          return <line key={i} x1={40} x2={40} y1={y1} y2={y1 + vGap - 10} className={s.arrow} markerEnd="url(#fl-arrow-v)" />;
        })}
        <g className={s.cota}>
          <line x1={vW + 30} x2={vW + 30} y1={H + vGap} y2={vAlto - 10} />
          <line x1={vW + 22} x2={vW + 38} y1={H + vGap} y2={H + vGap} />
          <line x1={vW + 22} x2={vW + 38} y1={vAlto - 10} y2={vAlto - 10} />
          <text x={vW + 50} y={(H + vGap + vAlto) / 2} textAnchor="middle" transform={`rotate(-90 ${vW + 50} ${(H + vGap + vAlto) / 2})`}>
            {auto}
          </text>
        </g>
      </svg>
    </figure>
  );
}
