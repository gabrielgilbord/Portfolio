"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { aDia, diaSemana, esFestivo, fechaCortaEn, sumarDias, type Dia } from "@/lib/automatizaciones/fechas";
import { HORARIO, hhmm, LIMITE_GRATIS_SERVICIO, NEGOCIO_CITAS, NEGOCIO_CITAS_EN, nuevaConversacion, proyectarMes, responderCita, SERVICIOS, type EstadoCitas } from "@/lib/automatizaciones/citas";
import type { Lang } from "@/lib/content";
import s from "./Demo.module.css";
import c from "./Citas.module.css";

const EJEMPLOS = {
  es: ["¿Tenéis hueco el jueves para manicura?", "¿Y mañana por la tarde para limpieza facial?", "¿Cuándo tengo la cita?", "Cámbiamela al viernes", "Cancela mi cita"],
  en: ["Any slots on Thursday for a manicure?", "What about tomorrow afternoon for a facial?", "When is my appointment?", "Can you move it to Friday?", "Cancel my appointment"],
};

const T = {
  es: {
    cargando: "Cargando la demo…",
    aviso: (n: string) => `Simulador con una agenda ficticia de «${n}». No es WhatsApp ni está conectado a él. No escribas datos reales; nada sale de tu navegador.`,
    chat: "Chat simulado", conv: "Conversación", sub: "cuenta de empresa · asistente automático",
    a: (h: string) => `a las ${h}`, msg: "Mensaje", ph: "Escribe un mensaje", enviar: "Enviar",
    agendaAria: "Agenda ficticia", agenda: "Agenda", diaAria: "Día de la agenda",
    citasDel: (d: string, l: string) => `Citas del ${d}: ${l}`, tuCita: "tu cita", ocupado: "ocupado", sinCitas: "sin citas",
    cerrado: "Cerrado", festivo: "Cerrado · festivo",
    coste: "Contador de coste", servicio: "Mensajes de servicio", estaConv: "esta conversación:",
    clientes: "Clientes que escriben al mes", porConv: "Respuestas por conversación", meter: "Mensajes del mes frente al límite gratuito",
    de: "de", gratis: "gratis al mes por número", cobrarian: "se cobrarían", tarifa: "según la tarifa de Meta para España.", dentro: " · dentro del tramo gratuito.",
    nota: "Desde el 1 de octubre de 2026, Meta cobra los mensajes de servicio (las respuestas dentro de las 24 h después de que escriba el cliente) a partir del mensaje 1.001 de cada mes y número. Los recordatorios del día antes son plantillas de utilidad y se cobran aparte. Las tarifas las fija Meta y pueden cambiar:",
    consulta: "consulta las vigentes", locale: "es-ES",
  },
  en: {
    cargando: "Loading the demo…",
    aviso: (n: string) => `Simulator with a made-up diary for “${n}”. It isn't WhatsApp and isn't connected to it. Don't type real data; nothing leaves your browser.`,
    chat: "Simulated chat", conv: "Conversation", sub: "business account · automated assistant",
    a: (h: string) => `at ${h}`, msg: "Message", ph: "Type a message", enviar: "Send",
    agendaAria: "Made-up diary", agenda: "Diary", diaAria: "Diary day",
    citasDel: (d: string, l: string) => `Appointments on ${d}: ${l}`, tuCita: "your appointment", ocupado: "booked", sinCitas: "none",
    cerrado: "Closed", festivo: "Closed · public holiday",
    coste: "Cost counter", servicio: "Service messages", estaConv: "this conversation:",
    clientes: "Customers messaging per month", porConv: "Replies per conversation", meter: "Messages this month against the free allowance",
    de: "of", gratis: "free per month per number", cobrarian: "would be charged", tarifa: "at Meta's rate for Spain.", dentro: " · within the free allowance.",
    nota: "Since 1 October 2026, Meta charges for service messages (replies within 24 h of the customer writing) from message 1,001 of each month and number. Day-before reminders are utility templates and are charged separately. Meta sets the rates and they may change:",
    consulta: "see the current ones", locale: "en-GB",
  },
};
const minutosAhora = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

