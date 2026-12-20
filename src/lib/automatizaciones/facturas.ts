import { celdaSegura } from "./texto";
/**
 * Demo 4 · Facturas de proveedores a una hoja.
 * Datos de las facturas de ejemplo (ficticias), comprobaciones y exportación a CSV.
 */

export type Impuesto = "IGIC" | "IVA";

export type FilaFactura = {
  archivo: string;
  proveedor: string;
  nif: string;
  numero: string;
  fecha: string; // AAAA-MM-DD
  base: number;
  impuesto: Impuesto;
  tipo: number; // %
  cuota: number;
  total: number;
};

/** Facturas ficticias incluidas en la demo. Los NIF son de ejemplo y no corresponden a nadie. */
export const FACTURAS_EJEMPLO: FilaFactura[] = [
  { archivo: "factura-ejemplo-1.svg", proveedor: "Suministros Ficticios del Atlántico S.L.", nif: "B00000001", numero: "FA-2026/0412", fecha: "2026-12-02", base: 503.4, impuesto: "IGIC", tipo: 7, cuota: 35.24, total: 538.64 },
  { archivo: "factura-ejemplo-2.svg", proveedor: "Material Eléctrico Demo S.L.", nif: "B00000002", numero: "2026-1187", fecha: "2026-12-09", base: 928, impuesto: "IGIC", tipo: 7, cuota: 64.96, total: 992.96 },
  { archivo: "factura-ejemplo-3.svg", proveedor: "Distribuciones Ejemplo Península S.A.", nif: "A00000003", numero: "F26-00981", fecha: "2026-12-15", base: 212.5, impuesto: "IVA", tipo: 21, cuota: 44.63, total: 257.13 },
];

/** Líneas de cada factura de ejemplo (para dibujarlas). Su suma es la base de la factura. */
export const LINEAS_EJEMPLO: Record<string, { concepto: string; cantidad: number; precio: number }[]> = {
  "factura-ejemplo-1.svg": [
    { concepto: "Tubo multicapa 20 mm (rollo 100 m)", cantidad: 1, precio: 168.9 },
    { concepto: "Codo press 20 mm", cantidad: 40, precio: 3.25 },
    { concepto: "Llave de paso 3/4\"", cantidad: 6, precio: 14.5 },
    { concepto: "Sifón botella cromado", cantidad: 5, precio: 23.5 },
  ],
  "factura-ejemplo-2.svg": [
    { concepto: "Cable 2,5 mm² (rollo 100 m)", cantidad: 8, precio: 62 },
    { concepto: "Diferencial 40 A 30 mA", cantidad: 4, precio: 58 },
    { concepto: "Magnetotérmico 16 A", cantidad: 20, precio: 7.4 },
    { concepto: "Caja de empalme estanca", cantidad: 16, precio: 3.25 },
  ],
  "factura-ejemplo-3.svg": [
    { concepto: "Termo eléctrico 80 L", cantidad: 1, precio: 189 },
    { concepto: "Kit de conexión flexible", cantidad: 2, precio: 11.75 },
  ],
};

export const redondear = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export type Aviso = { campo: keyof FilaFactura; texto: string };

/** Comprueba que cuadren base, tipo, cuota y total, y que no falten campos. */
export function comprobar(f: FilaFactura, lang: "es" | "en" = "es"): Aviso[] {
  const en = lang === "en";
  const eur = (n: number) => (en ? `€${n.toFixed(2)}` : `${n.toFixed(2).replace(".", ",")} €`);
  const a: Aviso[] = [];
  if (!f.proveedor.trim()) a.push({ campo: "proveedor", texto: en ? "Supplier is missing" : "Falta el proveedor" });
  if (!f.numero.trim()) a.push({ campo: "numero", texto: en ? "Invoice number is missing" : "Falta el número de factura" });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.fecha)) a.push({ campo: "fecha", texto: en ? "Date must be YYYY-MM-DD" : "Fecha con formato AAAA-MM-DD" });
  if (f.nif && !/^[A-Z0-9]\d{7}[A-Z0-9]$/i.test(f.nif.replace(/[\s-]/g, ""))) a.push({ campo: "nif", texto: en ? "The tax ID (NIF) doesn't look right" : "El NIF no tiene buen formato" });
  const cuota = redondear((f.base * f.tipo) / 100);
  if (Math.abs(cuota - f.cuota) > 0.02) a.push({ campo: "cuota", texto: en ? `Tax amount should be ${eur(cuota)}` : `La cuota debería ser ${eur(cuota)}` });
  const total = redondear(f.base + f.cuota);
  if (Math.abs(total - f.total) > 0.02) a.push({ campo: "total", texto: `${en ? "Net" : "Base"} + ${f.impuesto} = ${eur(total)}` });
  if (f.impuesto === "IGIC" && ![0, 3, 5, 7, 9.5, 15, 20].includes(f.tipo)) a.push({ campo: "tipo", texto: en ? "Unusual IGIC rate" : "Tipo de IGIC poco habitual" });
  if (f.impuesto === "IVA" && ![0, 4, 5, 10, 21].includes(f.tipo)) a.push({ campo: "tipo", texto: en ? "Unusual IVA (VAT) rate" : "Tipo de IVA poco habitual" });
  return a;
}

