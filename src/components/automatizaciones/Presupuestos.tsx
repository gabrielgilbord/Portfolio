"use client";
import { useEffect, useMemo, useState } from "react";
import { aDia, fechaCorta, fechaLarga, sumarDias, type Dia } from "@/lib/automatizaciones/fechas";
import { planRecordatorios, proximo, REGLAS_POR_DEFECTO, type Canal, type EstadoPresupuesto, type Presupuesto, type Reglas } from "@/lib/automatizaciones/presupuestos";
import s from "./Demo.module.css";

function ejemplo(hoy: Dia): Presupuesto[] {
  return [
    { id: "P-101", cliente: "Rosa M.", concepto: "Cambio de termo eléctrico", importe: 420, enviado: sumarDias(hoy, -2), estado: "enviado", canal: "whatsapp" },
    { id: "P-102", cliente: "Antonio G.", concepto: "Reforma del baño", importe: 3900, enviado: sumarDias(hoy, -9), estado: "enviado", canal: "correo" },
    { id: "P-103", cliente: "Comunidad Ejemplo", concepto: "Revisión de bajantes", importe: 680, enviado: sumarDias(hoy, -20), estado: "enviado", canal: "correo" },
    { id: "P-104", cliente: "Yeray S.", concepto: "Instalación de aire acondicionado", importe: 1450, enviado: sumarDias(hoy, -5), estado: "aceptado", canal: "whatsapp" },
  ];
}

