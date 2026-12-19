"use client";
import { useEffect, useMemo, useState } from "react";
import { aDia, sumarDias, type Dia } from "@/lib/automatizaciones/fechas";
import { facturasEjemplo, fecha, NEGOCIO_COBROS, planCobro, resumen, type FacturaCobro, type Estado } from "@/lib/automatizaciones/cobros";
import type { Lang } from "@/lib/content";
import s from "./Demo.module.css";
import x from "./ExcelFacturacion.module.css";

const TX = {
  aviso: { es: "Facturas y clientes ficticios. Mueve el día de «hoy» y mira qué recordatorios saldrían. No se envía nada.", en: "Fictional invoices and customers. Move “today” and see which reminders would go out. Nothing is sent." },
  hoy: { es: "Hoy es", en: "Today is" },
  pendiente: { es: "Pendiente", en: "Outstanding" },
  vencido: { es: "Vencido", en: "Overdue" },
  cobrado: { es: "Cobrado", en: "Paid" },
  facturas: { es: "Facturas", en: "Invoices" },
  cliente: { es: "Cliente", en: "Customer" },
  importe: { es: "Importe", en: "Amount" },
  vence: { es: "Vence", en: "Due" },
  estado: { es: "Estado", en: "Status" },
  accion: { es: "Acción", en: "Action" },
  marcar: { es: "Marcar pagada", en: "Mark as paid" },
  desmarcar: { es: "Deshacer pago", en: "Undo payment" },
  ver: { es: "Ver recordatorios", en: "See reminders" },
  emitida: { es: "emitida", en: "issued" },
  enviado: { es: "ya enviado", en: "already sent" },
  sale: { es: "sale hoy", en: "goes out today" },
  programado: { es: "programado", en: "scheduled" },
  movido: { es: "movido al lunes", en: "moved to Monday" },
  asunto: { es: "Asunto", en: "Subject" },
  reiniciar: { es: "Volver a hoy", en: "Back to today" },
  reglas: { es: "3 días antes, el día del vencimiento, y a los 7 y 15 días. Nunca en fin de semana.", en: "3 days before, on the due date, then after 7 and 15 days. Never on weekends." },
} as const;

const ESTADO: Record<Estado, Record<Lang, string>> = {
  pagada: { es: "Pagada", en: "Paid" },
  "al-dia": { es: "Al día", en: "Not due" },
  "vence-hoy": { es: "Vence hoy", en: "Due today" },
  vencida: { es: "Vencida", en: "Overdue" },
};

