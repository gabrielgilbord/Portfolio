"use client";
import { useEffect, useRef, useState } from "react";
import { aCSV, aNumero, comprobar, FACTURAS_EJEMPLO, filaVacia, validarFactura, type FilaFactura } from "@/lib/automatizaciones/facturas";
import type { Lang } from "@/lib/content";
import s from "./Demo.module.css";
import f from "./Facturas.module.css";

/** Si se define, las facturas propias se envían a este endpoint con visión (ver integrations/). */
const ENDPOINT = process.env.NEXT_PUBLIC_FACTURAS_ENDPOINT ?? "";
const MAX_MB = 4;

type Vista = { nombre: string; url: string; tipo: "imagen" | "pdf" };

const leerBase64 = (file: File) =>
  new Promise<string>((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] ?? "");
    r.onerror = () => ko(r.error);
    r.readAsDataURL(file);
  });

const COLS_BASE: { k: keyof FilaFactura; t: string; en: string; num?: boolean; w?: string }[] = [
  { k: "proveedor", t: "Proveedor", en: "Supplier", w: "220px" },
  { k: "nif", t: "NIF", en: "Tax ID", w: "110px" },
  { k: "numero", t: "Número", en: "Number", w: "120px" },
  { k: "fecha", t: "Fecha", en: "Date", w: "140px" },
  { k: "base", t: "Base", en: "Net", num: true, w: "100px" },
  { k: "impuesto", t: "Imp.", en: "Tax", w: "86px" },
  { k: "tipo", t: "%", en: "%", num: true, w: "66px" },
  { k: "cuota", t: "Cuota", en: "Tax amt", num: true, w: "96px" },
  { k: "total", t: "Total", en: "Total", num: true, w: "104px" },
];

const T = {
  es: {
    leyendo: "Leyendo la factura…", extraida: (p: string) => `Extraída: ${p} (datos ya preparados en la demo).`,
    pesa: (mb: number) => `El archivo pesa más de ${mb} MB.`, tipoMal: "Sube una imagen o un PDF.",
    esEjemplo: "Es una de las facturas de ejemplo: datos ya preparados en la demo.",
    sinClave: "Modo demo: sin clave no se extraen facturas propias. Te dejo una fila vacía para que veas cómo se rellena y se comprueba. El archivo no sale de tu navegador.",
    enviando: "Enviando al extractor…", conModelo: "Extraída con el modelo. Revisa los campos marcados en rojo.",
    fallo: "No se pudo extraer: te dejo la fila vacía para rellenarla a mano.",
    aviso: "No subas facturas reales con datos personales. Usa las de ejemplo (empresas y NIF inventados). Lo que subas se queda en tu navegador.",
    factura: "Factura", vision: "Visión con esquema", datosEj: "Datos de ejemplo",
    usar: (p: string) => `Usar la factura de ejemplo de ${p}`, ejemplo: "Ejemplo", subir: "O sube una imagen o PDF",
    max: (mb: number) => `Máx. ${mb} MB · puedes descargar un ejemplo y subirlo`, sinVista: "Vista previa de PDF no disponible:", alt: "Factura:",
    descargarEj: "Descargar ejemplo", hojaAria: "Hoja de facturas", hoja: "Hoja", una: "factura", varias: "facturas",
    csv: "Descargar CSV", empezar: "{t.empezar}", quitar: "Quitar", archivo: "facturas-proveedores.csv",
  },
  en: {
    leyendo: "Reading the invoice…", extraida: (p: string) => `Extracted: ${p} (data already prepared in the demo).`,
    pesa: (mb: number) => `The file is larger than ${mb} MB.`, tipoMal: "Upload an image or a PDF.",
    esEjemplo: "That's one of the sample invoices: data already prepared in the demo.",
    sinClave: "Demo mode: without a key your own invoices aren't extracted. Here's an empty row so you can see how it's filled in and checked. The file doesn't leave your browser.",
    enviando: "Sending to the extractor…", conModelo: "Extracted by the model. Check the fields marked in red.",
    fallo: "Couldn't extract it: here's an empty row to fill in by hand.",
    aviso: "Don't upload real invoices with personal data. Use the samples (made-up companies and tax IDs). Whatever you upload stays in your browser.",
    factura: "Invoice", vision: "Vision with schema", datosEj: "Sample data",
    usar: (p: string) => `Use the sample invoice from ${p}`, ejemplo: "Sample", subir: "Or upload an image or PDF",
    max: (mb: number) => `Max. ${mb} MB · you can download a sample and upload it`, sinVista: "PDF preview not available:", alt: "Invoice:",
    descargarEj: "Download sample", hojaAria: "Invoice sheet", hoja: "Sheet", una: "invoice", varias: "invoices",
    csv: "Download CSV", empezar: "Pick a sample invoice to start.", quitar: "Remove", archivo: "supplier-invoices.csv",
  },
};

