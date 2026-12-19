/**
 * POST /api/twilio-voz — Webhook de voz de Twilio para la Demo 1 con un número real.
 *
 * ⚠️ DESACTIVADO por defecto: responde 503 salvo que TWILIO_ENABLED=1.
 * ⚠️ Preparado pero NO probado con Twilio (no había cuenta ni número al escribirlo).
 *
 * Cómo funciona:
 *  1. Twilio llama a este webhook al entrar la llamada (Voice → «A call comes in» → POST).
 *  2. Respondemos TwiML con <Gather input="speech" language="es-ES">: Twilio transcribe lo que dice el cliente
 *     y vuelve a llamar a este webhook con `SpeechResult`.
 *  3. Cada turno usa el motor de guion (`responder`). El estado viaja en la URL del siguiente turno,
 *     firmado con HMAC, así no hace falta base de datos ni se guarda nada en el servidor.
 *  4. Al terminar, se envía el resumen al móvil del dueño por SMS (API de Twilio) y se cuelga.
 *
 * Variables (servidor):
 *   TWILIO_ENABLED=1, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM (número de Twilio),
 *   OWNER_PHONE (móvil del dueño, formato +34…), PUBLIC_URL (URL pública de este webhook).
 */
import { crearAviso, inicio, responder, resumenDueno, SALUDO, type Estado } from "../../src/lib/automatizaciones/recepcionista";

const enc = new TextEncoder();

const b64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

async function hmac(alg: "SHA-1" | "SHA-256", clave: string, datos: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(clave), { name: "HMAC", hash: alg }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(datos));
}

/** Valida la cabecera X-Twilio-Signature (HMAC-SHA1 de URL + parámetros ordenados, en base64). */
async function firmaTwilioValida(url: string, params: URLSearchParams, firma: string | null, token: string) {
  if (!firma) return false;
  const datos = url + [...params.keys()].sort().map((k) => k + params.get(k)).join("");
  const esperada = btoa(String.fromCharCode(...new Uint8Array(await hmac("SHA-1", token, datos))));
  return esperada.length === firma.length && esperada === firma;
}

async function empaquetar(e: Estado, secreto: string) {
  const datos = b64url(enc.encode(JSON.stringify({ paso: e.paso, datos: e.datos, seguridad: e.seguridad })));
  return `${datos}.${b64url(await hmac("SHA-256", secreto, datos))}`;
}

async function desempaquetar(s: string | null, secreto: string): Promise<Estado | null> {
  if (!s) return null;
  const [datos, firma] = s.split(".");
  if (!datos || !firma || b64url(await hmac("SHA-256", secreto, datos)) !== firma) return null;
  const txt = new TextDecoder().decode(Uint8Array.from(atob(datos.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
  const o = JSON.parse(txt) as Pick<Estado, "paso" | "datos" | "seguridad">;
  return { ...o, historial: [] };
}

const xml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const twiml = (cuerpo: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${cuerpo}</Response>`, { headers: { "content-type": "text/xml" } });
const decir = (t: string) => `<Say language="es-ES">${xml(t)}</Say>`;

async function enviarSMS(texto: string) {
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_FROM: from, OWNER_PHONE: to } = process.env;
  if (!sid || !token || !from || !to) return;
  await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: { authorization: `Basic ${btoa(`${sid}:${token}`)}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ From: from, To: to, Body: texto.slice(0, 1500) }),
  });
}

export async function POST(req: Request) {
  if (process.env.TWILIO_ENABLED !== "1") return new Response("Desactivado", { status: 503 });
  const token = process.env.TWILIO_AUTH_TOKEN ?? "";
  const base = process.env.PUBLIC_URL ?? "";
  if (!token || !base) return new Response("Falta configuración", { status: 500 });

  const url = new URL(req.url);
  const firmada = base + url.search;
  const params = new URLSearchParams(await req.text());
  if (!(await firmaTwilioValida(firmada, params, req.headers.get("x-twilio-signature"), token))) return new Response("Firma no válida", { status: 403 });

  const previo = await desempaquetar(url.searchParams.get("e"), token);
  const habla = (params.get("SpeechResult") ?? "").trim();
  const accion = async (e: Estado) => `${base}?e=${await empaquetar(e, token)}`;
  const gather = (t: string, sig: string) =>
    `<Gather input="speech" language="es-ES" speechTimeout="auto" action="${xml(sig)}" method="POST">${decir(t)}</Gather>${decir("No le he oído. Si quiere, vuelva a llamar. Gracias.")}<Hangup/>`;

  if (!previo) {
    const e = inicio();
    return twiml(gather(SALUDO, await accion(e)));
  }
  if (!habla) return twiml(gather("Perdone, no le he oído bien. ¿Me lo repite?", await accion(previo)));

  const e = responder({ ...previo, historial: [{ de: "recepcion", texto: "" }] }, habla);
  const dice = e.historial.at(-1)?.texto ?? "";
  if (e.paso === "fin") {
    const aviso = crearAviso(e.datos, e.seguridad);
    if (aviso) await enviarSMS(resumenDueno(aviso));
    return twiml(`${decir(dice)}<Hangup/>`);
  }
  return twiml(gather(dice, await accion(e)));
}
