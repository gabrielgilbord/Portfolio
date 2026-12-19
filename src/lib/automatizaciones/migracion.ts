/**
 * Demo 8 · De Excel a un programa de facturación.
 * Mapeo de columnas, normalización (fechas, importes, NIF), validación e informe. Funciones puras.
 */
import { normalizar } from "./texto";
import { validarDoc } from "./nif";
import type { Tabla } from "./hoja";

export type Idioma = "es" | "en";
export type Campo = "numero" | "fecha" | "cliente" | "nif" | "concepto" | "base" | "impuesto" | "tipo" | "cuota" | "total";
export const CAMPOS: Campo[] = ["numero", "fecha", "cliente", "nif", "concepto", "base", "impuesto", "tipo", "cuota", "total"];
export const OBLIGATORIOS: Campo[] = ["numero", "fecha", "cliente", "base"];

export const NOMBRE_CAMPO: Record<Campo, Record<Idioma, string>> = {
  numero: { es: "Número", en: "Invoice no." },
  fecha: { es: "Fecha", en: "Date" },
  cliente: { es: "Cliente", en: "Customer" },
  nif: { es: "NIF/CIF/NIE", en: "Tax ID (NIF)" },
  concepto: { es: "Concepto", en: "Description" },
  base: { es: "Base imponible", en: "Net amount" },
  impuesto: { es: "Impuesto (IGIC/IVA)", en: "Tax (IGIC/VAT)" },
  tipo: { es: "Tipo %", en: "Rate %" },
  cuota: { es: "Cuota", en: "Tax amount" },
  total: { es: "Total", en: "Total" },
};

/* ---------------------------------------------------------------- mapeo */

const SINONIMOS: Record<Campo, string[]> = {
  numero: ["n fra", "fra", "no fra", "num fra", "inv", "inv no", "n factura", "no factura", "num factura", "numero factura", "numero", "num", "n", "factura", "invoice", "invoice no", "invoice number", "invoice num", "no", "number", "ref", "referencia"],
  fecha: ["issued", "fecha", "fecha factura", "fecha emision", "f emision", "emision", "date", "invoice date", "issue date", "dia"],
  cliente: ["cliente", "nombre cliente", "nombre", "razon social", "cliente nombre", "customer", "client", "customer name", "name", "bill to"],
  nif: ["nif", "cif", "dni", "nie", "nif cif", "cif nif", "nif cliente", "documento", "tax id", "vat id", "vat number", "id fiscal", "tax number"],
  concepto: ["concepto", "descripcion", "detalle", "description", "item", "details", "servicio", "trabajo"],
  base: ["base", "base imponible", "importe", "neto", "importe neto", "subtotal", "net", "net amount", "amount", "base amount"],
  impuesto: ["impuesto", "tipo impuesto", "tax type", "igic iva", "iva igic", "regimen"],
  tipo: ["tipo", "tipo %", "%", "porcentaje", "tipo impositivo", "tax rate", "rate", "vat rate", "iva %", "igic %", "% iva", "% igic"],
  cuota: ["cuota", "cuota iva", "cuota igic", "igic", "iva", "importe impuesto", "importe iva", "importe igic", "tax amount", "tax", "vat", "vat amount"],
  total: ["total", "total factura", "importe total", "total amount", "grand total", "total eur", "total €", "a pagar"],
};