export default function Citas({ lang }: { lang: Lang }) {
  const t = T[lang];
  const negocio = lang === "en" ? NEGOCIO_CITAS_EN : NEGOCIO_CITAS;
  const fechaCorta = (d: Dia) => fechaCortaEn(d, lang);
  const [e, setE] = useState<EstadoCitas | null>(null);
  const [texto, setTexto] = useState("");
  const [clientes, setClientes] = useState(120);
  const [porConv, setPorConv] = useState(6);
  const [diaVisto, setDiaVisto] = useState<Dia | null>(null);
  const chat = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = aDia(new Date());
    setE(nuevaConversacion(h, lang));
    setDiaVisto(h);
  }, [lang]);

  useEffect(() => {
    chat.current?.scrollTo({ top: chat.current.scrollHeight });
  }, [e?.historial.length]);

  const enviar = (t: string) => {
    if (!e || !t.trim()) return;
    const n = responderCita(e, t, minutosAhora());
    setE(n);
    setTexto("");
    const mia = n.agenda.find((x) => x.id === n.miCita);
    setDiaVisto(n.pendiente?.dia ?? mia?.dia ?? diaVisto);
  };

  const proy = useMemo(() => proyectarMes(clientes, porConv), [clientes, porConv]);

  if (!e || !diaVisto) return <div className={`${s.frame} ${s.pad}`}>{t.cargando}</div>;

  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(e.hoy, i));
  const delDia = e.agenda.filter((x) => x.dia === diaVisto);
  const festivo = esFestivo(diaVisto);
  const franjas = festivo ? [] : HORARIO[diaSemana(diaVisto)];
  const ini = 540;
  const fin = 1200;
  const pct = (m: number) => ((m - ini) / (fin - ini)) * 100;
  // Tramos cerrados dentro del día (p. ej. el mediodía)
  const cerradas: [number, number][] = [];
  let cur = ini;
  for (const [a, b] of franjas) {
    if (a > cur) cerradas.push([cur, a]);
    cur = b;
  }
  if (franjas.length && cur < fin) cerradas.push([cur, fin]);

  return (
    <div className={s.demo}>
      <p className={s.notice}>{t.aviso(negocio)}</p>
      <div className={s.split}>
        <section className={`${s.frame} ${c.wa}`} aria-label={t.chat}>
          <div className={c.top}>
            <span className={c.avatar} aria-hidden="true">
              {lang === "en" ? "EB" : "EE"}
            </span>
            <span>
              <b>{negocio}</b>
              <br />
              <span className={c.sub}>{t.sub}</span>
            </span>
          </div>
          <div className={`${s.chat} ${c.chat}`} ref={chat} role="log" aria-live="polite" aria-label={t.conv}>
            {e.historial.map((m, i) => (
              <div key={i} className={`${s.msg} ${m.de === "cliente" ? c.out : c.in}`}>
                {m.texto}
                {m.de === "negocio" && i === e.historial.length - 1 && m.huecos && (
                  <span className={c.slots}>
                    {m.huecos.map((h) => (
                      <button key={h} type="button" className={c.slot} onClick={() => enviar(t.a(h))}>
                        {h}
                      </button>
                    ))}
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className={s.chips}>
            {EJEMPLOS[lang].map((x) => (
              <button key={x} type="button" className={s.chip} onClick={() => enviar(x)}>
                {x}
              </button>
            ))}
          </div>
          <form
            className={s.form}
            onSubmit={(ev) => {
              ev.preventDefault();
              enviar(texto);
            }}
          >
            <label htmlFor="ct-in" className="sr-only">
              {t.msg}
            </label>
            <input id="ct-in" className={s.input} value={texto} onChange={(ev) => setTexto(ev.target.value)} placeholder={t.ph} autoComplete="off" maxLength={300} />
            <button type="submit" className={`${s.iconBtn} ${s.send}`} disabled={!texto.trim()}>
              {t.enviar}
            </button>
          </form>
        </section>

        <div className={s.demo}>
          <section className={s.frame} aria-label={t.agendaAria}>
            <div className={s.bar}>
              <b>{t.agenda}</b>
              <span className={s.tag}>{SERVICIOS.map((x) => `${lang === "en" ? x.nombreEn : x.nombre} ${x.minutos}′`).join(" · ")}</span>
            </div>
            <div className={c.days} role="group" aria-label={t.diaAria}>
              {dias.map((d) => (
                <button key={d} type="button" aria-pressed={d === diaVisto} className={c.day} onClick={() => setDiaVisto(d)}>
                  {fechaCorta(d)}
                </button>
              ))}
            </div>
            <div className={c.cal} role="img" aria-label={t.citasDel(fechaCorta(diaVisto), delDia.length ? delDia.map((x) => `${hhmm(x.inicio)} ${x.mia ? t.tuCita : t.ocupado}`).join(", ") : t.sinCitas)}>
              {[9, 11, 13, 15, 17, 19].map((h) => (
                <span key={h}>
                  <span className={c.line} style={{ top: `${pct(h * 60)}%` }} />
                  <span className={c.hour} style={{ top: `${pct(h * 60)}%` }}>
                    {h}:00
                  </span>
                </span>
              ))}
              {franjas.length === 0 && <span className={c.closed}>{festivo ? t.festivo : t.cerrado}</span>}
              {cerradas.map(([x, y]) => (
                <span key={x} className={c.off} style={{ top: `${pct(x)}%`, height: `${pct(y) - pct(x)}%` }} />
              ))}
              {delDia.map((x) => (
                <span key={x.id} className={`${c.block} ${x.mia ? c.mine : ""}`} style={{ top: `${pct(x.inicio)}%`, height: `${pct(x.inicio + x.minutos) - pct(x.inicio)}%` }}>
                  {hhmm(x.inicio)} · {x.mia ? t.tuCita : t.ocupado}
                </span>
              ))}
            </div>
          </section>

          <section className={s.frame} aria-label={t.coste}>
            <div className={s.bar}>
              <b>{t.servicio}</b>
              <span className={s.tag}>{t.estaConv} {e.mensajesServicio}</span>
            </div>
            <div className={`${s.pad} ${s.demo}`}>
              <div className={s.controls}>
                <label className={s.control}>
                  {t.clientes}
                  <input type="number" min={0} max={2000} value={clientes} onChange={(ev) => setClientes(Number(ev.target.value))} />
                </label>
                <label className={s.control}>
                  {t.porConv}
                  <input type="number" min={1} max={30} value={porConv} onChange={(ev) => setPorConv(Number(ev.target.value))} />
                </label>
              </div>
              <div>
                <div className={c.meter} role="meter" aria-valuemin={0} aria-valuemax={LIMITE_GRATIS_SERVICIO} aria-valuenow={Math.min(proy.mensajes, LIMITE_GRATIS_SERVICIO)} aria-label={t.meter}>
                  <span style={{ width: `${proy.porcentaje}%` }} className={proy.dePago ? c.over : undefined} />
                </div>
                <p className={s.small} style={{ marginTop: 8 }}>
                  <b style={{ color: "var(--ink)" }}>{proy.mensajes.toLocaleString(t.locale)}</b> {t.de} {LIMITE_GRATIS_SERVICIO.toLocaleString(t.locale)} {t.gratis}
                  {proy.dePago > 0 ? (
                    <>
                      {" "}
                      · <b style={{ color: "var(--red)" }}>{proy.dePago.toLocaleString(t.locale)} {t.cobrarian}</b> {t.tarifa}
                    </>
                  ) : (
                    t.dentro
                  )}
                </p>
              </div>
              <p className={s.small}>
                {t.nota}{" "}
                <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" target="_blank" rel="noopener">
                  {t.consulta}
                </a>
                .
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
