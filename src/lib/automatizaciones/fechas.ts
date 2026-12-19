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
