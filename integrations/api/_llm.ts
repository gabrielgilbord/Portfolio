/**
 * Llamada mínima a un LLM con salida estructurada, sin SDK (solo `fetch`).
 * Proveedor configurable con variables de entorno del SERVIDOR (nunca NEXT_PUBLIC_*):
 *   LLM_API_KEY   clave del proveedor (obligatoria)
 *   LLM_PROVIDER  "anthropic" (por defecto) u "openai"
 *   LLM_MODEL     modelo; por defecto "claude-haiku-5-5" con Anthropic. Con OpenAI es obligatorio.
 *
 * ⚠️ Código preparado pero NO verificado contra las APIs reales (no había claves al escribirlo).
 */

export type Contenido =
  | { tipo: "texto"; texto: string }
  | { tipo: "imagen"; mime: string; base64: string }
  | { tipo: "pdf"; base64: string };

type Peticion = {
  sistema: string;
  mensajes: { rol: "user" | "assistant"; contenido: Contenido[] }[];
  /** Nombre y esquema JSON de la salida obligatoria. */
  salida: { nombre: string; esquema: Record<string, unknown> };
  maxTokens?: number;
};

export class ErrorConfig extends Error {}

export function configLLM() {
  const clave = process.env.LLM_API_KEY;
  const proveedor = (process.env.LLM_PROVIDER ?? "anthropic").toLowerCase();
  const modelo = process.env.LLM_MODEL ?? (proveedor === "anthropic" ? "claude-haiku-5-5" : "");
  if (!clave) throw new ErrorConfig("Falta LLM_API_KEY");
  if (proveedor !== "anthropic" && proveedor !== "openai") throw new ErrorConfig("LLM_PROVIDER debe ser anthropic u openai");
  if (!modelo) throw new ErrorConfig("Falta LLM_MODEL");
  return { clave, proveedor, modelo } as const;
}

/** Devuelve el objeto JSON que el modelo produce según `salida.esquema` (sin validar: valida quien llama). */
export async function llamarLLM(p: Peticion): Promise<unknown> {
  const { clave, proveedor, modelo } = configLLM();
  const ctrl = AbortSignal.timeout(25_000);

  if (proveedor === "anthropic") {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctrl,
      headers: { "content-type": "application/json", "x-api-key": clave, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: modelo,
        max_tokens: p.maxTokens ?? 800,
        system: p.sistema,
        tools: [{ name: p.salida.nombre, description: "Devuelve la respuesta con este formato.", input_schema: p.salida.esquema }],
        tool_choice: { type: "tool", name: p.salida.nombre },
        messages: p.mensajes.map((m) => ({
          role: m.rol,
          content: m.contenido.map((c) =>
            c.tipo === "texto"
              ? { type: "text", text: c.texto }
              : c.tipo === "imagen"
                ? { type: "image", source: { type: "base64", media_type: c.mime, data: c.base64 } }
                : { type: "document", source: { type: "base64", media_type: "application/pdf", data: c.base64 } },
          ),
        })),
      }),
    });
    if (!r.ok) throw new Error(`Anthropic ${r.status}`);
    const j = (await r.json()) as { content?: { type: string; input?: unknown }[] };
    return j.content?.find((c) => c.type === "tool_use")?.input ?? null;
  }

  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: ctrl,
    headers: { "content-type": "application/json", authorization: `Bearer ${clave}` },
    body: JSON.stringify({
      model: modelo,
      max_tokens: p.maxTokens ?? 800,
      response_format: { type: "json_schema", json_schema: { name: p.salida.nombre, schema: p.salida.esquema, strict: false } },
      messages: [
        { role: "system", content: p.sistema },
        ...p.mensajes.map((m) => ({
          role: m.rol,
          content: m.contenido.map((c) =>
            c.tipo === "texto"
              ? { type: "text", text: c.texto }
              : c.tipo === "imagen"
                ? { type: "image_url", image_url: { url: `data:${c.mime};base64,${c.base64}` } }
                : { type: "file", file: { filename: "factura.pdf", file_data: `data:application/pdf;base64,${c.base64}` } },
          ),
        })),
      ],
    }),
  });
  if (!r.ok) throw new Error(`OpenAI ${r.status}`);
  const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
  const txt = j.choices?.[0]?.message?.content;
  return txt ? JSON.parse(txt) : null;
}

/** Cabeceras CORS: solo el origen permitido (ALLOWED_ORIGIN, p. ej. https://gabrielgil.dev). */
export function cors(req: Request): Record<string, string> {
  const permitido = process.env.ALLOWED_ORIGIN ?? "";
  const origen = req.headers.get("origin") ?? "";
  return origen && origen === permitido
    ? { "access-control-allow-origin": origen, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", vary: "origin" }
    : { vary: "origin" };
}

export const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...cors(req) } });
