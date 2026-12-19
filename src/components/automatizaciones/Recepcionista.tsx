"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  crearAviso,
  inicio,
  NEGOCIO,
  OFICIO_TXT,
  PRIORIDAD_TXT,
  responder,
  resumenDueno,
  validarDatosAviso,
  type Aviso,
  type Datos,
  type Estado,
  type Prioridad,
} from "@/lib/automatizaciones/recepcionista";
import type { Lang } from "@/lib/content";
import s from "./Demo.module.css";

/** Si se define, la demo usa el endpoint con LLM (ver integrations/). Es una URL pública, no un secreto. */
const ENDPOINT = process.env.NEXT_PUBLIC_RECEPCIONISTA_ENDPOINT ?? "";

type Reconocedor = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function crearReconocedor(): Reconocedor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Reconocedor; webkitSpeechRecognition?: new () => Reconocedor };
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return C ? new C() : null;
}

const EJEMPLOS = [
  "Se me ha reventado una tubería en el baño y sale agua",
  "Hola, soy Luis, llamo desde Arucas, el 699 11 22 33, quería un presupuesto para cambiar el termo",
  "Me salta el diferencial cada vez que enciendo el horno",
  "Me he quedado fuera de casa, la llave está dentro",
];

const CAMPOS: [keyof Datos, string][] = [
  ["problema", "Qué pasa"],
  ["nombre", "Nombre"],
  ["telefono", "Teléfono"],
  ["zona", "Zona"],
  ["prioridad", "Prioridad"],
];

const CLASE: Record<Prioridad, string> = { urgente: s.urgente, "esta-semana": s.semana, presupuesto: s.presupuesto };

