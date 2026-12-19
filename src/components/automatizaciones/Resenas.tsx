"use client";
import { useEffect, useMemo, useState } from "react";
import { clasificar, planResenas, REGLAS_RESENAS, type Evento, type ReglasResenas } from "@/lib/automatizaciones/resenas";
import { aDia, fechaCortaEn } from "@/lib/automatizaciones/fechas";
import type { Lang } from "@/lib/content";
import s from "./Demo.module.css";

const RESPUESTAS: Record<Lang, { t: string; v: string }[]> = {
  es: [
    { t: "No responde", v: "" },
    { t: "«¡Todo perfecto, gracias!»", v: "¡Todo perfecto, muchas gracias!" },
    { t: "«Sigue goteando un poco»", v: "Pues sigue goteando un poco por debajo del fregadero" },
    { t: "«Ok»", v: "Ok" },
  ],
  en: [
    { t: "No reply", v: "" },
    { t: "“All perfect, thanks!”", v: "All perfect, thank you so much!" },
    { t: "“It's still leaking a bit”", v: "It's still leaking a bit under the sink" },
    { t: "“Ok”", v: "Ok" },
  ],
};

const TX = {
  aviso: { es: "Trabajo y cliente ficticios. No se envía ningún mensaje: solo ves qué saldría y cuándo.", en: "Fictional job and customer. No message is sent: you just see what would go out and when." },
  p1: { es: "1 · Trabajo", en: "1 · Job" },
  negocio: { es: "Fontanería Ejemplo", en: "Example Plumbing" },
  cliente: { es: "Cliente (ficticio)", en: "Customer (fictional)" },
  trabajo: { es: "Trabajo", en: "Job" },
  terminado: { es: "Terminado", en: "Finished" },
  marcar: { es: "Marcar como terminado", en: "Mark as finished" },
  hecho: { es: "✓ Terminado", en: "✓ Finished" },
  p2: { es: "2 · ¿Qué contesta el cliente?", en: "2 · What does the customer reply?" },
  ejemplos: { es: "Respuestas de ejemplo", en: "Example replies" },
  escribe: { es: "O escribe su respuesta", en: "Or type their reply" },
  vacio: { es: "Vacío = no responde", en: "Empty = no reply" },
  contesta: { es: "Contesta (horas después del mensaje)", en: "Replies (hours after the message)" },
  espera: { es: "Esperar antes de pedirla (h)", en: "Wait before asking (h)" },
  recordatorio: { es: "Recordatorio (horas después)", en: "Reminder (hours later)" },
  p3: { es: "3 · Qué saldría y cuándo", en: "3 · What goes out and when" },
  de: { es: "de", en: "from" },
  a: { es: "a", en: "to" },
  marcaPrimero: { es: "Marca el trabajo como terminado para ver la secuencia.", en: "Mark the job as finished to see the sequence." },
  trabajoTerminado: { es: "trabajo terminado", en: "job finished" },
  porque: {
    es: "Por qué el enlace va siempre en el primer mensaje: las normas de Google no permiten pedir reseñas solo a los clientes contentos. Aquí se le pide a todos, y si alguien se queja se para la insistencia y se avisa al dueño para que lo arregle.",
    en: "Why the link is always in the first message: Google's rules don't allow asking only happy customers for reviews. Here everyone is asked, and if someone complains the follow-up stops and the owner is alerted to fix it.",
  },
} as const;

const SENT: Record<string, Record<Lang, string>> = { positiva: { es: "positiva", en: "positive" }, negativa: { es: "negativa", en: "negative" }, neutra: { es: "neutra", en: "neutral" } };

const aLocal = (d: Date) => `${aDia(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const cuando = (d: Date, lang: Lang) => `${fechaCortaEn(aDia(d), lang)}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

const ETIQUETA: Record<Evento["tipo"], [Record<Lang, string>, string]> = {
  mensaje: [{ es: "Al cliente", en: "To customer" }, s.presupuesto],
  recordatorio: [{ es: "Recordatorio único", en: "Single reminder" }, s.semana],
  "aviso-dueno": [{ es: "Aviso al dueño", en: "Owner alert" }, s.urgente],
  gracias: [{ es: "Al cliente", en: "To customer" }, s.ok],
  fin: [{ es: "Fin", en: "End" }, s.gris],
};

