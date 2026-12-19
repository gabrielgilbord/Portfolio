"use client";
import { useMemo, useState } from "react";
import { leerCSV, leerXLSX, pareceTexto, type Tabla } from "@/lib/automatizaciones/hoja";
import { CAMPOS, csvClientes, csvFacturas, NOMBRE_CAMPO, OBLIGATORIOS, procesar, proponerMapeo, textoProblema, type Campo, type Factura, type Mapeo } from "@/lib/automatizaciones/migracion";
import type { Lang } from "@/lib/content";
import s from "./Demo.module.css";
import k from "./Leads.module.css";
import x from "./ExcelFacturacion.module.css";

const MAX_MB = 5;
const EJ = {
  es: [
    { id: "ordenado", t: "Ejemplo ordenado (XLSX)", f: "facturas-ordenado.xlsx" },
    { id: "desordenado", t: "Ejemplo desordenado (CSV)", f: "facturas-desordenado.csv" },
  ],
  en: [
    { id: "ordenado", t: "Tidy example (XLSX)", f: "invoices-clean.xlsx" },
    { id: "desordenado", t: "Messy example (CSV)", f: "invoices-messy.csv" },
  ],
};

const TX = {
  aviso: { es: "No subas tus facturas reales: usa los ejemplos (clientes y NIF ficticios). Si subes un archivo, se lee en tu navegador y no se envía a ningún sitio.", en: "Don't upload real invoices: use the examples (fictional customers and tax IDs). If you upload a file, it's read in your browser and never sent anywhere." },
  p1: { es: "1 · Tu Excel", en: "1 · Your spreadsheet" },
  probar: { es: "Probar con", en: "Try with" },
  subir: { es: "O sube un XLSX o CSV", en: "Or upload an XLSX or CSV" },
  max: { es: `Máx. ${MAX_MB} MB · primera hoja del libro`, en: `Max ${MAX_MB} MB · first sheet only` },
  descargar: { es: "Descargar", en: "Download" },
  leido: { es: "filas leídas de", en: "rows read from" },
  noLeido: { es: "No he podido leer el archivo. Guárdalo como .xlsx o .csv y vuelve a probar.", en: "Couldn't read the file. Save it as .xlsx or .csv and try again." },
  grande: { es: `El archivo pesa más de ${MAX_MB} MB.`, en: `The file is larger than ${MAX_MB} MB.` },
  p2: { es: "2 · Qué es cada columna", en: "2 · Which column is which" },
  p2d: { es: "Propuesta automática. Si alguna no es correcta, cámbiala.", en: "Automatic suggestion. Change any that are wrong." },
  sinCol: { es: "— Sin columna —", en: "— No column —" },
  falta: { es: "Obligatorio", en: "Required" },
  p3: { es: "3 · Informe de calidad", en: "3 · Quality report" },
  correctas: { es: "correctas", en: "correct" },
  avisos: { es: "con avisos", en: "with warnings" },
  errores: { es: "con errores", en: "with errors" },
  duplicadas: { es: "duplicadas quitadas", en: "duplicates removed" },
  frase: {
    es: (c: number, a: number, e: number) => `${c} ${c === 1 ? "factura correcta" : "facturas correctas"}, ${a} con avisos y ${e} con errores.`,
    en: (c: number, a: number, e: number) => `${c} correct ${c === 1 ? "invoice" : "invoices"}, ${a} with warnings and ${e} with errors.`,
  },
  todas: { es: "Todas", en: "All" },
  p4: { es: "4 · Datos limpios", en: "4 · Clean data" },
  listo: { es: "Te dejo tus datos limpios y listos para importarlos en tu programa de facturación. Revisa antes las facturas con errores.", en: "Here's your data, cleaned and ready to import into your invoicing software. Check the invoices with errors first." },
  csvClientes: { es: "CSV de clientes", en: "Customers CSV" },
  csvFacturas: { es: "CSV de facturas", en: "Invoices CSV" },
  formato: { es: "Separador «;» y coma decimal, como suele abrir Excel en España.", en: "Comma-separated with a dot as decimal separator." },
  clientes: { es: "clientes", en: "customers" },
  estado: { es: "Estado", en: "Status" },
  mostrando: { es: "Mostrando las primeras 200.", en: "Showing the first 200." },
} as const;

