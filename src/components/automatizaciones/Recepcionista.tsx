"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  crearAviso,
  inicio,
  negocio,
  oficioTxt,
  prioridadTxt,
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

const EJEMPLOS: Record<Lang, string[]> = {
  es: [
    "Se me ha reventado una tubería en el baño y sale agua",
    "Hola, soy Luis, llamo desde Arucas, el 699 11 22 33, quería un presupuesto para cambiar el termo",
    "Me salta el diferencial cada vez que enciendo el horno",
    "Me he quedado fuera de casa, la llave está dentro",
  ],
  en: [
    "A pipe has burst in the bathroom and water is pouring out",
    "Hi, my name is Luke, I'm in Arucas, my number is +44 7700 900123, I'd like a quote to replace the water heater",
    "The breaker trips every time I switch on the oven",
    "I'm locked out of my flat and the keys are inside",
  ],
};

const CAMPOS: [keyof Datos, Record<Lang, string>][] = [
  ["problema", { es: "Qué pasa", en: "Problem" }],
  ["nombre", { es: "Nombre", en: "Name" }],
  ["telefono", { es: "Teléfono", en: "Phone" }],
  ["zona", { es: "Zona", en: "Area" }],
  ["prioridad", { es: "Prioridad", en: "Priority" }],
];

const TX = {
  aviso: {
    es: "Demo con datos ficticios: no digas ni escribas datos reales. Nada se guarda en ningún servidor. Si usas el micrófono, el reconocimiento de voz lo hace tu navegador (en Chrome, por ejemplo, el audio se envía al servicio de Google).",
    en: "Demo with fictional data: don't say or type real details. Nothing is stored on any server. If you use the microphone, speech recognition is done by your browser (in Chrome, for example, the audio is sent to Google's service).",
  },
  llamada: { es: "Llamada simulada", en: "Simulated call" },
  llamadaTag: { es: "· llamada simulada", en: "· simulated call" },
  ia: { es: "IA con esquema", en: "AI with schema" },
  guion: { es: "Guion con reglas", en: "Rule-based script" },
  conversacion: { es: "Conversación", en: "Conversation" },
  tu: { es: "Tú (cliente)", en: "You (customer)" },
  recepcion: { es: "Recepción", en: "Reception" },
  escribiendo: { es: "Escribiendo", en: "Typing" },
  nueva: { es: "Nueva llamada", en: "New call" },
  dices: { es: "Lo que dices a la recepcionista", en: "What you say to the receptionist" },
  escucho: { es: "Te escucho…", en: "Listening…" },
  escribe: { es: "Escribe como si hablaras…", en: "Type as if you were talking…" },
  dejar: { es: "Dejar de escuchar", en: "Stop listening" },
  hablar: { es: "Hablar con el micrófono", en: "Speak into the microphone" },
  enviar: { es: "Enviar", en: "Send" },
  leer: { es: "Leer las respuestas en voz alta", en: "Read replies aloud" },
  ficha: { es: "Ficha del aviso", en: "Job ticket" },
  rellenando: { es: "rellenándose…", en: "filling in…" },
  oficio: { es: "Oficio", en: "Trade" },
  json: { es: "Ver la ficha en JSON", en: "See the ticket as JSON" },
  movil: { es: "Lo que le llega al dueño al móvil", en: "What the owner gets on their phone" },
  movilDueno: { es: "Móvil del dueño", en: "Owner's phone" },
  ahora: { es: "ahora", en: "now" },
  esperando: { es: "esperando aviso", en: "waiting for a job" },
  vacio: {
    es: "Cuando la recepcionista cierre la llamada, aquí verás el resumen que te llegaría por WhatsApp o SMS.",
    en: "When the receptionist wraps up the call, you'll see the summary you'd get by WhatsApp or SMS here.",
  },
} as const;

const CLASE: Record<Prioridad, string> = { urgente: s.urgente, "esta-semana": s.semana, presupuesto: s.presupuesto };