const norm = (s: string) => normalizar(s.replace(/[º°ª#./\\]/g, " ").replace(/_/g, " ")).replace(/\s+/g, " ").trim();

function puntuar(cabecera: string, campo: Campo): number {
  const c = norm(cabecera);
  if (!c) return 0;
  let mejor = 0;
  for (const s of SINONIMOS[campo]) {
    if (c === s) mejor = Math.max(mejor, 100 + s.length);
    else if (s.length >= 3 && (c.startsWith(`${s} `) || c.endsWith(` ${s}`) || c.includes(` ${s} `))) mejor = Math.max(mejor, 50 + s.length);
  }
  return mejor;
}

export type Mapeo = Partial<Record<Campo, number>>;

/** Propone qué columna corresponde a cada campo. Cada columna se usa una vez, empezando por las coincidencias más claras. */
export function proponerMapeo(cabeceras: string[]): Mapeo {
  const pares: { campo: Campo; col: number; p: number }[] = [];
  cabeceras.forEach((h, col) => CAMPOS.forEach((campo) => {
    const p = puntuar(h, campo);
    if (p > 0) pares.push({ campo, col, p });
  }));
  pares.sort((a, b) => b.p - a.p);
  const m: Mapeo = {};
  const usadas = new Set<number>();
  for (const { campo, col } of pares) {
    if (m[campo] !== undefined || usadas.has(col)) continue;
    m[campo] = col;
    usadas.add(col);
  }
  return m;
}

/* ---------------------------------------------------------------- normalización */

/** «1.234,56», «1,234.56», «1234,5», «1.234», «€ 12», «12,00 €» → número. `null` si no se entiende. */
export function parsearImporte(v: string): number | null {
  let s = v.trim().replace(/[€$£\s]|EUR/gi, "");
  if (!s) return null;
  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  if (s.startsWith("-")) {
    neg = !neg;
    s = s.slice(1);
  }
  const coma = s.lastIndexOf(",");
  const punto = s.lastIndexOf(".");
  if (coma >= 0 && punto >= 0) s = coma > punto ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (coma >= 0) s = /,\d{3}$/.test(s) && s.split(",").length > 2 ? s.replace(/,/g, "") : s.replace(/\./g, "").replace(",", ".");
  else if (punto >= 0 && (/^\d{1,3}(\.\d{3})+$/.test(s))) s = s.replace(/\./g, "");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Math.round(Number(s) * 100) / 100;
  return neg ? -n : n;
}

const MESES: Record<string, number> = {
  ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, dec: 12,
};

const iso = (y: number, m: number, d: number) => {
  if (y < 100) y += 2000;
  const f = new Date(Date.UTC(y, m - 1, d));
  if (f.getUTCFullYear() !== y || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d || y < 1990 || y > 2100) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

/**
 * Fechas en varios formatos → «AAAA-MM-DD». Día y mes se leen al estilo español (dd/mm);
 * si el segundo número pasa de 12, se entiende que viene al estilo estadounidense (mm/dd).
 * Acepta también el número de serie de Excel.
 */
export function parsearFecha(v: string): string | null {
  const s = v.trim().toLowerCase();
  if (!s) return null;
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ t].*)?$/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (m) {
    const a = +m[1];
    const b = +m[2];
    return b > 12 && a <= 12 ? iso(+m[3], a, b) : iso(+m[3], b, a);
  }
  m = s.match(/^(\d{1,2})(?:\s+de)?[\s-]+([a-záé]{3})[a-záé]*\.?(?:\s+de)?[\s-]+(\d{2,4})$/);
  if (m && MESES[normalizar(m[2])]) return iso(+m[3], MESES[normalizar(m[2])], +m[1]);
  m = s.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m && MESES[m[1]]) return iso(+m[3], MESES[m[1]], +m[2]);
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const serie = Math.floor(Number(s));
    if (serie > 30000 && serie < 80000) {
      const d = new Date(Date.UTC(1899, 11, 30) + serie * 86_400_000);
      return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    }
  }
  return null;
}

const TIPOS_IGIC = [0, 3, 5, 7, 9.5, 15, 20];
const TIPOS_IVA = [0, 4, 5, 10, 21];

export function parsearTipo(v: string): number | null {
  const n = parsearImporte(v.replace("%", ""));
  if (n === null) return null;
  return n > 0 && n < 1 ? Math.round(n * 10000) / 100 : n;
}

export function parsearImpuesto(v: string): "IGIC" | "IVA" | null {
  const n = normalizar(v);
  if (n.includes("igic")) return "IGIC";
  if (n.includes("iva") || n.includes("vat")) return "IVA";
  return null;
}

/** Si no viene el impuesto, se deduce del tipo cuando no hay duda. */
export function deducirImpuesto(tipo: number | null): "IGIC" | "IVA" | null {
  if (tipo === null) return null;
  const igic = TIPOS_IGIC.includes(tipo);
  const iva = TIPOS_IVA.includes(tipo);
  return igic && !iva ? "IGIC" : iva && !igic ? "IVA" : null;
}

/* ---------------------------------------------------------------- validación */

export type Nivel = "error" | "aviso";
export type Codigo =
  | "sin-numero" | "fecha" | "sin-base" | "sin-cliente" | "nif-formato" | "nif-control" | "sin-nif" | "total" | "cuota"
  | "numero-repetido" | "salto" | "impuesto" | "nif-varios-nombres" | "nombre-varios-nif";
export type Problema = { nivel: Nivel; campo: Campo; codigo: Codigo; extra?: string };