export default function Facturas({ lang }: { lang: Lang }) {
  const t = T[lang];
  const COLS = COLS_BASE.map((c) => ({ ...c, t: lang === "en" ? c.en : c.t }));
  const [filas, setFilas] = useState<FilaFactura[]>([]);
  const [vista, setVista] = useState<Vista | null>(null);
  const [estado, setEstado] = useState<string>("");
  const [cargando, setCargando] = useState(false);
  const urls = useRef<string[]>([]);

  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const anadir = (fila: FilaFactura) => setFilas((l) => [...l.filter((x) => x.archivo !== fila.archivo), fila]);

  const usarEjemplo = (i: number) => {
    const fila = FACTURAS_EJEMPLO[i];
    setVista({ nombre: fila.archivo, url: `/automatizaciones/facturas/${fila.archivo}`, tipo: "imagen" });
    setCargando(true);
    setEstado(t.leyendo);
    // En modo demo los datos ya vienen extraídos; la pausa solo imita el proceso.
    setTimeout(() => {
      anadir({ ...fila });
      setCargando(false);
      setEstado(t.extraida(fila.proveedor));
    }, 650);
  };

  const subir = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) {
      setEstado(t.pesa(MAX_MB));
      return;
    }
    const esPdf = file.type === "application/pdf";
    if (!esPdf && !file.type.startsWith("image/")) {
      setEstado(t.tipoMal);
      return;
    }
    const url = URL.createObjectURL(file);
    urls.current.push(url);
    setVista({ nombre: file.name, url, tipo: esPdf ? "pdf" : "imagen" });

    const ejemplo = FACTURAS_EJEMPLO.find((x) => x.archivo === file.name);
    if (ejemplo) {
      anadir({ ...ejemplo });
      setEstado(t.esEjemplo);
      return;
    }
    if (!ENDPOINT) {
      anadir(filaVacia(file.name));
      setEstado(t.sinClave);
      return;
    }
    setCargando(true);
    setEstado(t.enviando);
    try {
      const r = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ nombre: file.name, tipo: file.type, datos: await leerBase64(file) }),
      });
      const fila = validarFactura(await r.json(), file.name);
      if (!r.ok || !fila) throw new Error("respuesta no válida");
      anadir(fila);
      setEstado(t.conModelo);
    } catch {
      anadir(filaVacia(file.name));
      setEstado(t.fallo);
    } finally {
      setCargando(false);
    }
  };

  const editar = (i: number, k: keyof FilaFactura, v: string) =>
    setFilas((l) => l.map((x, j) => (j === i ? { ...x, [k]: COLS.find((c) => c.k === k)?.num ? aNumero(v) : v } : x)));

  const descargar = () => {
    const blob = new Blob([aCSV(filas, lang)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = t.archivo;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className={s.demo}>
      <p className={s.notice}>{t.aviso}</p>
      <div className={s.split}>
        <section className={s.frame} aria-label={t.factura}>
          <div className={s.bar}>
            <b>{t.factura}</b>
            <span className={s.mode}>{ENDPOINT ? t.vision : t.datosEj}</span>
          </div>
          <div className={`${s.pad} ${s.demo}`}>
            <div className={f.samples}>
              {FACTURAS_EJEMPLO.map((x, i) => (
                <button key={x.archivo} type="button" className={f.sample} onClick={() => usarEjemplo(i)} aria-label={t.usar(x.proveedor)}>
                  <img src={`/automatizaciones/facturas/${x.archivo}`} alt="" width={595} height={842} loading="lazy" />
                  <span>{t.ejemplo} {i + 1}</span>
                </button>
              ))}
            </div>
            <label className={f.drop}>
              <input type="file" accept="image/*,application/pdf" onChange={(e) => void subir(e.target.files?.[0])} />
              <span>
                <b>{t.subir}</b>
                <br />
                <span className={s.small}>{t.max(MAX_MB)}</span>
              </span>
            </label>
            <p className={s.small} aria-live="polite">
              {estado}
            </p>
            {vista && (
              <div className={`${f.preview} ${cargando ? f.scan : ""}`}>
                {vista.tipo === "pdf" ? (
                  <object data={vista.url} type="application/pdf" aria-label={vista.nombre}>
                    <p className={s.small}>{t.sinVista} {vista.nombre}</p>
                  </object>
                ) : (
                  <img src={vista.url} alt={`${t.alt} ${vista.nombre}`} />
                )}
              </div>
            )}
            <div className={s.btnRow}>
              {FACTURAS_EJEMPLO.map((x, i) => (
                <a key={x.archivo} className={s.chip} href={`/automatizaciones/facturas/${x.archivo}`} download>
                  {t.descargarEj} {i + 1}
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className={s.frame} aria-label={t.hojaAria}>
          <div className={s.bar}>
            <b>{t.hoja} · {filas.length} {filas.length === 1 ? t.una : t.varias}</b>
            <button type="button" className={`${s.iconBtn} ${s.send}`} style={{ minHeight: 38 }} onClick={descargar} disabled={!filas.length}>
              {t.csv}
            </button>
          </div>
          {filas.length === 0 ? (
            <p className={`${s.pad} ${s.small}`}>{t.empezar}</p>
          ) : (
            <div className={s.tableWrap}>
              <table className={`${s.table} ${s.cards} ${f.sheet}`}>
                <thead>
                  <tr>
                    {COLS.map((c) => (
                      <th key={c.k} scope="col" style={{ minWidth: c.w }}>
                        {c.t}
                      </th>
                    ))}
                    <th scope="col">
                      <span className="sr-only">{t.quitar}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map((fila, i) => {
                    const avisos = comprobar(fila, lang);
                    const mal = new Set(avisos.map((a) => a.campo));
                    return (
                      <tr key={fila.archivo}>
                        {COLS.map((c) => (
                          <td key={c.k} data-label={c.t}>
                            {c.k === "impuesto" ? (
                              <select aria-label={`${c.t}, ${fila.archivo}`} value={fila.impuesto} onChange={(e) => editar(i, "impuesto", e.target.value)}>
                                <option>IGIC</option>
                                <option>IVA</option>
                              </select>
                            ) : (
                              <input
                                aria-label={`${c.t}, ${fila.archivo}`}
                                aria-invalid={mal.has(c.k)}
                                className={mal.has(c.k) ? s.bad : undefined}
                                type={c.k === "fecha" ? "date" : "text"}
                                {...(c.num
                                  ? { inputMode: "decimal" as const, defaultValue: String(fila[c.k]).replace(".", ","), onBlur: (e: React.FocusEvent<HTMLInputElement>) => editar(i, c.k, e.target.value) }
                                  : { value: String(fila[c.k]), onChange: (e: React.ChangeEvent<HTMLInputElement>) => editar(i, c.k, e.target.value) })}
                              />
                            )}
                          </td>
                        ))}
                        <td data-label="">
                          <button type="button" className={s.chip} onClick={() => setFilas((l) => l.filter((_, j) => j !== i))} aria-label={`${t.quitar} ${fila.archivo}`}>
                            × <span className={f.quitar}>{t.quitar}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {filas.some((x) => comprobar(x, lang).length) && (
            <ul className={`${s.pad} ${f.warn}`}>
              {filas.flatMap((x) => comprobar(x, lang).map((a) => <li key={x.archivo + a.campo}>{`${x.proveedor || x.archivo}: ${a.texto}`}</li>))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
