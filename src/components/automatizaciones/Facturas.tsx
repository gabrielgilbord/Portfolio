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

const COLS: { k: keyof FilaFactura; t: string; num?: boolean; w?: string }[] = [
  { k: "proveedor", t: "Proveedor", w: "220px" },
  { k: "nif", t: "NIF", w: "110px" },
  { k: "numero", t: "Número", w: "120px" },
  { k: "fecha", t: "Fecha", w: "140px" },
  { k: "base", t: "Base", num: true, w: "100px" },
  { k: "impuesto", t: "Imp.", w: "86px" },
  { k: "tipo", t: "%", num: true, w: "66px" },
  { k: "cuota", t: "Cuota", num: true, w: "96px" },
  { k: "total", t: "Total", num: true, w: "104px" },
];

export default function Facturas(_props: { lang: Lang }) {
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
    setEstado("Leyendo la factura…");
    // En modo demo los datos ya vienen extraídos; la pausa solo imita el proceso.
    setTimeout(() => {
      anadir({ ...fila });
      setCargando(false);
      setEstado(`Extraída: ${fila.proveedor} (datos ya preparados en la demo).`);
    }, 650);
  };

  const subir = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) {
      setEstado(`El archivo pesa más de ${MAX_MB} MB.`);
      return;
    }
    const esPdf = file.type === "application/pdf";
    if (!esPdf && !file.type.startsWith("image/")) {
      setEstado("Sube una imagen o un PDF.");
      return;
    }
    const url = URL.createObjectURL(file);
    urls.current.push(url);
    setVista({ nombre: file.name, url, tipo: esPdf ? "pdf" : "imagen" });

    const ejemplo = FACTURAS_EJEMPLO.find((x) => x.archivo === file.name);
    if (ejemplo) {
      anadir({ ...ejemplo });
      setEstado("Es una de las facturas de ejemplo: datos ya preparados en la demo.");
      return;
    }
    if (!ENDPOINT) {
      anadir(filaVacia(file.name));
      setEstado("Modo demo: sin clave no se extraen facturas propias. Te dejo una fila vacía para que veas cómo se rellena y se comprueba. El archivo no sale de tu navegador.");
      return;
    }
    setCargando(true);
    setEstado("Enviando al extractor…");
    try {
      const r = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ nombre: file.name, tipo: file.type, datos: await leerBase64(file) }),
      });
      const fila = validarFactura(await r.json(), file.name);
      if (!r.ok || !fila) throw new Error("respuesta no válida");
      anadir(fila);
      setEstado("Extraída con el modelo. Revisa los campos marcados en rojo.");
    } catch {
      anadir(filaVacia(file.name));
      setEstado("No se pudo extraer: te dejo la fila vacía para rellenarla a mano.");
    } finally {
      setCargando(false);
    }
  };

  const editar = (i: number, k: keyof FilaFactura, v: string) =>
    setFilas((l) => l.map((x, j) => (j === i ? { ...x, [k]: COLS.find((c) => c.k === k)?.num ? aNumero(v) : v } : x)));

  const descargar = () => {
    const blob = new Blob([aCSV(filas)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "facturas-proveedores.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className={s.demo}>
      <p className={s.notice}>No subas facturas reales con datos personales. Usa las de ejemplo (empresas y NIF inventados). Lo que subas se queda en tu navegador.</p>
      <div className={s.split}>
        <section className={s.frame} aria-label="Factura">
          <div className={s.bar}>
            <b>Factura</b>
            <span className={s.mode}>{ENDPOINT ? "Visión con esquema" : "Datos de ejemplo"}</span>
          </div>
          <div className={`${s.pad} ${s.demo}`}>
            <div className={f.samples}>
              {FACTURAS_EJEMPLO.map((x, i) => (
                <button key={x.archivo} type="button" className={f.sample} onClick={() => usarEjemplo(i)} aria-label={`Usar la factura de ejemplo de ${x.proveedor}`}>
                  <img src={`/automatizaciones/facturas/${x.archivo}`} alt="" width={595} height={842} loading="lazy" />
                  <span>Ejemplo {i + 1}</span>
                </button>
              ))}
            </div>
            <label className={f.drop}>
              <input type="file" accept="image/*,application/pdf" onChange={(e) => void subir(e.target.files?.[0])} />
              <span>
                <b>O sube una imagen o PDF</b>
                <br />
                <span className={s.small}>Máx. {MAX_MB} MB · puedes descargar un ejemplo y subirlo</span>
              </span>
            </label>
            <p className={s.small} aria-live="polite">
              {estado}
            </p>
            {vista && (
              <div className={`${f.preview} ${cargando ? f.scan : ""}`}>
                {vista.tipo === "pdf" ? (
                  <object data={vista.url} type="application/pdf" aria-label={vista.nombre}>
                    <p className={s.small}>Vista previa de PDF no disponible: {vista.nombre}</p>
                  </object>
                ) : (
                  <img src={vista.url} alt={`Factura: ${vista.nombre}`} />
                )}
              </div>
            )}
            <div className={s.btnRow}>
              {FACTURAS_EJEMPLO.map((x, i) => (
                <a key={x.archivo} className={s.chip} href={`/automatizaciones/facturas/${x.archivo}`} download>
                  Descargar ejemplo {i + 1}
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className={s.frame} aria-label="Hoja de facturas">
          <div className={s.bar}>
            <b>Hoja · {filas.length} {filas.length === 1 ? "factura" : "facturas"}</b>
            <button type="button" className={`${s.iconBtn} ${s.send}`} style={{ minHeight: 38 }} onClick={descargar} disabled={!filas.length}>
              Descargar CSV
            </button>
          </div>
          {filas.length === 0 ? (
            <p className={`${s.pad} ${s.small}`}>Elige una factura de ejemplo para empezar.</p>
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
                      <span className="sr-only">Quitar</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map((fila, i) => {
                    const avisos = comprobar(fila);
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
                          <button type="button" className={s.chip} onClick={() => setFilas((l) => l.filter((_, j) => j !== i))} aria-label={`Quitar ${fila.archivo}`}>
                            × <span className={f.quitar}>Quitar</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {filas.some((x) => comprobar(x).length) && (
            <ul className={`${s.pad} ${f.warn}`}>
              {filas.flatMap((x) => comprobar(x).map((a) => <li key={x.archivo + a.campo}>{`${x.proveedor || x.archivo}: ${a.texto}`}</li>))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
