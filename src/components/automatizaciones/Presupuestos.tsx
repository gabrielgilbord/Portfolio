"use client";
import { useEffect, useMemo, useState } from "react";
import { aDia, fechaCortaEn, fechaLargaEn, sumarDias, type Dia } from "@/lib/automatizaciones/fechas";
import { planRecordatorios, proximo, REGLAS_POR_DEFECTO, type Canal, type EstadoPresupuesto, type Presupuesto, type Reglas } from "@/lib/automatizaciones/presupuestos";
import type { Lang } from "@/lib/content";
import s from "./Demo.module.css";

function ejemplo(hoy: Dia, lang: Lang): Presupuesto[] {
  if (lang === "en")
    return [
      { id: "P-101", cliente: "Rosa M.", concepto: "Electric water heater replacement", importe: 420, enviado: sumarDias(hoy, -2), estado: "enviado", canal: "whatsapp" },
      { id: "P-102", cliente: "Anthony G.", concepto: "Bathroom renovation", importe: 3900, enviado: sumarDias(hoy, -9), estado: "enviado", canal: "correo" },
      { id: "P-103", cliente: "Example Residents' Association", concepto: "Drainpipe inspection", importe: 680, enviado: sumarDias(hoy, -20), estado: "enviado", canal: "correo" },
      { id: "P-104", cliente: "Yeray S.", concepto: "Air conditioning installation", importe: 1450, enviado: sumarDias(hoy, -5), estado: "aceptado", canal: "whatsapp" },
    ];
  return [
    { id: "P-101", cliente: "Rosa M.", concepto: "Cambio de termo eléctrico", importe: 420, enviado: sumarDias(hoy, -2), estado: "enviado", canal: "whatsapp" },
    { id: "P-102", cliente: "Antonio G.", concepto: "Reforma del baño", importe: 3900, enviado: sumarDias(hoy, -9), estado: "enviado", canal: "correo" },
    { id: "P-103", cliente: "Comunidad Ejemplo", concepto: "Revisión de bajantes", importe: 680, enviado: sumarDias(hoy, -20), estado: "enviado", canal: "correo" },
    { id: "P-104", cliente: "Yeray S.", concepto: "Instalación de aire acondicionado", importe: 1450, enviado: sumarDias(hoy, -5), estado: "aceptado", canal: "whatsapp" },
  ];
}

const ESTADOS: [EstadoPresupuesto, Record<Lang, string>][] = [
  ["enviado", { es: "Enviado, sin respuesta", en: "Sent, no reply" }],
  ["aceptado", { es: "Aceptado", en: "Accepted" }],
  ["rechazado", { es: "Rechazado", en: "Declined" }],
];

const TX = {
  aviso: { es: "Presupuestos y clientes ficticios. Cambia fechas, estados o reglas y mira qué recordatorios saldrían. No se envía nada.", en: "Fictional quotes and customers. Change dates, statuses or rules and see which reminders would go out. Nothing is sent." },
  cargando: { es: "Cargando la demo…", en: "Loading the demo…" },
  titulo: { es: "Presupuestos · Fontanería Ejemplo", en: "Quotes · Example Plumbing" },
  hoy: { es: "hoy", en: "today" },
  cliente: { es: "Cliente", en: "Customer" },
  enviado: { es: "Enviado el", en: "Sent on" },
  estado: { es: "Estado", en: "Status" },
  canal: { es: "Canal", en: "Channel" },
  proximo: { es: "Próximo envío", en: "Next send" },
  fechaDe: { es: "Fecha de envío de", en: "Send date for" },
  estadoDe: { es: "Estado de", en: "Status of" },
  canalDe: { es: "Canal de", en: "Channel for" },
  correo: { es: "Correo", en: "Email" },
  hoyBadge: { es: "Hoy", en: "Today" },
  nada: { es: "Nada", en: "None" },
  reglas: { es: "Reglas", en: "Rules" },
  restablecer: { es: "Restablecer", en: "Reset" },
  primero: { es: "Primer recordatorio (días tras enviar)", en: "First reminder (days after sending)" },
  intervalo: { es: "Días entre recordatorios", en: "Days between reminders" },
  maximo: { es: "Dejar de insistir tras (intentos)", en: "Stop after (attempts)" },
  laborables: { es: "Solo días laborables", en: "Working days only" },
  seleccionado: { es: "Recordatorios del presupuesto seleccionado", en: "Reminders for the selected quote" },
  envio: { es: "presupuesto enviado", en: "quote sent" },
  yaEnviado: { es: "ya enviado", en: "already sent" },
  saleHoy: { es: "sale hoy", en: "goes out today" },
  programado: { es: "programado", en: "scheduled" },
  intento: { es: "intento", en: "attempt" },
  asunto: { es: "Asunto", en: "Subject" },
} as const;

