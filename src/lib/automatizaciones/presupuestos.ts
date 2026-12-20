/**
 * Demo 2 · Seguimiento automático de presupuestos.
 * Reglas de calendario como funciones puras: dado un presupuesto, las reglas y el día de hoy,
 * devuelve qué recordatorios saldrían, cuándo y con qué texto.
 */
import { diasEntre, esFestivo, esFinDeSemana, fechaLargaEn, sumarDias, type Dia } from "./fechas";

export type EstadoPresupuesto = "enviado" | "aceptado" | "rechazado";
export type Canal = "correo" | "whatsapp";

export type Presupuesto = {
  id: string;
  cliente: string;
  concepto: string;
  importe: number;
  enviado: Dia;
  estado: EstadoPresupuesto;
  canal: Canal;
};

export type Reglas = {
  /** Días tras el envío hasta el primer recordatorio. */
  primero: number;
  /** Días entre un recordatorio y el siguiente. */
  intervalo: number;
  /** Número máximo de recordatorios; después se deja de insistir. */
  maximo: number;
  /** No enviar sábados ni domingos (se pasa al lunes). */
  soloLaborables: boolean;
  /** Días festivos en los que tampoco se envía. */
  festivos: Dia[];
  /** Hora de envío, para mostrarla. */
  hora: string;
};

export const REGLAS_POR_DEFECTO: Reglas = { primero: 3, intervalo: 5, maximo: 3, soloLaborables: true, festivos: [], hora: "10:00" };

export type Recordatorio = {
  intento: number;
  dia: Dia;
  hora: string;
  canal: Canal;
  asunto: string;
  texto: string;
  situacion: "enviado" | "hoy" | "programado";
};

export type Plan = {
  recordatorios: Recordatorio[];
  /** Por qué se para (o no) la secuencia. */
  fin: { motivo: "aceptado" | "rechazado" | "maximo" | "pendiente"; texto: string };
};

/** Mueve un día al siguiente día hábil según las reglas (fines de semana, festivos de España y Canarias y festivos propios). */
export function siguienteHabil(d: Dia, r: Pick<Reglas, "soloLaborables" | "festivos">): Dia {
  let x = d;
  for (let i = 0; i < 14; i++) {
    // Con «solo laborables» también se saltan los festivos nacionales y de Canarias
    if ((r.soloLaborables && (esFinDeSemana(x) || esFestivo(x))) || r.festivos.includes(x)) x = sumarDias(x, 1);
    else return x;
  }
  return x;
}

/** Valida y acota las reglas que llegan de la interfaz. */
export function normalizarReglas(r: Partial<Reglas>): Reglas {
  const n = (v: unknown, min: number, max: number, def: number) => {
    const x = typeof v === "number" && Number.isFinite(v) ? Math.round(v) : def;
    return Math.min(max, Math.max(min, x));
  };
  return {
    primero: n(r.primero, 1, 30, REGLAS_POR_DEFECTO.primero),
    intervalo: n(r.intervalo, 1, 30, REGLAS_POR_DEFECTO.intervalo),
    maximo: n(r.maximo, 0, 6, REGLAS_POR_DEFECTO.maximo),
    soloLaborables: r.soloLaborables ?? REGLAS_POR_DEFECTO.soloLaborables,
    festivos: r.festivos ?? [],
    hora: r.hora ?? REGLAS_POR_DEFECTO.hora,
  };
}