export default function Recepcionista({ lang }: { lang: Lang }) {
  const t = (k: keyof typeof TX) => TX[k][lang];
  const vozIdioma = lang === "es" ? "es-ES" : typeof navigator !== "undefined" && navigator.language?.startsWith("en") ? navigator.language : "en-US";
  const [estado, setEstado] = useState<Estado>(() => inicio(lang));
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
      u.lang = vozIdioma;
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
        body: JSON.stringify({ lang, historial: [...e.historial, { de: "cliente", texto: t }] }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const j = (await r.json()) as { respuesta: string; datos?: Datos; terminado?: boolean };
      const datos = { ...e.datos, ...(j.datos ?? {}) };
      const terminado = Boolean(j.terminado) && validarDatosAviso({ ...datos, oficio: datos.oficio ?? "otro" }).ok;
      return {
        paso: terminado ? "fin" : e.paso,
        datos,
        seguridad: e.seguridad,
        ...(e.lang ? { lang: e.lang } : {}),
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
    r.lang = vozIdioma;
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
    setEstado(inicio(lang));
    setAviso(null);
    setTexto("");
  };

  const fin = estado.paso === "fin";
  const json = aviso ? JSON.stringify(aviso, null, 2) : "";

  return (
    <div className={s.demo}>
      <p className={s.notice}>{t("aviso")}</p>
      <div className={s.split}>
        <section className={s.frame} aria-label={t("llamada")}>
          <div className={s.bar}>
            <span>
              <b>{negocio(lang)}</b> <span className={s.tag}>{t("llamadaTag")}</span>
            </span>
            <span className={s.mode}>{modoIA ? t("ia") : t("guion")}</span>
          </div>
          <div className={s.chat} ref={chat} role="log" aria-live="polite" aria-label={t("conversacion")}>
            {estado.historial.map((m, i) => (
              <div key={i} className={`${s.msg} ${m.de === "cliente" ? s.me : s.them}`}>
                <span className={s.who}>{m.de === "cliente" ? t("tu") : t("recepcion")}</span>
                {m.texto}
              </div>
            ))}
            {pensando && (
              <div className={`${s.msg} ${s.them}`} aria-label={t("escribiendo")}>
                <span className={s.who}>{t("recepcion")}</span>…
              </div>
            )}
          </div>
          {estado.historial.length === 1 && (
            <div className={s.chips}>
              {EJEMPLOS[lang].map((e) => (
                <button key={e} type="button" className={s.chip} onClick={() => void enviar(e)}>
                  {e}
                </button>
              ))}
            </div>
          )}
          {fin ? (
            <div className={s.form}>
              <button type="button" className={`${s.iconBtn} ${s.send}`} style={{ flex: 1 }} onClick={reiniciar}>
                {t("nueva")}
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
                {t("dices")}
              </label>
              <input
                id="rc-in"
                ref={input}
                className={s.input}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder={escuchando ? t("escucho") : t("escribe")}
                autoComplete="off"
                maxLength={400}
              />
              {hayDictado && (
                <button type="button" className={s.iconBtn} aria-pressed={escuchando} onClick={dictar} aria-label={escuchando ? t("dejar") : t("hablar")}>
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="3" width="6" height="11" rx="3" />
                    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                  </svg>
                </button>
              )}
              <button type="submit" className={`${s.iconBtn} ${s.send}`} disabled={!texto.trim() || pensando}>
                {t("enviar")}
              </button>
            </form>
          )}
          <div className={s.pad} style={{ borderTop: "1px solid var(--hair)", paddingBlock: 10 }}>
            <label className={s.check}>
              <input type="checkbox" checked={voz} onChange={(e) => setVoz(e.target.checked)} />
              {t("leer")}
            </label>
          </div>
        </section>

        <div className={s.demo}>
          <section className={s.frame} aria-label={t("ficha")}>
            <div className={s.bar}>
              <b>{t("ficha")}</b>
              {estado.datos.prioridad ? <span className={`${s.badge} ${CLASE[estado.datos.prioridad]}`}>{prioridadTxt(estado.datos.prioridad, lang)}</span> : <span className={s.tag}>{fin ? "" : t("rellenando")}</span>}
            </div>
            <div className={s.pad}>
              <ul className={s.fields}>
                {CAMPOS.map(([k, l]) => {
                  const v = estado.datos[k];
                  const txt = k === "prioridad" && v ? prioridadTxt(v as Prioridad, lang) : v;
                  return (
                    <li key={k}>
                      <span>{l[lang]}</span>
                      <b className={txt ? undefined : s.empty}>{txt || "—"}</b>
                    </li>
                  );
                })}
                <li>
                  <span>{t("oficio")}</span>
                  <b className={estado.datos.oficio ? undefined : s.empty}>{estado.datos.oficio ? oficioTxt(estado.datos.oficio, lang) : "—"}</b>
                </li>
              </ul>
            </div>
            {aviso && (
              <details className={s.details}>
                <summary>{t("json")}</summary>
                <pre className={s.code}>{json}</pre>
              </details>
            )}
          </section>

          <section className={s.phone} aria-label={t("movil")}>
            <div className={s.notifHead}>
              <span>{t("movilDueno")}</span>
              <span>{aviso ? t("ahora") : t("esperando")}</span>
            </div>
            <div className={s.notif}>{aviso ? resumenDueno(aviso, lang) : t("vacio")}</div>
          </section>
        </div>
      </div>
    </div>
  );
}