/** Convierte un texto con coma o punto decimal en número. */
export function aNumero(v: string): number {
  const s = v.trim().replace(/\s|€/g, "");
  const n = s.includes(",") ? Number(s.replace(/\./g, "").replace(",", ".")) : Number(s);
  return Number.isFinite(n) ? n : 0;
}

const COLUMNAS_EN: Record<keyof FilaFactura, string> = {
  archivo: "File", fecha: "Date", proveedor: "Supplier", nif: "Tax ID (NIF)", numero: "Number", base: "Net amount", impuesto: "Tax", tipo: "Rate %", cuota: "Tax amount", total: "Total",
};

const COLUMNAS: [keyof FilaFactura, string][] = [
  ["fecha", "Fecha"],
  ["proveedor", "Proveedor"],
  ["nif", "NIF"],
  ["numero", "Número"],
  ["base", "Base imponible"],
  ["impuesto", "Impuesto"],
  ["tipo", "Tipo %"],
  ["cuota", "Cuota"],
  ["total", "Total"],
];

const celda = (v: string) => (/[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const num = (n: number) => n.toFixed(2).replace(".", ",");

/**
 * CSV pensado para Excel en español: separador «;», coma decimal y BOM UTF-8
 * para que se lean bien las tildes. Las celdas que empiezan por = + - @ se protegen.
 */
export function aCSV(filas: FilaFactura[], lang: "es" | "en" = "es"): string {
  const proteger = celdaSegura;
  const cab = COLUMNAS.map(([k, t]) => (lang === "en" ? COLUMNAS_EN[k] : t)).join(";");
  const cuerpo = filas.map((f) =>
    COLUMNAS.map(([k]) => {
      const v = f[k];
      if (typeof v === "number") return k === "tipo" ? String(v).replace(".", ",") : num(v);
      return celda(proteger(String(v)));
    }).join(";"),
  );
  return `\uFEFF${[cab, ...cuerpo].join("\r\n")}\r\n`;
}

/** Fila vacía para rellenar a mano (factura propia en modo demo). */
export function filaVacia(archivo: string): FilaFactura {
  return { archivo, proveedor: "", nif: "", numero: "", fecha: "", base: 0, impuesto: "IGIC", tipo: 7, cuota: 0, total: 0 };
}

/** Esquema para la extracción con un modelo con visión (ver `integrations/`). */
export const ESQUEMA_FACTURA = {
  type: "object",
  additionalProperties: false,
  required: ["proveedor", "nif", "numero", "fecha", "base", "impuesto", "tipo", "cuota", "total"],
  properties: {
    proveedor: { type: "string" },
    nif: { type: "string" },
    numero: { type: "string" },
    fecha: { type: "string", description: "AAAA-MM-DD" },
    base: { type: "number" },
    impuesto: { type: "string", enum: ["IGIC", "IVA"] },
    tipo: { type: "number" },
    cuota: { type: "number" },
    total: { type: "number" },
  },
} as const;

/** Valida lo que devuelve el modelo y lo convierte en fila. */
export function validarFactura(x: unknown, archivo: string): FilaFactura | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const s = (k: string) => (typeof o[k] === "string" ? (o[k] as string).trim().slice(0, 160) : "");
  const n = (k: string) => (typeof o[k] === "number" && Number.isFinite(o[k]) ? redondear(o[k] as number) : typeof o[k] === "string" ? aNumero(o[k] as string) : NaN);
  const impuesto = o.impuesto === "IVA" ? "IVA" : o.impuesto === "IGIC" ? "IGIC" : null;
  const fila = { archivo, proveedor: s("proveedor"), nif: s("nif"), numero: s("numero"), fecha: s("fecha"), base: n("base"), impuesto, tipo: n("tipo"), cuota: n("cuota"), total: n("total") };
  if (!impuesto || [fila.base, fila.tipo, fila.cuota, fila.total].some((v) => Number.isNaN(v))) return null;
  return { ...fila, impuesto };
}