export default function Resenas({ lang }: { lang: Lang }) {
  const t = (k: keyof typeof TX) => TX[k][lang];
  const [terminado, setTerminado] = useState<string>("");
  const [hecho, setHecho] = useState(false);
  const [cliente, setCliente] = useState(lang === "es" ? "Nayra S." : "Nadia S.");
  const [trabajo, setTrabajo] = useState(lang === "es" ? "Cambio de grifo de cocina" : "Kitchen tap replacement");
  const [respuesta, setRespuesta] = useState("");
  const [trasHoras, setTrasHoras] = useState(3);
  const [reglas, setReglas] = useState<ReglasResenas>(REGLAS_RESENAS);

  useEffect(() => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    setTerminado(aLocal(d));
  }, []);

  const eventos = useMemo(() => {
    if (!hecho || !terminado) return [];
    const t = new Date(terminado);
    if (Number.isNaN(t.getTime())) return [];
    return planResenas({ cliente: cliente || "—", trabajo: trabajo || "—", terminado: t }, reglas, respuesta ? { texto: respuesta, trasHoras } : undefined, TX.negocio[lang], lang);
  }, [hecho, terminado, cliente, trabajo, respuesta, trasHoras, reglas, lang]);

  const sentimiento = respuesta ? clasificar(respuesta) : null;

  return (
    <div className={s.demo}>
      <p className={s.notice}>{t("aviso")}</p>
      <div className={s.split}>
        <div className={s.demo}>
          <section className={s.frame} aria-label={t("p1")}>
            <div className={s.bar}>
              <b>{t("p1")}</b>
              <span className={s.tag}>{t("negocio")}</span>
            </div>
            <div className={`${s.pad} ${s.demo}`}>
              <div className={s.controls}>
                <label className={s.control}>
                  {t("cliente")}
                  <input value={cliente} maxLength={40} onChange={(e) => setCliente(e.target.value)} />
                </label>
                <label className={s.control}>
                  {t("trabajo")}
                  <input value={trabajo} maxLength={60} onChange={(e) => setTrabajo(e.target.value)} />
                </label>
                <label className={s.control}>
                  {t("terminado")}
                  <input type="datetime-local" value={terminado} onChange={(e) => setTerminado(e.target.value)} />
                </label>
              </div>
              <button type="button" className={`btn ${hecho ? "" : "solid"} ${s.btnSm}`} onClick={() => setHecho(true)} aria-pressed={hecho}>
                {hecho ? t("hecho") : t("marcar")}
              </button>
            </div>
          </section>

          <section className={s.frame} aria-label={t("p2")}>
            <div className={s.bar}>
              <b>{t("p2")}</b>
              {sentimiento && <span className={`${s.badge} ${sentimiento === "negativa" ? s.urgente : sentimiento === "positiva" ? s.ok : s.gris}`}>{SENT[sentimiento][lang]}</span>}
            </div>
            <div className={`${s.pad} ${s.demo}`}>
              <div className={s.btnRow} role="group" aria-label={t("ejemplos")}>
                {RESPUESTAS[lang].map((r) => (
                  <button key={r.t} type="button" className={s.chip} aria-pressed={respuesta === r.v} onClick={() => setRespuesta(r.v)}>
                    {r.t}
                  </button>
                ))}
              </div>
              <div className={s.controls}>
                <label className={s.control} style={{ gridColumn: "1 / -1" }}>
                  {t("escribe")}
                  <input value={respuesta} maxLength={200} onChange={(e) => setRespuesta(e.target.value)} placeholder={t("vacio")} />
                </label>
                <label className={s.control}>
                  {t("contesta")}
                  <input type="number" min={0} max={200} value={trasHoras} onChange={(e) => setTrasHoras(Number(e.target.value))} />
                </label>
                <label className={s.control}>
                  {t("espera")}
                  <input type="number" min={0} max={72} value={reglas.espera} onChange={(e) => setReglas({ ...reglas, espera: Math.max(0, Number(e.target.value)) })} />
                </label>
                <label className={s.control}>
                  {t("recordatorio")}
                  <input type="number" min={1} max={240} value={reglas.recordatorio} onChange={(e) => setReglas({ ...reglas, recordatorio: Math.max(1, Number(e.target.value)) })} />
                </label>
              </div>
            </div>
          </section>
        </div>

        <section className={s.frame} aria-label={t("p3")}>
          <div className={s.bar}>
            <b>{t("p3")}</b>
            <span className={s.tag}>{t("de")} {reglas.franja[0]}:00 {t("a")} {reglas.franja[1]}:00</span>
          </div>
          <div className={s.pad} aria-live="polite">
            {!hecho ? (
              <p className={s.small}>{t("marcaPrimero")}</p>
            ) : (
              <ol className={s.timeline}>
                <li className={s.done}>
                  <div className={s.when}>{cuando(new Date(terminado), lang)} · {t("trabajoTerminado")}</div>
                </li>
                {eventos.map((ev, i) => (
                  <li key={i} className={ev.tipo === "fin" ? s.stop : ev.tipo === "aviso-dueno" ? s.alert : undefined}>
                    <div className={s.when}>
                      <span>{cuando(ev.cuando, lang)}</span>
                      <span className={`${s.badge} ${ETIQUETA[ev.tipo][1]}`}>{ETIQUETA[ev.tipo][0][lang]}</span>
                    </div>
                    {ev.tipo === "fin" ? <span className={s.small}>{ev.texto}</span> : <div className={`${s.bubble} ${ev.para === "dueno" ? s.toOwner : ""}`}>{ev.texto}</div>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      </div>
      <p className={s.small}>{t("porque")}</p>
    </div>
  );
}