export type Factura = {
  fila: number; // fila del archivo original (1 = cabecera)
  numero: string;
  fecha: string | null;
  cliente: string;
  nif: string;
  concepto: string;
  base: number | null;
  impuesto: "IGIC" | "IVA" | null;
  tipo: number | null;
  cuota: number | null;
  total: number | null;
  problemas: Problema[];
};

export type Cliente = { nombre: string; nif: string; tipoDoc: string };

export type Resultado = {
  facturas: Factura[];
  clientes: Cliente[];
  resumen: { leidas: number; duplicadas: number; correctas: number; conAvisos: number; conErrores: number };
};

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** «180.00» → «180,00» en los textos en español. */
const coma = (x?: string) => (x ?? "").replace(/(\d)\.(\d)/g, "$1,$2");

const TEXTOS: Record<Codigo, Record<Idioma, (x?: string) => string>> = {
  "sin-numero": { es: () => "Falta el número de factura", en: () => "Missing invoice number" },
  fecha: { es: (x) => `Fecha que no se entiende: «${x}»`, en: (x) => `Date not recognised: “${x}”` },
  "sin-base": { es: () => "Falta la base imponible o no es un número", en: () => "Net amount missing or not a number" },
  "sin-cliente": { es: () => "Falta el cliente", en: () => "Missing customer" },
  "nif-formato": { es: (x) => `NIF con formato inválido: «${x}»`, en: (x) => `Invalid tax ID format: “${x}”` },
  "nif-control": { es: (x) => `NIF con letra o dígito de control incorrecto: ${x}`, en: (x) => `Tax ID with a wrong check character: ${x}` },
  "sin-nif": { es: () => "Sin NIF del cliente", en: () => "No customer tax ID" },
  total: { es: (x) => `El total no cuadra con base + impuesto (${coma(x)})`, en: (x) => `Total doesn't match net + tax (${x})` },
  cuota: { es: (x) => `La cuota no cuadra con base × tipo (${coma(x)})`, en: (x) => `Tax amount doesn't match net × rate (${x})` },
  "numero-repetido": { es: (x) => `Número repetido en otra factura distinta (fila ${x})`, en: (x) => `Number reused by a different invoice (row ${x})` },
  salto: { es: (x) => `Salto en la numeración: falta ${x}`, en: (x) => `Gap in numbering: ${x} is missing` },
  impuesto: { es: () => "No se sabe si es IGIC o IVA", en: () => "Can't tell whether it's IGIC or VAT" },
  "nif-varios-nombres": { es: (x) => `Este NIF aparece también como «${x}»`, en: (x) => `This tax ID also appears as “${x}”` },
  "nombre-varios-nif": { es: (x) => `Este cliente aparece también con NIF ${x}`, en: (x) => `This customer also appears with tax ID ${x}` },
};

export const textoProblema = (p: Problema, lang: Idioma) => TEXTOS[p.codigo][lang](p.extra);

/** Separa «F2026-0012» en serie «F2026-» y número 12. */
export function serieYNumero(n: string): { serie: string; num: number; ancho: number } | null {
  const m = n.trim().match(/^(.*?)(\d+)$/);
  return m ? { serie: m[1].toUpperCase(), num: Number(m[2]), ancho: m[2].length } : null;
}

const fmt = (n: number) => n.toFixed(2);