const ESTADOS: [EstadoPresupuesto, string][] = [
  ["enviado", "Enviado, sin respuesta"],
  ["aceptado", "Aceptado"],
  ["rechazado", "Rechazado"],
];
const euros = (n: number) => n.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export default function Presupuestos() {
  const [hoy, setHoy] = useState<Dia | null>(null);
  const [lista, setLista] = useState<Presupuesto[]>([]);
  const [sel, setSel] = useState("P-101");
  const [reglas, setReglas] = useState<Reglas>(REGLAS_POR_DEFECTO);

  useEffect(() => {
    const h = aDia(new Date());
    setHoy(h);
    setLista(ejemplo(h));
  }, []);

  const planes = useMemo(() => (hoy ? Object.fromEntries(lista.map((p) => [p.id, planRecordatorios(p, reglas, hoy)])) : {}), [lista, reglas, hoy]);
  const actual = lista.find((p) => p.id === sel);
  const plan = actual ? planes[actual.id] : undefined;

  const cambiar = (id: string, campo: Partial<Presupuesto>) => setLista((l) => l.map((p) => (p.id === id ? { ...p, ...campo } : p)));
  const regla = (k: keyof Reglas, v: number | boolean) => setReglas((r) => ({ ...r, [k]: v }));

  if (!hoy) return <div className={`${s.frame} ${s.pad}`}>Cargando la demo…</div>;

  return (
    <div className={s.demo}>
      <p className={s.notice}>Presupuestos y clientes ficticios. Cambia fechas, estados o reglas y mira qué recordatorios saldrían. No se envía nada.</p>

      <section className={s.frame} aria-label="Presupuestos">
        <div className={s.bar}>
          <b>Presupuestos · Fontanería Ejemplo</b>
          <span className={s.tag}>hoy: {fechaCorta(hoy)}</span>
        </div>
        <div className={s.tableWrap}>
          <table className={`${s.table} ${s.cards}`}>
            <thead>
              <tr>
                <th scope="col">Cliente</th>
                <th scope="col">Enviado el</th>
                <th scope="col">Estado</th>
                <th scope="col">Canal</th>
                <th scope="col">Próximo envío</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((p) => {
                const pr = planes[p.id] ? proximo(planes[p.id]) : undefined;
                return (
                  <tr key={p.id} className={p.id === sel ? s.rowSel : undefined}>
                    <td data-label="Cliente">
                      <button type="button" className={s.chip} onClick={() => setSel(p.id)} aria-pressed={p.id === sel} style={{ borderRadius: 6 }}>
                        <b>{p.cliente}</b>
                        <br />
                        <span className={s.small}>
                          {p.concepto} · {euros(p.importe)}
                        </span>
                      </button>
                    </td>
                    <td data-label="Enviado el">
                      <input type="date" aria-label={`Fecha de envío de ${p.cliente}`} value={p.enviado} max={hoy} onChange={(e) => e.target.value && cambiar(p.id, { enviado: e.target.value })} />
                    </td>
                    <td data-label="Estado">
                      <select aria-label={`Estado de ${p.cliente}`} value={p.estado} onChange={(e) => cambiar(p.id, { estado: e.target.value as EstadoPresupuesto })}>
                        {ESTADOS.map(([v, t]) => (
                          <option key={v} value={v}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td data-label="Canal">
                      <select aria-label={`Canal de ${p.cliente}`} value={p.canal} onChange={(e) => cambiar(p.id, { canal: e.target.value as Canal })}>
                        <option value="whatsapp">WhatsApp</option>
                        <option value="correo">Correo</option>
                      </select>
                    </td>
                    <td data-label="Próximo envío" style={{ whiteSpace: "nowrap" }}>
                      {pr ? (
                        <span className={`${s.badge} ${pr.situacion === "hoy" ? s.urgente : s.presupuesto}`}>{pr.situacion === "hoy" ? "Hoy" : fechaCorta(pr.dia)}</span>
                      ) : (
                        <span className={`${s.badge} ${s.gris}`}>Nada</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className={s.split}>
        <section className={s.frame} aria-label="Reglas">
          <div className={s.bar}>
            <b>Reglas</b>
            <button type="button" className={s.chip} onClick={() => setReglas(REGLAS_POR_DEFECTO)}>
              Restablecer
            </button>
          </div>
          <div className={`${s.pad} ${s.controls}`}>
            <label className={s.control}>
              Primer recordatorio (días tras enviar)
              <input type="number" min={1} max={30} value={reglas.primero} onChange={(e) => regla("primero", Number(e.target.value))} />
            </label>
            <label className={s.control}>
              Días entre recordatorios
              <input type="number" min={1} max={30} value={reglas.intervalo} onChange={(e) => regla("intervalo", Number(e.target.value))} />
            </label>
            <label className={s.control}>
              Dejar de insistir tras (intentos)
              <input type="number" min={0} max={6} value={reglas.maximo} onChange={(e) => regla("maximo", Number(e.target.value))} />
            </label>
            <label className={s.check}>
              <input type="checkbox" checked={reglas.soloLaborables} onChange={(e) => regla("soloLaborables", e.target.checked)} />
              Solo días laborables
            </label>
          </div>
        </section>

        <section className={s.frame} aria-label="Recordatorios del presupuesto seleccionado">
          <div className={s.bar}>
            <b>{actual?.cliente}</b>
            <span className={s.tag}>{actual?.id}</span>
          </div>
          <div className={s.pad}>
            {plan && (
              <ol className={s.timeline}>
                <li className={s.done}>
                  <div className={s.when}>{fechaLarga(actual!.enviado)} · presupuesto enviado</div>
                </li>
                {plan.recordatorios.map((r) => (
                  <li key={r.intento} className={r.situacion === "enviado" ? s.done : undefined}>
                    <div className={s.when}>
                      <span>
                        {fechaLarga(r.dia)}, {r.hora}
                      </span>
                      <span className={`${s.badge} ${r.situacion === "enviado" ? s.gris : r.situacion === "hoy" ? s.urgente : s.presupuesto}`}>
                        {r.situacion === "enviado" ? "ya enviado" : r.situacion === "hoy" ? "sale hoy" : "programado"}
                      </span>
                      <span>
                        {r.canal === "whatsapp" ? "WhatsApp" : "Correo"} · intento {r.intento}/{reglas.maximo}
                      </span>
                    </div>
                    <div className={s.bubble}>
                      {r.canal === "correo" && (
                        <>
                          <b>Asunto: {r.asunto}</b>
                          {"\n"}
                        </>
                      )}
                      {r.texto}
                    </div>
                  </li>
                ))}
                <li className={s.stop}>
                  <div className={s.when}>{plan.fin.texto}</div>
                </li>
              </ol>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
