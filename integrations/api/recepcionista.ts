/**
 * POST /api/recepcionista — Demo 1 con LLM.
 * Recibe el historial de la conversación y devuelve { respuesta, datos, terminado }.
 * La salida del modelo se valida con el MISMO esquema que usa el modo demo (`validarDatosAviso`).
 * No guarda nada: cada petición trae todo el historial.
 *
 * Estado: preparado, NO desplegado ni probado con una clave real.
 */
import { ESQUEMA_AVISO, NEGOCIO, validarDatosAviso, type Mensaje } from "../../src/lib/automatizaciones/recepcionista";
import { ErrorConfig, json, llamarLLM, cors } from "./_llm";

const SISTEMA = `Eres la recepcionista telefónica de «${NEGOCIO}», un negocio ficticio de instalaciones en Gran Canaria.
El técnico está en una obra. Tu trabajo: tomar nota del aviso con frases cortas y amables, de una en una pregunta.
Datos que necesitas: nombre, teléfono español de 9 cifras, zona o dirección, qué pasa, y prioridad
(«urgente» si es para hoy o hay agua saliendo, sin luz, sin poder entrar…; «esta-semana» si puede esperar; «presupuesto» si pide precio o una instalación nueva).
Oficio: fontaneria, electricidad, climatizacion, cerrajeria u otro.
Si huele a gas, hay humo o fuego: antes que nada di que salga de la vivienda y llame al 112.
Nunca des precios ni prometas horas concretas. No pidas datos de salud ni otros datos que no estén en la lista.
Cuando tengas todo, resume los datos y pide confirmación. Solo pon "terminado": true cuando el cliente haya confirmado.
Responde siempre con la herramienta, en español de España.`;

const SALIDA = {
  type: "object",
  required: ["respuesta", "datos", "terminado"],
  properties: {
    respuesta: { type: "string", description: "Lo que dice la recepcionista ahora" },
    datos: { ...ESQUEMA_AVISO, required: [] },
    terminado: { type: "boolean" },
  },
} as const;

export function OPTIONS(req: Request) {
  return new Response(null, { status: 204, headers: cors(req) });
}

export async function POST(req: Request) {
  let historial: Mensaje[];
  let ingles = false;
  try {
    const body = (await req.json()) as { historial?: unknown; lang?: unknown };
    ingles = body.lang === "en";
    if (!Array.isArray(body.historial) || body.historial.length > 40) throw new Error();
    historial = body.historial.map((m) => {
      const x = m as Mensaje;
      if ((x.de !== "cliente" && x.de !== "recepcion") || typeof x.texto !== "string") throw new Error();
      return { de: x.de, texto: x.texto.slice(0, 400) };
    });
  } catch {
    return json(req, { error: "Petición no válida" }, 400);
  }

  try {
    const salida = (await llamarLLM({
      sistema: ingles ? `${SISTEMA}\nEl cliente habla inglés: responde siempre en inglés (los campos de «datos» siguen el mismo esquema).` : SISTEMA,
      salida: { nombre: "responder_llamada", esquema: SALIDA },
      // El primer mensaje (saludo) es de la recepcionista; la API exige empezar por el usuario.
      mensajes: historial
        .filter((m, i) => !(i === 0 && m.de === "recepcion"))
        .map((m) => ({ rol: m.de === "cliente" ? ("user" as const) : ("assistant" as const), contenido: [{ tipo: "texto" as const, texto: m.texto }] })),
    })) as { respuesta?: unknown; datos?: unknown; terminado?: unknown } | null;

    if (!salida || typeof salida.respuesta !== "string") throw new Error("Salida sin respuesta");
    const datos = salida.datos && typeof salida.datos === "object" ? (salida.datos as Record<string, unknown>) : {};
    const completo = validarDatosAviso({ oficio: "otro", ...datos });
    return json(req, {
      respuesta: salida.respuesta.slice(0, 600),
      datos: completo.ok ? completo.valor : datos,
      // Solo se da por terminada si los datos pasan el esquema.
      terminado: salida.terminado === true && completo.ok,
    });
  } catch (e) {
    if (e instanceof ErrorConfig) return json(req, { error: "Modo IA no configurado" }, 503);
    return json(req, { error: "No se pudo generar la respuesta" }, 502);
  }
}
