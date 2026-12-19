/**
 * POST /api/facturas — Demo 4 con un modelo con visión.
 * Recibe { nombre, tipo, datos (base64) } y devuelve los campos validados con `validarFactura`.
 * No guarda la factura: se procesa en memoria y se descarta.
 *
 * Estado: preparado, NO desplegado ni probado con una clave real.
 */
import { ESQUEMA_FACTURA, validarFactura } from "../../src/lib/automatizaciones/facturas";
import { ErrorConfig, json, llamarLLM, cors, type Contenido } from "./_llm";

const MAX_BYTES = 4 * 1024 * 1024;
const TIPOS = ["image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf"];

const SISTEMA = `Extraes datos de facturas de proveedores españoles (también de Canarias, con IGIC).
Devuelve: proveedor (emisor, no el cliente), NIF del proveedor, número de factura, fecha en formato AAAA-MM-DD,
base imponible, impuesto ("IGIC" o "IVA"), tipo en %, cuota y total, como números con punto decimal.
Si un dato no aparece, deja el texto vacío o pon 0. No inventes nada.`;

export function OPTIONS(req: Request) {
  return new Response(null, { status: 204, headers: cors(req) });
}

export async function POST(req: Request) {
  let nombre = "factura";
  let contenido: Contenido;
  try {
    const b = (await req.json()) as { nombre?: unknown; tipo?: unknown; datos?: unknown };
    if (typeof b.tipo !== "string" || !TIPOS.includes(b.tipo) || typeof b.datos !== "string") throw new Error();
    if ((b.datos.length * 3) / 4 > MAX_BYTES) return json(req, { error: "Archivo demasiado grande" }, 413);
    nombre = typeof b.nombre === "string" ? b.nombre.slice(0, 120) : nombre;
    contenido = b.tipo === "application/pdf" ? { tipo: "pdf", base64: b.datos } : { tipo: "imagen", mime: b.tipo, base64: b.datos };
  } catch {
    return json(req, { error: "Petición no válida" }, 400);
  }

  try {
    const salida = await llamarLLM({
      sistema: SISTEMA,
      salida: { nombre: "factura", esquema: ESQUEMA_FACTURA },
      mensajes: [{ rol: "user", contenido: [contenido, { tipo: "texto", texto: "Extrae los datos de esta factura." }] }],
      maxTokens: 500,
    });
    const fila = validarFactura(salida, nombre);
    if (!fila) return json(req, { error: "El modelo no devolvió datos válidos" }, 422);
    const { archivo: _archivo, ...campos } = fila;
    return json(req, campos);
  } catch (e) {
    if (e instanceof ErrorConfig) return json(req, { error: "Extracción no configurada" }, 503);
    return json(req, { error: "No se pudo leer la factura" }, 502);
  }
}
