/** Utilidades de texto compartidas por los motores de las demos (funciones puras). */

/** Minúsculas, sin tildes y con espacios normalizados. */
export function normalizar(t: string): string {
  return t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿?¡!.,;:()"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * ¿Aparece alguna de las palabras o expresiones (ya normalizadas) en el texto?
 * Una clave que termina en `*` es un prefijo: `inund*` vale para «inunda» e «inundado».
 */
export function contiene(texto: string, claves: readonly string[]): boolean {
  const n = ` ${normalizar(texto)} `;
  return claves.some((k) => (k.endsWith("*") ? n.includes(` ${k.slice(0, -1)}`) : n.includes(` ${k} `)));
}

/** Pone en mayúscula la primera letra de cada palabra. */
export function capitalizar(t: string): string {
  return t
    .trim()
    .split(/\s+/)
    .map((w) => (w.length > 2 || /^[a-záéíóúñ]/i.test(w) ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(" ");
}

const SI = ["si", "sip", "vale", "correcto", "eso es", "exacto", "perfecto", "de acuerdo", "ok", "okay", "todo bien", "esta bien", "claro",
  "yes", "yeah", "yep", "yup", "correct", "that's right", "thats right", "right", "sure", "all good", "perfect", "spot on", "exactly"];
const NO = ["no", "nop", "incorrecto", "mal", "falta", "cambia", "corrige", "nope", "wrong", "incorrect", "change", "actually"];

/** Respuesta de sí o no. `null` si no está claro. */
export function siNo(t: string): boolean | null {
  const n = normalizar(t);
  if (!n) return null;
  const first = n.split(" ")[0];
  if (NO.includes(first) || contiene(n, ["no es", "esta mal", "no esta bien", "not right", "not correct", "that's wrong", "not quite"])) return false;
  if (SI.includes(first) || contiene(n, SI)) return true;
  return null;
}

/**
 * Protege una celda de CSV contra fórmulas (=, @, tabulador, retorno de carro, o + y - seguidos de algo que no
 * sea un número). Teléfonos como «+34612345678» e importes como «-10,00» se dejan tal cual.
 */
export function celdaSegura(v: string): string {
  if (/^[=@\t\r]/.test(v)) return `'${v}`;
  if (/^[+-]/.test(v) && !/^[+-][\d\s.,()]+$/.test(v)) return `'${v}`;
  return v;
}