const euros = (n: number | null, lang: Lang) => (n === null ? "—" : n.toLocaleString(lang === "es" ? "es-ES" : "en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

export default function ExcelFacturacion({ lang }: { lang: Lang }) {
  const t = (key: Exclude<keyof typeof TX, "frase">): string => TX[key][lang];
  const [tabla, setTabla] = useState<Tabla | null>(null);
  const [nombre, setNombre] = useState("");
  const [mapeo, setMapeo] = useState<Mapeo>({});
  const [msg, setMsg] = useState("");
  const [filtro, setFiltro] = useState<"todas" | "aviso" | "error">("todas");

  const cargar = (tb: Tabla, n: string) => {
    if (!tb.cabeceras.length || !tb.filas.length) {
      setTabla(null);
      setMsg(TX.noLeido[lang]);
      return;
    }
    setTabla(tb);
    setNombre(n);
    setMapeo(proponerMapeo(tb.cabeceras));
    setMsg("");
    setFiltro("todas");
  };

  const leer = async (nombreArchivo: string, buf: ArrayBuffer) => {
    try {
      const bytes = new Uint8Array(buf);
      const esXlsx = bytes[0] === 0x50 && bytes[1] === 0x4b; // ZIP: «PK»
      if (!esXlsx && !pareceTexto(bytes)) {
        setTabla(null);
        setMsg(TX.noLeido[lang]);
        return;
      }
      cargar(esXlsx ? leerXLSX(new Uint8Array(buf)) : leerCSV(new TextDecoder("utf-8").decode(buf)), nombreArchivo);
    } catch {
      setMsg(TX.noLeido[lang]);
    }
  };

  const ejemplo = async (f: string) => {
    const r = await fetch(`/automatizaciones/excel/${f}`);
    await leer(f, await r.arrayBuffer());
  };

  const subir = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return setMsg(TX.grande[lang]);
    await leer(file.name, await file.arrayBuffer());
  };

  const res = useMemo(() => (tabla ? procesar(tabla, mapeo) : null), [tabla, mapeo]);
  const faltan = OBLIGATORIOS.filter((c) => mapeo[c] === undefined);

  const bajar = (contenido: string, archivo: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([contenido], { type: "text/csv;charset=utf-8" }));
    a.download = archivo;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const nivel = (f: Factura) => (f.problemas.some((p) => p.nivel === "error") ? "error" : f.problemas.length ? "aviso" : "ok");
  const visibles = res ? res.facturas.filter((f) => filtro === "todas" || nivel(f) === filtro) : [];
  const etiqueta = { ok: "OK", aviso: lang === "es" ? "Aviso" : "Warning", error: "Error" };

  return (
    <div className={s.demo}>
      <p className={s.notice}>{t("aviso")}</p>

      <section className={s.frame} aria-labelledby="xf-1">
        <div className={s.bar}>
          <b id="xf-1">{t("p1")}</b>
        </div>
        <div className={`${s.pad} ${s.demo}`}>
          <div className={x.pick}>
            {EJ[lang].map((e) => (
              <div key={e.id} className={x.sample}>
                <button type="button" className="btn solid" onClick={() => void ejemplo(e.f)}>
                  {t("probar")}: {e.t}
                </button>
                <a className={s.chip} href={`/automatizaciones/excel/${e.f}`} download>
                  {t("descargar")}
                </a>
              </div>
            ))}
          </div>
          <label className={x.drop}>
            <input type="file" accept=".xlsx,.csv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(e) => void subir(e.target.files?.[0])} />
            <span>
              <b>{t("subir")}</b>
              <br />
              <span className={s.small}>{t("max")}</span>
            </span>
          </label>
          <p className={s.small} aria-live="polite">
            {msg || (tabla ? `${tabla.filas.length} ${t("leido")} «${nombre}»` : "")}
          </p>
        </div>
      </section>

      {tabla && res && (
        <>
          <section className={s.frame} aria-labelledby="xf-2">
            <div className={s.bar}>
              <b id="xf-2">{t("p2")}</b>
              <span className={s.tag}>{t("p2d")}</span>
            </div>
            <div className={`${s.pad} ${x.map}`}>
              {CAMPOS.map((c: Campo) => {
                const obligatorio = OBLIGATORIOS.includes(c);
                return (
                  <label key={c} className={s.control}>
                    <span>
                      {NOMBRE_CAMPO[c][lang]} {obligatorio && mapeo[c] === undefined && <span className={`${s.badge} ${s.urgente}`}>{t("falta")}</span>}
                    </span>
                    <select
                      className={obligatorio && mapeo[c] === undefined ? s.bad : undefined}
                      value={mapeo[c] ?? ""}
                      onChange={(e) => {
                        const v = e.target.value === "" ? undefined : Number(e.target.value);
                        setMapeo((m) => {
                          const n: Mapeo = { ...m };
                          // Una columna solo puede ir a un campo
                          for (const k2 of CAMPOS) if (v !== undefined && n[k2] === v) delete n[k2];
                          if (v === undefined) delete n[c];
                          else n[c] = v;
                          return n;
                        });
                      }}
                    >
                      <option value="">{t("sinCol")}</option>
                      {tabla.cabeceras.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `#${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
          </section>

          <section className={s.frame} aria-labelledby="xf-3" aria-live="polite">
            <div className={s.bar}>
              <b id="xf-3">{t("p3")}</b>
            </div>
            <div className={`${s.pad} ${s.demo}`}>
              <p className={x.frase}>{TX.frase[lang](res.resumen.correctas, res.resumen.conAvisos, res.resumen.conErrores)}</p>
              <div className={x.tiles}>
                <div className={x.tile}>
                  <b>{res.resumen.correctas}</b>
                  <span>{t("correctas")}</span>
                </div>
                <div className={`${x.tile} ${x.warn}`}>
                  <b>{res.resumen.conAvisos}</b>
                  <span>{t("avisos")}</span>
                </div>
                <div className={`${x.tile} ${x.err}`}>
                  <b>{res.resumen.conErrores}</b>
                  <span>{t("errores")}</span>
                </div>
                <div className={x.tile}>
                  <b>{res.resumen.duplicadas}</b>
                  <span>{t("duplicadas")}</span>
                </div>
              </div>
            </div>
          </section>

          <section className={s.frame} aria-labelledby="xf-4">
            <div className={s.bar}>
              <b id="xf-4">{t("p4")}</b>
              <div className={k.tabs} role="group" aria-label={t("estado")}>
                {(["todas", "aviso", "error"] as const).map((v) => (
                  <button key={v} type="button" aria-pressed={filtro === v} onClick={() => setFiltro(v)}>
                    {v === "todas" ? t("todas") : v === "aviso" ? etiqueta.aviso : etiqueta.error}
                  </button>
                ))}
              </div>
            </div>
            <div className={s.tableWrap}>
              <table className={`${s.table} ${s.cards}`}>
                <thead>
                  <tr>
                    {(["numero", "fecha", "cliente", "nif", "base", "tipo", "cuota", "total"] as Campo[]).map((c) => (
                      <th key={c} scope="col">
                        {NOMBRE_CAMPO[c][lang]}
                      </th>
                    ))}
                    <th scope="col">{t("estado")}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.slice(0, 200).map((f) => {
                    const n = nivel(f);
                    const mal = new Set(f.problemas.map((p) => p.campo));
                    const cls = (c: Campo) => (mal.has(c) ? x.flag : undefined);
                    return (
                      <tr key={`${f.fila}-${f.numero}`}>
                        <td data-label={NOMBRE_CAMPO.numero[lang]} className={cls("numero")}>{f.numero || "—"}</td>
                        <td data-label={NOMBRE_CAMPO.fecha[lang]} className={cls("fecha")}>{f.fecha ?? "—"}</td>
                        <td data-label={NOMBRE_CAMPO.cliente[lang]} className={cls("cliente")}>{f.cliente || "—"}</td>
                        <td data-label={NOMBRE_CAMPO.nif[lang]} className={cls("nif")}>{f.nif || "—"}</td>
                        <td data-label={NOMBRE_CAMPO.base[lang]} className={`${x.num} ${cls("base") ?? ""}`}>{euros(f.base, lang)}</td>
                        <td data-label={NOMBRE_CAMPO.tipo[lang]} className={cls("impuesto")}>
                          {f.impuesto === "IVA" && lang === "en" ? "VAT" : (f.impuesto ?? "?")} {f.tipo ?? "—"}%
                        </td>
                        <td data-label={NOMBRE_CAMPO.cuota[lang]} className={`${x.num} ${cls("cuota") ?? ""}`}>{euros(f.cuota, lang)}</td>
                        <td data-label={NOMBRE_CAMPO.total[lang]} className={`${x.num} ${cls("total") ?? ""}`}>{euros(f.total, lang)}</td>
                        <td data-label={t("estado")}>
                          <span className={`${s.badge} ${n === "error" ? s.urgente : n === "aviso" ? s.semana : s.ok}`}>{etiqueta[n]}</span>
                          {f.problemas.length > 0 && (
                            <ul className={x.probs}>
                              {f.problemas.map((p, i) => (
                                <li key={i} className={p.nivel === "error" ? x.e : undefined}>
                                  {textoProblema(p, lang)}
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {visibles.length > 200 && <p className={`${s.pad} ${s.small}`}>{t("mostrando")}</p>}
            <div className={`${s.pad} ${s.demo}`} style={{ borderTop: "1px solid var(--hair)" }}>
              <p style={{ margin: 0 }}>{t("listo")}</p>
              <div className={s.btnRow}>
                <button type="button" className="btn solid" disabled={faltan.length > 0} onClick={() => bajar(csvFacturas(res, lang), lang === "es" ? "facturas-limpias.csv" : "clean-invoices.csv")}>
                  {t("csvFacturas")}
                </button>
                <button type="button" className="btn" disabled={faltan.length > 0} onClick={() => bajar(csvClientes(res, lang), lang === "es" ? "clientes-limpios.csv" : "clean-customers.csv")}>
                  {t("csvClientes")} ({res.clientes.length})
                </button>
              </div>
              <p className={s.small}>{t("formato")}</p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