export default function Presupuestos({ lang }: { lang: Lang }) {
  const t = (k: keyof typeof TX) => TX[k][lang];
  const negocio = lang === "es" ? "Fontanería Ejemplo" : "Example Plumbing";
  const euros = (n: number) => n.toLocaleString(lang === "es" ? "es-ES" : "en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const fechaCorta = (d: Dia) => fechaCortaEn(d, lang);
  const fechaLarga = (d: Dia) => fechaLargaEn(d, lang);
  const [hoy, setHoy] = useState<Dia | null>(null);
  const [lista, setLista] = useState<Presupuesto[]>([]);
  const [sel, setSel] = useState("P-101");
  const [reglas, setReglas] = useState<Reglas>(REGLAS_POR_DEFECTO);

  useEffect(() => {
    const h = aDia(new Date());
    setHoy(h);
    setLista(ejemplo(h, lang));
  }, [lang]);

  const planes = useMemo(() => (hoy ? Object.fromEntries(lista.map((p) => [p.id, planRecordatorios(p, reglas, hoy, negocio, lang)])) : {}), [lista, reglas, hoy, negocio, lang]);
  const actual = lista.find((p) => p.id === sel);
  const plan = actual ? planes[actual.id] : undefined;

  const cambiar = (id: string, campo: Partial<Presupuesto>) => setLista((l) => l.map((p) => (p.id === id ? { ...p, ...campo } : p)));
  const regla = (k: keyof Reglas, v: number | boolean) => setReglas((r) => ({ ...r, [k]: v }));

  if (!hoy) return <div className={`${s.frame} ${s.pad}`}>{t("cargando")}</div>;

  return (
    <div className={s.demo}>
      <p className={s.notice}>{t("aviso")}</p>

      <section className={s.frame} aria-label={t("titulo")}>
        <div className={s.bar}>
          <b>{t("titulo")}</b>
          <span className={s.tag}>{t("hoy")}: {fechaCorta(hoy)}</span>
        </div>
        <div className={s.tableWrap}>
          <table className={`${s.table} ${s.cards}`}>
            <thead>
              <tr>
                <th scope="col">{t("cliente")}</th>
                <th scope="col">{t("enviado")}</th>
                <th scope="col">{t("estado")}</th>
                <th scope="col">{t("canal")}</th>
                <th scope="col">{t("proximo")}</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((p) => {
                const pr = planes[p.id] ? proximo(planes[p.id]) : undefined;
                return (
                  <tr key={p.id} className={p.id === sel ? s.rowSel : undefined}>
                    <td data-label={t("cliente")}>
                      <button type="button" className={s.chip} onClick={() => setSel(p.id)} aria-pressed={p.id === sel} style={{ borderRadius: 6 }}>
                        <b>{p.cliente}</b>
                        <br />
                        <span className={s.small}>
                          {p.concepto} · {euros(p.importe)}
                        </span>
                      </button>
                    </td>
                    <td data-label={t("enviado")}>
                      <input type="date" aria-label={`${t("fechaDe")} ${p.cliente}`} value={p.enviado} max={hoy} onChange={(e) => e.target.value && cambiar(p.id, { enviado: e.target.value })} />
                    </td>
                    <td data-label={t("estado")}>
                      <select aria-label={`${t("estadoDe")} ${p.cliente}`} value={p.estado} onChange={(e) => cambiar(p.id, { estado: e.target.value as EstadoPresupuesto })}>
                        {ESTADOS.map(([v, txt]) => (
                          <option key={v} value={v}>
                            {txt[lang]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td data-label={t("canal")}>
                      <select aria-label={`${t("canalDe")} ${p.cliente}`} value={p.canal} onChange={(e) => cambiar(p.id, { canal: e.target.value as Canal })}>
                        <option value="whatsapp">WhatsApp</option>
                        <option value="correo">{t("correo")}</option>
                      </select>
                    </td>
                    <td data-label={t("proximo")} style={{ whiteSpace: "nowrap" }}>
                      {pr ? (
                        <span className={`${s.badge} ${pr.situacion === "hoy" ? s.urgente : s.presupuesto}`}>{pr.situacion === "hoy" ? t("hoyBadge") : fechaCorta(pr.dia)}</span>
                      ) : (
                        <span className={`${s.badge} ${s.gris}`}>{t("nada")}</span>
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
        <section className={s.frame} aria-label={t("reglas")}>
          <div className={s.bar}>
            <b>{t("reglas")}</b>
            <button type="button" className={s.chip} onClick={() => setReglas(REGLAS_POR_DEFECTO)}>
              {t("restablecer")}
            </button>
          </div>
          <div className={`${s.pad} ${s.controls}`}>
            <label className={s.control}>
              {t("primero")}
              <input type="number" min={1} max={30} value={reglas.primero} onChange={(e) => regla("primero", Number(e.target.value))} />
            </label>
            <label className={s.control}>
              {t("intervalo")}
              <input type="number" min={1} max={30} value={reglas.intervalo} onChange={(e) => regla("intervalo", Number(e.target.value))} />
            </label>
            <label className={s.control}>
              {t("maximo")}
              <input type="number" min={0} max={6} value={reglas.maximo} onChange={(e) => regla("maximo", Number(e.target.value))} />
            </label>
            <label className={s.check}>
              <input type="checkbox" checked={reglas.soloLaborables} onChange={(e) => regla("soloLaborables", e.target.checked)} />
              {t("laborables")}
            </label>
          </div>
        </section>

        <section className={s.frame} aria-label={t("seleccionado")}>
          <div className={s.bar}>
            <b>{actual?.cliente}</b>
            <span className={s.tag}>{actual?.id}</span>
          </div>
          <div className={s.pad}>
            {plan && (
              <ol className={s.timeline}>
                <li className={s.done}>
                  <div className={s.when}>{fechaLarga(actual!.enviado)} · {t("envio")}</div>
                </li>
                {plan.recordatorios.map((r) => (
                  <li key={r.intento} className={r.situacion === "enviado" ? s.done : undefined}>
                    <div className={s.when}>
                      <span>
                        {fechaLarga(r.dia)}, {r.hora}
                      </span>
                      <span className={`${s.badge} ${r.situacion === "enviado" ? s.gris : r.situacion === "hoy" ? s.urgente : s.presupuesto}`}>
                        {r.situacion === "enviado" ? t("yaEnviado") : r.situacion === "hoy" ? t("saleHoy") : t("programado")}
                      </span>
                      <span>
                        {r.canal === "whatsapp" ? "WhatsApp" : t("correo")} · {t("intento")} {r.intento}/{reglas.maximo}
                      </span>
                    </div>
                    <div className={s.bubble}>
                      {r.canal === "correo" && (
                        <>
                          <b>{t("asunto")}: {r.asunto}</b>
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
