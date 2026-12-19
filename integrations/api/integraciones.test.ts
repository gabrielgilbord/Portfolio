/**
 * Pruebas locales de las integraciones con `fetch` simulado.
 * Comprueban la lógica de los handlers, NO las APIs reales de Twilio, Anthropic u OpenAI.
 */
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as twilio } from "./twilio-voz";
import { POST as recepcionista } from "./recepcionista";
import { POST as facturas } from "./facturas";

const BASE = "https://ejemplo.test/api/twilio-voz";
const TOKEN = "token-de-prueba";

function firmar(url: string, params: Record<string, string>) {
  const datos = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  return createHmac("sha1", TOKEN).update(datos).digest("base64");
}

async function turno(url: string, habla?: string) {
  const params: Record<string, string> = { CallSid: "CA0000", ...(habla !== undefined ? { SpeechResult: habla } : {}) };
  const r = await twilio(new Request(url, { method: "POST", body: new URLSearchParams(params), headers: { "x-twilio-signature": firmar(url, params) } }));
  const txt = await r.text();
  const accion = txt.match(/action="([^"]+)"/)?.[1]?.replace(/&amp;/g, "&");
  return { status: r.status, txt, accion };
}

describe("webhook de Twilio (simulado)", () => {
  const sms = vi.fn(async () => new Response("{}", { status: 201 }));
  beforeEach(() => {
    vi.stubEnv("TWILIO_ENABLED", "1");
    vi.stubEnv("TWILIO_AUTH_TOKEN", TOKEN);
    vi.stubEnv("PUBLIC_URL", BASE);
    vi.stubEnv("TWILIO_ACCOUNT_SID", "AC0000");
    vi.stubEnv("TWILIO_FROM", "+34000000000");
    vi.stubEnv("OWNER_PHONE", "+34600000000");
    vi.stubGlobal("fetch", sms);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    sms.mockClear();
  });

  it("está desactivado si no se activa expresamente", async () => {
    vi.stubEnv("TWILIO_ENABLED", "");
    expect((await twilio(new Request(BASE, { method: "POST" }))).status).toBe(503);
  });

  it("rechaza peticiones sin firma válida", async () => {
    const r = await twilio(new Request(BASE, { method: "POST", body: "CallSid=CA1", headers: { "x-twilio-signature": "falsa" } }));
    expect(r.status).toBe(403);
  });

  it("lleva una llamada completa con el estado firmado en la URL y manda el SMS al dueño", async () => {
    let t = await turno(BASE);
    expect(t.txt).toContain("<Gather");
    expect(t.txt).toContain("Fontanería Ejemplo");
    for (const frase of ["Se me ha reventado una tubería", "Ana Pérez", "seis uno dos 612345678", "Telde"]) {
      t = await turno(t.accion!, frase);
      expect(t.status).toBe(200);
    }
    expect(t.txt).toContain("Le resumo");
    t = await turno(t.accion!, "sí");
    expect(t.txt).toContain("<Hangup/>");
    expect(sms).toHaveBeenCalledTimes(1);
    const body = String((sms.mock.calls[0] as unknown as [string, RequestInit])[1].body);
    expect(decodeURIComponent(body.replace(/\+/g, " "))).toContain("URGENTE");
  });

  it("no acepta un estado manipulado", async () => {
    const t = await turno(BASE);
    const roto = t.accion!.replace(/e=([^.]+)\./, "e=eyJwYXNvIjoiZmluIn0.");
    const r = await turno(roto, "hola");
    expect(r.txt).toContain("Fontanería Ejemplo"); // vuelve a empezar
  });
});

describe("endpoints con LLM (respuesta simulada)", () => {
  beforeEach(() => {
    vi.stubEnv("LLM_API_KEY", "clave-de-prueba");
    vi.stubEnv("LLM_PROVIDER", "anthropic");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  const anthropic = (input: unknown) => vi.fn(async () => Response.json({ content: [{ type: "tool_use", name: "x", input }] }));

  it("sin clave responde 503 (la web sigue en modo demo)", async () => {
    vi.stubEnv("LLM_API_KEY", "");
    const r = await recepcionista(new Request("https://x/api", { method: "POST", body: JSON.stringify({ historial: [{ de: "cliente", texto: "hola" }] }) }));
    expect(r.status).toBe(503);
  });

  it("solo da por terminada la llamada si los datos pasan el esquema", async () => {
    const malos = { respuesta: "Listo", terminado: true, datos: { nombre: "Ana", telefono: "123", zona: "Telde", problema: "Fuga en el baño", prioridad: "urgente" } };
    vi.stubGlobal("fetch", anthropic(malos));
    let r = await recepcionista(new Request("https://x/api", { method: "POST", body: JSON.stringify({ historial: [{ de: "cliente", texto: "sí" }] }) }));
    expect(await r.json()).toMatchObject({ respuesta: "Listo", terminado: false });

    vi.stubGlobal("fetch", anthropic({ ...malos, datos: { ...malos.datos, telefono: "612345678", oficio: "fontaneria" } }));
    r = await recepcionista(new Request("https://x/api", { method: "POST", body: JSON.stringify({ historial: [{ de: "cliente", texto: "sí" }] }) }));
    expect(await r.json()).toMatchObject({ terminado: true, datos: { telefono: "612 34 56 78" } });
  });

  it("rechaza historiales mal formados", async () => {
    const r = await recepcionista(new Request("https://x/api", { method: "POST", body: JSON.stringify({ historial: "hola" }) }));
    expect(r.status).toBe(400);
  });

  it("facturas: valida la salida del modelo y rechaza tipos de archivo no permitidos", async () => {
    vi.stubGlobal("fetch", anthropic({ proveedor: "Prov", nif: "B00000009", numero: "1", fecha: "2026-12-01", base: 100, impuesto: "IGIC", tipo: 7, cuota: 7, total: 107 }));
    let r = await facturas(new Request("https://x/api", { method: "POST", body: JSON.stringify({ nombre: "f.png", tipo: "image/png", datos: "AAAA" }) }));
    expect(await r.json()).toMatchObject({ proveedor: "Prov", total: 107 });
    r = await facturas(new Request("https://x/api", { method: "POST", body: JSON.stringify({ nombre: "f.exe", tipo: "application/x-msdownload", datos: "AAAA" }) }));
    expect(r.status).toBe(400);
  });
});