export default function Recepcionista(_props: { lang: Lang }) {
  const [estado, setEstado] = useState<Estado>(inicio);
  const [texto, setTexto] = useState("");
  const [escuchando, setEscuchando] = useState(false);
  const [voz, setVoz] = useState(false);
  const [hayDictado, setHayDictado] = useState(false);
  const [pensando, setPensando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [modoIA, setModoIA] = useState(Boolean(ENDPOINT));
  const chat = useRef<HTMLDivElement>(null);
  const rec = useRef<Reconocedor | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => setHayDictado(crearReconocedor() !== null), []);

  useEffect(() => {
    chat.current?.scrollTo({ top: chat.current.scrollHeight });
  }, [estado.historial.length, pensando]);

  const hablar = useCallback(
    (t: string) => {
      if (!voz || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t);
      u.lang = "es-ES";
      u.rate = 1.04;
      window.speechSynthesis.speak(u);
    },
    [voz],
  );

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const turnoIA = async (e: Estado, t: string): Promise<Estado | null> => {
    try {
      const r = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ historial: [...e.historial, { de: "cliente", texto: t }] }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const j = (await r.json()) as { respuesta: string; datos?: Datos; terminado?: boolean };
      const datos = { ...e.datos, ...(j.datos ?? {}) };
      const terminado = Boolean(j.terminado) && validarDatosAviso({ ...datos, oficio: datos.oficio ?? "otro" }).ok;
      return {
        paso: terminado ? "fin" : e.paso,
        datos,
        seguridad: e.seguridad,
        historial: [...e.historial, { de: "cliente", texto: t }, { de: "recepcion", texto: j.respuesta }],
      };
    } catch {
      return null;
    }
  };

  const enviar = async (t: string) => {
    const limpio = t.trim().slice(0, 400);
    if (!limpio || estado.paso === "fin" || pensando) return;
    setTexto("");
    setPensando(true);
    let nuevo: Estado | null = null;
    if (modoIA) {
      nuevo = await turnoIA(estado, limpio);
      if (!nuevo) setModoIA(false); // si falla el endpoint, seguimos con el guion
    } else {
      await new Promise((r) => setTimeout(r, 380));
    }
    nuevo ??= responder(estado, limpio);
    setPensando(false);
    setEstado(nuevo);
    hablar(nuevo.historial.at(-1)?.texto ?? "");
    if (nuevo.paso === "fin") setAviso(crearAviso(nuevo.datos, nuevo.seguridad));
    else requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  };

  const dictar = () => {
    if (escuchando) {
      rec.current?.stop();
      return;
    }
    const r = crearReconocedor();
    if (!r) return;
    rec.current = r;
    r.lang = "es-ES";
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (ev) => {
      const t = ev.results[0]?.[0]?.transcript ?? "";
      if (t) void enviar(t);
    };
    r.onend = () => setEscuchando(false);
    r.onerror = () => setEscuchando(false);
    setVoz(true);
    setEscuchando(true);
    window.speechSynthesis?.cancel();
    r.start();
  };

  const reiniciar = () => {
    rec.current?.stop();
    window.speechSynthesis?.cancel();
    setEstado(inicio());
    setAviso(null);
    setTexto("");
  };

  const fin = estado.paso === "fin";
  const json = aviso ? JSON.stringify(aviso, null, 2) : "";

  return (
    <div className={s.demo}>
      <p className={s.notice}>
        Demo con datos ficticios: no digas ni escribas datos reales. Nada se guarda en ningún servidor. Si usas el micrófono, el reconocimiento de voz lo hace tu navegador
        (en Chrome, por ejemplo, el audio se envía al servicio de Google).
      </p>
      <div className={s.split}>
        <section className={s.frame} aria-label="Llamada simulada">
          <div className={s.bar}>
            <span>
              <b>{NEGOCIO}</b> <span className={s.tag}>· llamada simulada</span>
            </span>
            <span className={s.mode}>{modoIA ? "IA con esquema" : "Guion con reglas"}</span>
          </div>
          <div className={s.chat} ref={chat} role="log" aria-live="polite" aria-label="Conversación">
            {estado.historial.map((m, i) => (
              <div key={i} className={`${s.msg} ${m.de === "cliente" ? s.me : s.them}`}>
                <span className={s.who}>{m.de === "cliente" ? "Tú (cliente)" : "Recepción"}</span>
                {m.texto}
              </div>
            ))}
            {pensando && (
              <div className={`${s.msg} ${s.them}`} aria-label="Escribiendo">
                <span className={s.who}>Recepción</span>…
              </div>
            )}
          </div>
          {estado.historial.length === 1 && (
            <div className={s.chips}>
              {EJEMPLOS.map((e) => (
                <button key={e} type="button" className={s.chip} onClick={() => void enviar(e)}>
                  {e}
                </button>
              ))}
            </div>
          )}
          {fin ? (
            <div className={s.form}>
              <button type="button" className={`${s.iconBtn} ${s.send}`} style={{ flex: 1 }} onClick={reiniciar}>
                Nueva llamada
              </button>
            </div>
          ) : (
            <form
              className={s.form}
              onSubmit={(e) => {
                e.preventDefault();
                void enviar(texto);
              }}
            >
              <label htmlFor="rc-in" className="sr-only">
                Lo que dices a la recepcionista
              </label>
              <input
                id="rc-in"
                ref={input}
                className={s.input}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder={escuchando ? "Te escucho…" : "Escribe como si hablaras…"}
                autoComplete="off"
                maxLength={400}
              />
              {hayDictado && (
                <button type="button" className={s.iconBtn} aria-pressed={escuchando} onClick={dictar} aria-label={escuchando ? "Dejar de escuchar" : "Hablar con el micrófono"}>
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="3" width="6" height="11" rx="3" />
                    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                  </svg>
                </button>
              )}
              <button type="submit" className={`${s.iconBtn} ${s.send}`} disabled={!texto.trim() || pensando}>
                Enviar
              </button>
            </form>
          )}
          <div className={s.pad} style={{ borderTop: "1px solid var(--hair)", paddingBlock: 10 }}>
            <label className={s.check}>
              <input type="checkbox" checked={voz} onChange={(e) => setVoz(e.target.checked)} />
              Leer las respuestas en voz alta
            </label>
          </div>
        </section>

        <div className={s.demo}>
          <section className={s.frame} aria-label="Ficha del aviso">
            <div className={s.bar}>
              <b>Ficha del aviso</b>
              {estado.datos.prioridad ? <span className={`${s.badge} ${CLASE[estado.datos.prioridad]}`}>{PRIORIDAD_TXT[estado.datos.prioridad]}</span> : <span className={s.tag}>{fin ? "" : "rellenándose…"}</span>}
            </div>
            <div className={s.pad}>
              <ul className={s.fields}>
                {CAMPOS.map(([k, l]) => {
                  const v = estado.datos[k];
                  const txt = k === "prioridad" && v ? PRIORIDAD_TXT[v as Prioridad] : v;
                  return (
                    <li key={k}>
                      <span>{l}</span>
                      <b className={txt ? undefined : s.empty}>{txt || "—"}</b>
                    </li>
                  );
                })}
                <li>
                  <span>Oficio</span>
                  <b className={estado.datos.oficio ? undefined : s.empty}>{estado.datos.oficio ? OFICIO_TXT[estado.datos.oficio] : "—"}</b>
                </li>
              </ul>
            </div>
            {aviso && (
              <details className={s.details}>
                <summary>Ver la ficha en JSON</summary>
                <pre className={s.code}>{json}</pre>
              </details>
            )}
          </section>

          <section className={s.phone} aria-label="Lo que le llega al dueño al móvil">
            <div className={s.notifHead}>
              <span>Móvil del dueño</span>
              <span>{aviso ? "ahora" : "esperando aviso"}</span>
            </div>
            <div className={s.notif}>{aviso ? resumenDueno(aviso) : "Cuando la recepcionista cierre la llamada, aquí verás el resumen que te llegaría por WhatsApp o SMS."}</div>
          </section>
        </div>
      </div>
    </div>
  );
}
