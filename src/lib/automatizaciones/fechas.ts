/** Fechas de calendario sin zona horaria: siempre como «AAAA-MM-DD» y aritmética en UTC. */

export type Dia = string; // "2026-12-19"

export const aDia = (d: Date): Dia =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const aUTC = (d: Dia) => {
  const [y, m, dd] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, dd));
};

export function sumarDias(d: Dia, n: number): Dia {
  const x = aUTC(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}

export const diaSemana = (d: Dia): number => aUTC(d).getUTCDay(); // 0 domingo … 6 sábado

export const esFinDeSemana = (d: Dia) => [0, 6].includes(diaSemana(d));

export const diasEntre = (a: Dia, b: Dia) => Math.round((aUTC(b).getTime() - aUTC(a).getTime()) / 86_400_000);

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export const nombreDia = (d: Dia) => DIAS[diaSemana(d)];

/** «jueves 24 de diciembre» */
export function fechaLarga(d: Dia): string {
  const x = aUTC(d);
  return `${DIAS[x.getUTCDay()]} ${x.getUTCDate()} de ${MESES[x.getUTCMonth()]}`;
}

/** «jue 24 dic» */
export function fechaCorta(d: Dia): string {
  const x = aUTC(d);
  return `${DIAS[x.getUTCDay()].slice(0, 3)} ${x.getUTCDate()} ${MESES[x.getUTCMonth()].slice(0, 3)}`;
}

export { DIAS, MESES };

const DIAS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MESES_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** «jueves 24 de diciembre» / «Thursday 24 December» */
export function fechaLargaEn(d: Dia, lang: "es" | "en"): string {
  if (lang === "es") return fechaLarga(d);
  const x = aUTC(d);
  return `${DIAS_EN[x.getUTCDay()]} ${x.getUTCDate()} ${MESES_EN[x.getUTCMonth()]}`;
}

/** «jue 24 dic» / «Thu 24 Dec» */
export function fechaCortaEn(d: Dia, lang: "es" | "en"): string {
  if (lang === "es") return fechaCorta(d);
  const x = aUTC(d);
  return `${DIAS_EN[x.getUTCDay()].slice(0, 3)} ${x.getUTCDate()} ${MESES_EN[x.getUTCMonth()].slice(0, 3)}`;
}

/** Domingo de Pascua (algoritmo de Gauss/Butcher para el calendario gregoriano). */
export function pascua(y: number): Dia {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/**
 * Festivos nacionales de España y de Canarias (Jueves Santo y Día de Canarias).
 * No incluye festivos locales ni los traslados de festivos que caen en domingo, que cambian cada año y en cada sitio.
 */
export function festivos(y: number): Dia[] {
  const fijos = ["01-01", "01-06", "05-01", "05-30", "08-15", "10-12", "11-01", "12-06", "12-08", "12-25"].map((md) => `${y}-${md}`);
  const p = pascua(y);
  return [...fijos, sumarDias(p, -3), sumarDias(p, -2)].sort();
}

const cacheFestivos = new Map<number, Set<Dia>>();
export function esFestivo(d: Dia): boolean {
  const y = Number(d.slice(0, 4));
  if (!cacheFestivos.has(y)) cacheFestivos.set(y, new Set(festivos(y)));
  return cacheFestivos.get(y)!.has(d);
}
