"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { aDia, diaSemana, fechaCorta, sumarDias, type Dia } from "@/lib/automatizaciones/fechas";
import { HORARIO, hhmm, LIMITE_GRATIS_SERVICIO, NEGOCIO_CITAS, nuevaConversacion, proyectarMes, responderCita, SERVICIOS, type EstadoCitas } from "@/lib/automatizaciones/citas";
import type { Lang } from "@/lib/content";
import s from "./Demo.module.css";
import c from "./Citas.module.css";

const EJEMPLOS = ["¿Tenéis hueco el jueves para manicura?", "¿Y mañana por la tarde para limpieza facial?", "¿Cuándo tengo la cita?", "Cámbiamela al viernes", "Cancela mi cita"];
const minutosAhora = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

export default function Citas(_props: { lang: Lang }) {
  const [e, setE] = useState<EstadoCitas | null>(null);
  const [texto, setTexto] = useState("");
  const [clientes, setClientes] = useState(120);
  const [porConv, setPorConv] = useState(6);
  const [diaVisto, setDiaVisto] = useState<Dia | null>(null);
  const chat = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = aDia(new Date());
    setE(nuevaConversacion(h));
    setDiaVisto(h);
  }, []);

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

  if (!e || !diaVisto) return <div className={`${s.frame} ${s.pad}`}>Cargando la demo…</div>;

  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(e.hoy, i));
  const delDia = e.agenda.filter((x) => x.dia === diaVisto);
  const franjas = HORARIO[diaSemana(diaVisto)];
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
      <p className={s.notice}>Simulador con una agenda ficticia de «{NEGOCIO_CITAS}». No es WhatsApp ni está conectado a él. No escribas datos reales; nada sale de tu navegador.</p>
      <div className={s.split}>
        <section className={`${s.frame} ${c.wa}`} aria-label="Chat simulado">
          <div className={c.top}>
            <span className={c.avatar} aria-hidden="true">
              EE
            </span>
            <span>
              <b>{NEGOCIO_CITAS}</b>
              <br />
              <span className={c.sub}>cuenta de empresa · asistente automático</span>
            </span>
          </div>
          <div className={`${s.chat} ${c.chat}`} ref={chat} role="log" aria-live="polite" aria-label="Conversación">
            {e.historial.map((m, i) => (
              <div key={i} className={`${s.msg} ${m.de === "cliente" ? c.out : c.in}`}>
                {m.texto}
                {m.de === "negocio" && i === e.historial.length - 1 && m.huecos && (
                  <span className={c.slots}>
                    {m.huecos.map((h) => (
                      <button key={h} type="button" className={c.slot} onClick={() => enviar(`a las ${h}`)}>
                        {h}
                      </button>
                    ))}
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className={s.chips}>
            {EJEMPLOS.map((x) => (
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
              Mensaje
            </label>
            <input id="ct-in" className={s.input} value={texto} onChange={(ev) => setTexto(ev.target.value)} placeholder="Escribe un mensaje" autoComplete="off" maxLength={300} />
            <button type="submit" className={`${s.iconBtn} ${s.send}`} disabled={!texto.trim()}>
              Enviar
            </button>
          </form>
        </section>

        <div className={s.demo}>
          <section className={s.frame} aria-label="Agenda ficticia">
            <div className={s.bar}>
              <b>Agenda</b>
              <span className={s.tag}>{SERVICIOS.map((x) => `${x.nombre} ${x.minutos}′`).join(" · ")}</span>
            </div>
            <div className={c.days} role="group" aria-label="Día de la agenda">
              {dias.map((d) => (
                <button key={d} type="button" aria-pressed={d === diaVisto} className={c.day} onClick={() => setDiaVisto(d)}>
                  {fechaCorta(d)}
                </button>
              ))}
            </div>
            <div className={c.cal} role="img" aria-label={`Citas del ${fechaCorta(diaVisto)}: ${delDia.length ? delDia.map((x) => `${hhmm(x.inicio)} ${x.mia ? "tu cita" : "ocupado"}`).join(", ") : "sin citas"}`}>
              {[9, 11, 13, 15, 17, 19].map((h) => (
                <span key={h}>
                  <span className={c.line} style={{ top: `${pct(h * 60)}%` }} />
                  <span className={c.hour} style={{ top: `${pct(h * 60)}%` }}>
                    {h}:00
                  </span>
                </span>
              ))}
              {franjas.length === 0 && <span className={c.closed}>Cerrado</span>}
              {cerradas.map(([x, y]) => (
                <span key={x} className={c.off} style={{ top: `${pct(x)}%`, height: `${pct(y) - pct(x)}%` }} />
              ))}
              {delDia.map((x) => (
                <span key={x.id} className={`${c.block} ${x.mia ? c.mine : ""}`} style={{ top: `${pct(x.inicio)}%`, height: `${pct(x.inicio + x.minutos) - pct(x.inicio)}%` }}>
                  {hhmm(x.inicio)} {x.mia ? "· tu cita" : "· ocupado"}
                </span>
              ))}
            </div>
          </section>

          <section className={s.frame} aria-label="Contador de coste">
            <div className={s.bar}>
              <b>Mensajes de servicio</b>
              <span className={s.tag}>esta conversación: {e.mensajesServicio}</span>
            </div>
            <div className={`${s.pad} ${s.demo}`}>
              <div className={s.controls}>
                <label className={s.control}>
                  Clientes que escriben al mes
                  <input type="number" min={0} max={2000} value={clientes} onChange={(ev) => setClientes(Number(ev.target.value))} />
                </label>
                <label className={s.control}>
                  Respuestas por conversación
                  <input type="number" min={1} max={30} value={porConv} onChange={(ev) => setPorConv(Number(ev.target.value))} />
                </label>
              </div>
              <div>
                <div className={c.meter} role="meter" aria-valuemin={0} aria-valuemax={LIMITE_GRATIS_SERVICIO} aria-valuenow={Math.min(proy.mensajes, LIMITE_GRATIS_SERVICIO)} aria-label="Mensajes del mes frente al límite gratuito">
                  <span style={{ width: `${proy.porcentaje}%` }} className={proy.dePago ? c.over : undefined} />
                </div>
                <p className={s.small} style={{ marginTop: 8 }}>
                  <b style={{ color: "var(--ink)" }}>{proy.mensajes.toLocaleString("es-ES")}</b> de {LIMITE_GRATIS_SERVICIO.toLocaleString("es-ES")} gratis al mes por número
                  {proy.dePago > 0 ? (
                    <>
                      {" "}
                      · <b style={{ color: "var(--red)" }}>{proy.dePago.toLocaleString("es-ES")} se cobrarían</b> según la tarifa de Meta para España.
                    </>
                  ) : (
                    " · dentro del tramo gratuito."
                  )}
                </p>
              </div>
              <p className={s.small}>
                Desde el 1 de octubre de 2026, Meta cobra los mensajes de servicio (las respuestas dentro de las 24 h después de que escriba el cliente) a partir del mensaje 1.001 de cada mes y número. Los
                recordatorios del día antes son plantillas de utilidad y se cobran aparte. Las tarifas las fija Meta y pueden cambiar:{" "}
                <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing" target="_blank" rel="noopener">
                  consulta las vigentes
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