export default function Cobros({ lang }: { lang: Lang }) {
  const t = (k: keyof typeof TX) => TX[k][lang];
  const negocio = NEGOCIO_COBROS[lang];
  const [real, setReal] = useState<Dia | null>(null);
  const [hoy, setHoy] = useState<Dia | null>(null);
  const [lista, setLista] = useState<FacturaCobro[]>([]);
  const [sel, setSel] = useState("2026-038");

  useEffect(() => {
    const d = aDia(new Date());
    setReal(d);
    setHoy(d);
    setLista(facturasEjemplo(d, lang));
  }, [lang]);

  const planes = useMemo(() => (hoy ? Object.fromEntries(lista.map((f) => [f.id, planCobro(f, hoy, lang, negocio)])) : {}), [lista, hoy, lang, negocio]);
  const r = useMemo(() => (hoy ? resumen(lista, hoy) : null), [lista, hoy]);
  if (!hoy || !r || !real) return <div className={`${s.frame} ${s.pad}`}>…</div>;

  const dinero = (n: number) => n.toLocaleString(lang === "es" ? "es-ES" : "en-GB", { style: "currency", currency: "EUR" });
  const actual = lista.find((f) => f.id === sel) ?? lista[0];
  const plan = planes[actual.id];
  const pagar = (id: string) => setLista((l) => l.map((f) => (f.id === id ? { ...f, pagada: f.pagada && f.pagada <= hoy ? null : hoy } : f)));
  const cls: Record<Estado, string> = { pagada: s.ok, "al-dia": s.gris, "vence-hoy": s.semana, vencida: s.urgente };

  return (
    <div className={s.demo}>
      <p className={s.notice}>{t("aviso")}</p>

      <section className={s.frame} aria-label={t("hoy")}>
        <div className={`${s.pad} ${s.demo}`}>
          <div className={s.controls} style={{ alignItems: "end" }}>
            <label className={s.control}>
              {t("hoy")}
              <input type="date" value={hoy} onChange={(e) => e.target.value && setHoy(e.target.value)} />
            </label>
            <div className={s.btnRow} role="group" aria-label={t("hoy")}>
              {[-7, -1, 1, 7].map((d) => (
                <button key={d} type="button" className={s.chip} onClick={() => setHoy(sumarDias(hoy, d))}>
                  {d > 0 ? `+${d}` : d} {lang === "es" ? "d" : "d"}
                </button>
              ))}
              <button type="button" className={s.chip} onClick={() => setHoy(real)}>
                {t("reiniciar")}
              </button>
            </div>
          </div>
          <div className={x.tiles} style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }} aria-live="polite">
            <div className={`${x.tile} ${x.warn}`}>
              <b>{dinero(r.pendiente)}</b>
              <span>{t("pendiente")}</span>
            </div>
            <div className={`${x.tile} ${x.err}`}>
              <b>{dinero(r.vencido)}</b>
              <span>{t("vencido")}</span>
            </div>
            <div className={x.tile} style={{ background: "#dcf3e4" }}>
              <b>{dinero(r.cobrado)}</b>
              <span>{t("cobrado")}</span>
            </div>
          </div>
          <p className={s.small}>{t("reglas")}</p>
        </div>
      </section>

      <div className={s.split}>
        <section className={s.frame} aria-labelledby="cb-f">
          <div className={s.bar}>
            <b id="cb-f">
              {t("facturas")} · {negocio}
            </b>
          </div>
          <div className={s.tableWrap}>
            <table className={`${s.table} ${s.cards}`}>
              <thead>
                <tr>
                  <th scope="col">{t("cliente")}</th>
                  <th scope="col">{t("importe")}</th>
                  <th scope="col">{t("vence")}</th>
                  <th scope="col">{t("estado")}</th>
                  <th scope="col">{t("accion")}</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((f) => {
                  const p = planes[f.id];
                  const pagada = p.estado === "pagada";
                  return (
                    <tr key={f.id} className={f.id === actual.id ? s.rowSel : undefined}>
                      <td data-label={t("cliente")}>
                        <button type="button" className={s.chip} style={{ borderRadius: 6 }} aria-pressed={f.id === actual.id} onClick={() => setSel(f.id)} aria-label={`${t("ver")}: ${f.id}, ${f.cliente}`}>
                          <b>{f.cliente}</b>
                          <br />
                          <span className={s.small}>
                            {f.id} · {f.concepto}
                          </span>
                        </button>
                      </td>
                      <td data-label={t("importe")} className={x.num}>
                        {dinero(f.importe)}
                      </td>
                      <td data-label={t("vence")} style={{ whiteSpace: "nowrap" }}>
                        {f.vence}
                      </td>
                      <td data-label={t("estado")}>
                        <span className={`${s.badge} ${cls[p.estado]}`}>
                          {ESTADO[p.estado][lang]}
                          {p.estado === "vencida" ? ` · ${p.diasVencida} d` : ""}
                        </span>
                      </td>
                      <td data-label={t("accion")}>
                        <button type="button" className={`${s.iconBtn} ${s.btnSm}`} style={{ minHeight: 38 }} onClick={() => pagar(f.id)} aria-label={`${pagada ? t("desmarcar") : t("marcar")}: ${f.id}`}>
                          {pagada ? t("desmarcar") : t("marcar")}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className={s.frame} aria-labelledby="cb-r">
          <div className={s.bar}>
            <b id="cb-r">
              {actual.id} · {actual.cliente}
            </b>
            <span className={`${s.badge} ${cls[plan.estado]}`}>{ESTADO[plan.estado][lang]}</span>
          </div>
          <div className={s.pad} aria-live="polite">
            <ol className={s.timeline}>
              <li className={s.done}>
                <div className={s.when}>
                  {fecha(actual.emitida, lang)} · {t("emitida")} · {dinero(actual.importe)}
                </div>
              </li>
              {plan.recordatorios.map((rc) => (
                <li key={rc.paso} className={rc.situacion === "enviado" ? s.done : undefined}>
                  <div className={s.when}>
                    <span>{fecha(rc.dia, lang)}</span>
                    <span className={`${s.badge} ${rc.situacion === "enviado" ? s.gris : rc.situacion === "hoy" ? s.urgente : s.presupuesto}`}>{t(rc.situacion === "enviado" ? "enviado" : rc.situacion === "hoy" ? "sale" : "programado")}</span>
                    <span>{rc.offset === 0 ? (lang === "es" ? "día del vencimiento" : "due date") : rc.offset < 0 ? `${rc.offset} d` : `+${rc.offset} d`}</span>
                    {rc.movido && <span className={`${s.badge} ${s.semana}`}>{t("movido")}</span>}
                  </div>
                  <div className={s.bubble}>
                    <b>
                      {t("asunto")}: {rc.asunto}
                    </b>
                    {"\n\n"}
                    {rc.texto}
                  </div>
                </li>
              ))}
              <li className={s.stop}>
                <div className={s.when}>{plan.fin}</div>
              </li>
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}