/** Procesa la tabla con el mapeo elegido: normaliza, quita duplicados exactos y valida. */
export function procesar(tabla: Tabla, mapeo: Mapeo): Resultado {
  const val = (fila: string[], c: Campo) => (mapeo[c] !== undefined ? (fila[mapeo[c]!] ?? "").trim() : "");
  const util = (f: string[]) => f.filter((c) => c.trim()).length >= 2;
  const vistas = new Set<string>();
  let duplicadas = 0;
  const facturas: Factura[] = [];

  tabla.filas.forEach((fila, i) => {
    if (!util(fila)) return; // filas vacías o notas sueltas («Datos ficticios», totales al pie…)
    const numero = val(fila, "numero").replace(/\s+/g, "");
    const fechaTxt = val(fila, "fecha");
    const fecha = parsearFecha(fechaTxt);
    const nifTxt = val(fila, "nif");
    const doc = nifTxt ? validarDoc(nifTxt) : null;
    const base = parsearImporte(val(fila, "base"));
    let tipo = parsearTipo(val(fila, "tipo"));
    let cuota = parsearImporte(val(fila, "cuota"));
    let total = parsearImporte(val(fila, "total"));
    if (tipo === null && base && cuota !== null) {
      const t = r2((cuota / base) * 100);
      tipo = [...TIPOS_IGIC, ...TIPOS_IVA].find((x) => Math.abs(x - t) < 0.06) ?? t;
    }
    if (cuota === null && base !== null && tipo !== null) cuota = r2((base * tipo) / 100);
    if (total === null && base !== null && cuota !== null) total = r2(base + cuota);
    const impuesto = parsearImpuesto(val(fila, "impuesto")) ?? deducirImpuesto(tipo);
    const f: Factura = {
      fila: i + 2,
      numero,
      fecha,
      cliente: val(fila, "cliente").replace(/\s+/g, " "),
      nif: doc ? doc.normalizado : "",
      concepto: val(fila, "concepto"),
      base,
      impuesto,
      tipo,
      cuota,
      total,
      problemas: [],
    };
    const clave = JSON.stringify([f.numero.toUpperCase(), f.fecha, normalizar(f.cliente), f.nif, f.base, f.total]);
    if (vistas.has(clave)) {
      duplicadas++;
      return;
    }
    vistas.add(clave);

    const p = f.problemas;
    if (!f.numero) p.push({ nivel: "error", campo: "numero", codigo: "sin-numero" });
    if (!f.fecha) p.push({ nivel: "error", campo: "fecha", codigo: "fecha", extra: fechaTxt || "—" });
    if (!f.cliente) p.push({ nivel: "aviso", campo: "cliente", codigo: "sin-cliente" });
    if (f.base === null) p.push({ nivel: "error", campo: "base", codigo: "sin-base" });
    if (!doc) p.push({ nivel: "aviso", campo: "nif", codigo: "sin-nif" });
    else if (doc.motivo === "formato") p.push({ nivel: "error", campo: "nif", codigo: "nif-formato", extra: nifTxt });
    else if (doc.motivo === "control") p.push({ nivel: "error", campo: "nif", codigo: "nif-control", extra: doc.normalizado });
    if (f.base !== null && f.cuota !== null && f.total !== null && Math.abs(r2(f.base + f.cuota) - f.total) > 0.02)
      p.push({ nivel: "error", campo: "total", codigo: "total", extra: `${fmt(f.base)} + ${fmt(f.cuota)} = ${fmt(r2(f.base + f.cuota))} ≠ ${fmt(f.total)}` });
    if (f.base !== null && f.tipo !== null && f.cuota !== null && Math.abs(r2((f.base * f.tipo) / 100) - f.cuota) > 0.02)
      p.push({ nivel: "aviso", campo: "cuota", codigo: "cuota", extra: `${fmt(f.base)} × ${f.tipo}% = ${fmt(r2((f.base * f.tipo) / 100))}` });
    if (!f.impuesto && f.tipo !== 0) p.push({ nivel: "aviso", campo: "impuesto", codigo: "impuesto" });
    facturas.push(f);
  });

  // Numeración: repeticiones y saltos por serie
  const porNumero = new Map<string, Factura>();
  for (const f of facturas) {
    if (!f.numero) continue;
    const k = f.numero.toUpperCase();
    const otra = porNumero.get(k);
    if (otra) f.problemas.push({ nivel: "error", campo: "numero", codigo: "numero-repetido", extra: String(otra.fila) });
    else porNumero.set(k, f);
  }
  const series = new Map<string, { f: Factura; num: number; ancho: number }[]>();
  for (const f of porNumero.values()) {
    const sn = serieYNumero(f.numero);
    if (!sn) continue;
    series.set(sn.serie, [...(series.get(sn.serie) ?? []), { f, num: sn.num, ancho: sn.ancho }]);
  }
  for (const [serie, lista] of series) {
    lista.sort((a, b) => a.num - b.num);
    for (let j = 1; j < lista.length; j++) {
      const hueco = lista[j].num - lista[j - 1].num;
      if (hueco > 1) {
        const falta = (n: number) => `${serie}${String(n).padStart(lista[j].ancho, "0")}`;
        const extra = hueco === 2 ? falta(lista[j - 1].num + 1) : `${falta(lista[j - 1].num + 1)}…${falta(lista[j].num - 1)}`;
        lista[j].f.problemas.push({ nivel: "aviso", campo: "numero", codigo: "salto", extra });
      }
    }
  }

  // Clientes: mismo NIF con nombres distintos o mismo nombre con NIF distintos
  const nombresPorNif = new Map<string, Set<string>>();
  const nifsPorNombre = new Map<string, Set<string>>();
  const nombreOriginal = new Map<string, string>();
  // Solo se comparan NIF válidos: los inválidos ya tienen su propio error.
  const nifValido = (n: string) => Boolean(n) && validarDoc(n).valido;
  for (const f of facturas) {
    if (!f.cliente) continue;
    const nn = normalizar(f.cliente);
    nombreOriginal.set(nn, nombreOriginal.get(nn) ?? f.cliente);
    if (nifValido(f.nif)) nombresPorNif.set(f.nif, (nombresPorNif.get(f.nif) ?? new Set()).add(nn));
    if (nifValido(f.nif)) nifsPorNombre.set(nn, (nifsPorNombre.get(nn) ?? new Set()).add(f.nif));
  }
  for (const f of facturas) {
    if (!f.cliente || !nifValido(f.nif)) continue;
    const nn = normalizar(f.cliente);
    const otrosNombres = [...(nombresPorNif.get(f.nif) ?? [])].filter((x) => x !== nn);
    if (otrosNombres.length) f.problemas.push({ nivel: "aviso", campo: "cliente", codigo: "nif-varios-nombres", extra: nombreOriginal.get(otrosNombres[0]) });
    const otrosNifs = [...(nifsPorNombre.get(nn) ?? [])].filter((x) => x !== f.nif);
    if (otrosNifs.length) f.problemas.push({ nivel: "aviso", campo: "nif", codigo: "nombre-varios-nif", extra: otrosNifs[0] });
  }

  const clientes = new Map<string, Cliente>();
  for (const f of facturas) {
    if (!f.cliente && !f.nif) continue;
    const doc = f.nif ? validarDoc(f.nif) : null;
    const k = doc?.valido ? f.nif : `nombre:${normalizar(f.cliente)}`;
    if (!clientes.has(k)) clientes.set(k, { nombre: f.cliente, nif: f.nif, tipoDoc: doc?.valido ? doc.tipo ?? "" : "" });
  }

  const conErrores = facturas.filter((f) => f.problemas.some((p) => p.nivel === "error")).length;
  const conAvisos = facturas.filter((f) => f.problemas.length && !f.problemas.some((p) => p.nivel === "error")).length;
  return {
    facturas,
    clientes: [...clientes.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    resumen: { leidas: tabla.filas.filter(util).length, duplicadas, correctas: facturas.length - conErrores - conAvisos, conAvisos, conErrores },
  };
}

/* ---------------------------------------------------------------- exportación */

const csvCelda = (v: string, sep: string) => {
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return s.includes(sep) || /["\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Formato del CSV: en español «;» y coma decimal (lo habitual en Excel en España); en inglés «,» y punto. */
const formato = (lang: Idioma) => (lang === "es" ? { sep: ";", num: (n: number | null) => (n === null ? "" : n.toFixed(2).replace(".", ",")) } : { sep: ",", num: (n: number | null) => (n === null ? "" : n.toFixed(2)) });

export function csvClientes(r: Resultado, lang: Idioma): string {
  const { sep } = formato(lang);
  const cab = lang === "es" ? ["Nombre", "NIF", "Tipo de documento"] : ["Name", "Tax ID", "ID type"];
  const filas = r.clientes.map((c) => [c.nombre, c.nif, c.tipoDoc].map((v) => csvCelda(v, sep)).join(sep));
  return `\uFEFF${[cab.join(sep), ...filas].join("\r\n")}\r\n`;
}

export function csvFacturas(r: Resultado, lang: Idioma): string {
  const { sep, num } = formato(lang);
  const cab = lang === "es"
    ? ["Número", "Fecha", "Cliente", "NIF", "Concepto", "Base imponible", "Impuesto", "Tipo %", "Cuota", "Total", "Revisión"]
    : ["Invoice no.", "Date", "Customer", "Tax ID", "Description", "Net amount", "Tax", "Rate %", "Tax amount", "Total", "Review"];
  const estado = (f: Factura) => (f.problemas.some((p) => p.nivel === "error") ? "ERROR" : f.problemas.length ? (lang === "es" ? "AVISO" : "WARNING") : "OK");
  const filas = r.facturas.map((f) =>
    [f.numero, f.fecha ?? "", f.cliente, f.nif, f.concepto, num(f.base), f.impuesto ?? "", f.tipo === null ? "" : String(f.tipo).replace(".", lang === "es" ? "," : "."), num(f.cuota), num(f.total), estado(f)]
      .map((v) => csvCelda(v, sep))
      .join(sep),
  );
  return `\uFEFF${[cab.join(sep), ...filas].join("\r\n")}\r\n`;
}
