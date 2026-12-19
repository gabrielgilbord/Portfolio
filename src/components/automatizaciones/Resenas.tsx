"use client";
import { useEffect, useMemo, useState } from "react";
import { clasificar, planResenas, REGLAS_RESENAS, type Evento, type ReglasResenas } from "@/lib/automatizaciones/resenas";
import { aDia, fechaCorta } from "@/lib/automatizaciones/fechas";
import s from "./Demo.module.css";

const RESPUESTAS = [
  { t: "No responde", v: "" },
  { t: "«¡Todo perfecto, gracias!»", v: "¡Todo perfecto, muchas gracias!" },
  { t: "«Sigue goteando un poco»", v: "Pues sigue goteando un poco por debajo del fregadero" },
  { t: "«Ok»", v: "Ok" },
];

const aLocal = (d: Date) => `${aDia(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const cuando = (d: Date) => `${fechaCorta(aDia(d))}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

const ETIQUETA: Record<Evento["tipo"], [string, string]> = {
  mensaje: ["Al cliente", s.presupuesto],
  recordatorio: ["Recordatorio único", s.semana],
  "aviso-dueno": ["Aviso al dueño", s.urgente],
  gracias: ["Al cliente", s.ok],
  fin: ["Fin", s.gris],
};

export default function Resenas() {
  const [terminado, setTerminado] = useState<string>("");
  const [hecho, setHecho] = useState(false);
  const [cliente, setCliente] = useState("Nayra S.");
  const [trabajo, setTrabajo] = useState("Cambio de grifo de cocina");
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
    return planResenas({ cliente: cliente || "Cliente", trabajo: trabajo || "el trabajo", terminado: t }, reglas, respuesta ? { texto: respuesta, trasHoras } : undefined);
  }, [hecho, terminado, cliente, trabajo, respuesta, trasHoras, reglas]);

  const sentimiento = respuesta ? clasificar(respuesta) : null;

  return (
    <div className={s.demo}>
      <p className={s.notice}>Trabajo y cliente ficticios. No se envía ningún mensaje: solo ves qué saldría y cuándo.</p>
      <div className={s.split}>
        <div className={s.demo}>
          <section className={s.frame} aria-label="Trabajo">
            <div className={s.bar}>
              <b>1 · Trabajo</b>
              <span className={s.tag}>Fontanería Ejemplo</span>
            </div>
            <div className={`${s.pad} ${s.demo}`}>
              <div className={s.controls}>
                <label className={s.control}>
                  Cliente (ficticio)
                  <input value={cliente} maxLength={40} onChange={(e) => setCliente(e.target.value)} />
                </label>
                <label className={s.control}>
                  Trabajo
                  <input value={trabajo} maxLength={60} onChange={(e) => setTrabajo(e.target.value)} />
                </label>
                <label className={s.control}>
                  Terminado
                  <input type="datetime-local" value={terminado} onChange={(e) => setTerminado(e.target.value)} />
                </label>
              </div>
              <button type="button" className={`btn ${hecho ? "" : "solid"} ${s.btnSm}`} onClick={() => setHecho(true)} aria-pressed={hecho}>
                {hecho ? "✓ Terminado" : "Marcar como terminado"}
              </button>
            </div>
          </section>

          <section className={s.frame} aria-label="Respuesta del cliente">
            <div className={s.bar}>
              <b>2 · ¿Qué contesta el cliente?</b>
              {sentimiento && <span className={`${s.badge} ${sentimiento === "negativa" ? s.urgente : sentimiento === "positiva" ? s.ok : s.gris}`}>{sentimiento}</span>}
            </div>
            <div className={`${s.pad} ${s.demo}`}>
              <div className={s.btnRow} role="group" aria-label="Respuestas de ejemplo">
                {RESPUESTAS.map((r) => (
                  <button key={r.t} type="button" className={s.chip} aria-pressed={respuesta === r.v} onClick={() => setRespuesta(r.v)}>
                    {r.t}
                  </button>
                ))}
              </div>
              <div className={s.controls}>
                <label className={s.control} style={{ gridColumn: "1 / -1" }}>
                  O escribe su respuesta
                  <input value={respuesta} maxLength={200} onChange={(e) => setRespuesta(e.target.value)} placeholder="Vacío = no responde" />
                </label>
                <label className={s.control}>
                  Contesta (horas después del mensaje)
                  <input type="number" min={0} max={200} value={trasHoras} onChange={(e) => setTrasHoras(Number(e.target.value))} />
                </label>
                <label className={s.control}>
                  Esperar antes de pedirla (h)
                  <input type="number" min={0} max={72} value={reglas.espera} onChange={(e) => setReglas({ ...reglas, espera: Math.max(0, Number(e.target.value)) })} />
                </label>
                <label className={s.control}>
                  Recordatorio (horas después)
                  <input type="number" min={1} max={240} value={reglas.recordatorio} onChange={(e) => setReglas({ ...reglas, recordatorio: Math.max(1, Number(e.target.value)) })} />
                </label>
              </div>
            </div>
          </section>
        </div>

        <section className={s.frame} aria-label="Qué saldría y cuándo">
          <div className={s.bar}>
            <b>3 · Qué saldría y cuándo</b>
            <span className={s.tag}>de {reglas.franja[0]}:00 a {reglas.franja[1]}:00</span>
          </div>
          <div className={s.pad} aria-live="polite">
            {!hecho ? (
              <p className={s.small}>Marca el trabajo como terminado para ver la secuencia.</p>
            ) : (
              <ol className={s.timeline}>
                <li className={s.done}>
                  <div className={s.when}>{cuando(new Date(terminado))} · trabajo terminado</div>
                </li>
                {eventos.map((ev, i) => (
                  <li key={i} className={ev.tipo === "fin" ? s.stop : ev.tipo === "aviso-dueno" ? s.alert : undefined}>
                    <div className={s.when}>
                      <span>{cuando(ev.cuando)}</span>
                      <span className={`${s.badge} ${ETIQUETA[ev.tipo][1]}`}>{ETIQUETA[ev.tipo][0]}</span>
                    </div>
                    {ev.tipo === "fin" ? <span className={s.small}>{ev.texto}</span> : <div className={`${s.bubble} ${ev.para === "dueno" ? s.toOwner : ""}`}>{ev.texto}</div>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      </div>
      <p className={s.small}>
        Por qué el enlace va siempre en el primer mensaje: las normas de Google no permiten pedir reseñas solo a los clientes contentos. Aquí se le pide a todos, y si alguien se queja se para la insistencia y
        se avisa al dueño para que lo arregle.
      </p>
    </div>
  );
}