export type Idioma = "es" | "en";
const euros = (n: number, lang: Idioma = "es") => n.toLocaleString(lang === "es" ? "es-ES" : "en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const nombrePila = (c: string) => c.split(/\s+/)[0];

/** Textos amables y cada vez más cortos. El último cierra el tema sin presionar. */
export function textoRecordatorio(p: Presupuesto, intento: number, maximo: number, negocio: string, lang: Idioma = "es") {
  const n = nombrePila(p.cliente);
  const ultimo = intento === maximo;
  const c = lang === "es" ? p.concepto.toLowerCase() : p.concepto.charAt(0).toLowerCase() + p.concepto.slice(1);
  if (lang === "en") {
    if (intento === 1)
      return { asunto: `Your quote for ${c}`, texto: `Hi ${n}, it's ${negocio}. I'm following up on the quote for ${c} (${euros(p.importe, lang)}) we sent on ${fechaLargaEn(p.enviado, lang)}. Any questions? Happy to go through it on a quick call.` };
    if (ultimo)
      return { asunto: "Closing your quote (no obligation)", texto: `Hi ${n}, I don't want to keep bothering you about this, so I'll close the quote for ${c}. If you pick it up again later, just reply to this message and we'll reopen it. Thanks for thinking of ${negocio}!` };
    return { asunto: "Shall we go ahead?", texto: `Hi ${n}, just checking whether you're still interested in ${c}. If it works for you we can find a date; if not, no problem, just let me know and I won't write again.` };
  }
  if (intento === 1)
    return {
      asunto: `Tu presupuesto de ${c}`,
      texto: `Hola, ${n}. Soy de ${negocio}. Te escribo por el presupuesto de ${c} (${euros(p.importe)}) que te mandamos el ${fechaLargaEn(p.enviado, "es")}. ¿Te surgió alguna duda? Si quieres lo vemos por teléfono en un momento.`,
    };
  if (ultimo)
    return {
      asunto: "Cierro tu presupuesto (sin compromiso)",
      texto: `Hola, ${n}. No quiero molestarte más con esto: doy por cerrado el presupuesto de ${c}. Si más adelante lo retomas, responde a este mensaje y lo reactivamos. ¡Gracias por pensar en ${negocio}!`,
    };
  return {
    asunto: "¿Seguimos con lo tuyo?",
    texto: `Hola, ${n}. Solo por saber si te sigue interesando lo de ${c}. Si te encaja, podemos buscar fecha; si no, no pasa nada, me lo dices y no te escribo más.`,
  };
}

/** Calcula la secuencia completa de recordatorios de un presupuesto. */
export function planRecordatorios(p: Presupuesto, reglas: Reglas, hoy: Dia, negocio = "Fontanería Ejemplo", lang: Idioma = "es"): Plan {
  const r = normalizarReglas(reglas);
  const es = lang === "es";
  if (p.estado === "aceptado") return { recordatorios: [], fin: { motivo: "aceptado", texto: es ? "Aceptado: no sale ningún recordatorio." : "Accepted: no reminders go out." } };
  if (p.estado === "rechazado") return { recordatorios: [], fin: { motivo: "rechazado", texto: es ? "Rechazado: no se insiste." : "Declined: no more follow-ups." } };

  const recordatorios: Recordatorio[] = [];
  let dia = p.enviado;
  for (let i = 1; i <= r.maximo; i++) {
    dia = siguienteHabil(sumarDias(dia, i === 1 ? r.primero : r.intervalo), r);
    const d = diasEntre(hoy, dia);
    recordatorios.push({
      intento: i,
      dia,
      hora: r.hora,
      canal: p.canal,
      ...textoRecordatorio(p, i, r.maximo, negocio, lang),
      situacion: d < 0 ? "enviado" : d === 0 ? "hoy" : "programado",
    });
  }
  const todos = recordatorios.length > 0 && recordatorios.every((x) => x.situacion === "enviado");
  return {
    recordatorios,
    fin: todos || r.maximo === 0
      ? { motivo: "maximo", texto: r.maximo === 0 ? (es ? "Sin recordatorios: los seguimientos están desactivados." : "No reminders: follow-ups are switched off.") : es ? `Tras ${r.maximo} ${r.maximo === 1 ? "intento" : "intentos"} se deja de insistir.` : `After ${r.maximo} ${r.maximo === 1 ? "attempt" : "attempts"} it stops following up.` }
      : { motivo: "pendiente", texto: es ? `Se para en cuanto el cliente responda, o tras ${r.maximo} ${r.maximo === 1 ? "intento" : "intentos"}.` : `Stops as soon as the customer replies, or after ${r.maximo} ${r.maximo === 1 ? "attempt" : "attempts"}.` },
  };
}

/** El próximo envío pendiente (hoy o futuro), si lo hay. */
export function proximo(plan: Plan): Recordatorio | undefined {
  return plan.recordatorios.find((x) => x.situacion !== "enviado");
}
