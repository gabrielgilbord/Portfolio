/**
 * Validación de NIF/DNI, NIE y CIF con el algoritmo oficial del carácter de control.
 * - DNI: 8 cifras + letra; letra = TRWAGMYFPDXBNJZSQVHLCKE[número mod 23].
 * - NIE: X/Y/Z (= 0/1/2) + 7 cifras + letra, mismo cálculo.
 * - NIF especiales K/L/M: letra + 7 cifras + letra, mismo cálculo sobre las 7 cifras.
 * - CIF (personas jurídicas): letra de entidad + 7 cifras + control (cifra o letra JABCDEFGHI).
 */

export type TipoDoc = "DNI" | "NIE" | "CIF" | "NIF-KLM";
export type ResultadoDoc = { valido: boolean; tipo: TipoDoc | null; normalizado: string; motivo?: "formato" | "control" };

const LETRAS = "TRWAGMYFPDXBNJZSQVHLCKE";
const LETRAS_CIF = "JABCDEFGHI";

/** Quita espacios, puntos, guiones y el prefijo de país ES; pasa a mayúsculas. */
export function normalizarDoc(v: string): string {
  return v.toUpperCase().replace(/[\s.\-_/]/g, "").replace(/^ES(?=[0-9A-Z]{9}$)/, "");
}

export function letraDNI(n: number): string {
  return LETRAS[n % 23];
}

/** Dígito de control de un CIF a partir de sus 7 cifras centrales. */
export function controlCIF(digitos: string): number {
  let suma = 0;
  for (let i = 0; i < 7; i++) {
    const d = Number(digitos[i]);
    if (i % 2 === 0) {
      const x = d * 2;
      suma += Math.floor(x / 10) + (x % 10);
    } else suma += d;
  }
  return (10 - (suma % 10)) % 10;
}

export function validarDoc(entrada: string): ResultadoDoc {
  const v = normalizarDoc(entrada);
  if (/^\d{8}[A-Z]$/.test(v)) {
    return { valido: letraDNI(Number(v.slice(0, 8))) === v[8], tipo: "DNI", normalizado: v, ...(letraDNI(Number(v.slice(0, 8))) === v[8] ? {} : { motivo: "control" as const }) };
  }
  if (/^[XYZ]\d{7}[A-Z]$/.test(v)) {
    const n = Number("XYZ".indexOf(v[0]) + v.slice(1, 8));
    const ok = letraDNI(n) === v[8];
    return { valido: ok, tipo: "NIE", normalizado: v, ...(ok ? {} : { motivo: "control" as const }) };
  }
  if (/^[KLM]\d{7}[A-Z]$/.test(v)) {
    const ok = letraDNI(Number(v.slice(1, 8))) === v[8];
    return { valido: ok, tipo: "NIF-KLM", normalizado: v, ...(ok ? {} : { motivo: "control" as const }) };
  }
  if (/^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/.test(v)) {
    const c = controlCIF(v.slice(1, 8));
    const letra = LETRAS_CIF[c];
    const ultimo = v[8];
    // Entidades que llevan siempre letra, siempre cifra, o cualquiera de las dos.
    const soloLetra = "PQRSNW".includes(v[0]) || v.slice(1, 3) === "00";
    const soloCifra = "ABEH".includes(v[0]);
    const ok = soloLetra ? ultimo === letra : soloCifra ? ultimo === String(c) : ultimo === letra || ultimo === String(c);
    return { valido: ok, tipo: "CIF", normalizado: v, ...(ok ? {} : { motivo: "control" as const }) };
  }
  return { valido: false, tipo: null, normalizado: v, motivo: "formato" };
}
