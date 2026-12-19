/**
 * Demo 2 · Seguimiento automático de presupuestos.
 * Reglas de calendario como funciones puras: dado un presupuesto, las reglas y el día de hoy,
 * devuelve qué recordatorios saldrían, cuándo y con qué texto.
 */
import { diasEntre, esFinDeSemana, fechaLarga, sumarDias, type Dia } from "./fechas";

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

/** Mueve un día al siguiente día hábil según las reglas. */
export function siguienteHabil(d: Dia, r: Pick<Reglas, "soloLaborables" | "festivos">): Dia {
  let x = d;
  for (let i = 0; i < 14; i++) {
    if ((r.soloLaborables && esFinDeSemana(x)) || r.festivos.includes(x)) x = sumarDias(x, 1);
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

const euros = (n: number) => n.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const nombrePila = (c: string) => c.split(/\s+/)[0];

/** Textos amables y cada vez más cortos. El último cierra el tema sin presionar. */
export function textoRecordatorio(p: Presupuesto, intento: number, maximo: number, negocio: string) {
  const n = nombrePila(p.cliente);
  const ultimo = intento === maximo;
  if (intento === 1)
    return {
      asunto: `Tu presupuesto de ${p.concepto.toLowerCase()}`,
      texto: `Hola, ${n}. Soy de ${negocio}. Te escribo por el presupuesto de ${p.concepto.toLowerCase()} (${euros(p.importe)}) que te mandamos el ${fechaLarga(p.enviado)}. ¿Te surgió alguna duda? Si quieres lo vemos por teléfono en un momento.`,
    };
  if (ultimo)
    return {
      asunto: "Cierro tu presupuesto (sin compromiso)",
      texto: `Hola, ${n}. No quiero molestarte más con esto: doy por cerrado el presupuesto de ${p.concepto.toLowerCase()}. Si más adelante lo retomas, responde a este mensaje y lo reactivamos. ¡Gracias por pensar en ${negocio}!`,
    };
  return {
    asunto: "¿Seguimos con lo tuyo?",
    texto: `Hola, ${n}. Solo por saber si sigues interesado en ${p.concepto.toLowerCase()}. Si te encaja, podemos buscar fecha; si no, no pasa nada, me lo dices y no te escribo más.`,
  };
}

/** Calcula la secuencia completa de recordatorios de un presupuesto. */
export function planRecordatorios(p: Presupuesto, reglas: Reglas, hoy: Dia, negocio = "Fontanería Ejemplo"): Plan {
  const r = normalizarReglas(reglas);
  if (p.estado === "aceptado") return { recordatorios: [], fin: { motivo: "aceptado", texto: "Aceptado: no sale ningún recordatorio." } };
  if (p.estado === "rechazado") return { recordatorios: [], fin: { motivo: "rechazado", texto: "Rechazado: no se insiste." } };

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
      ...textoRecordatorio(p, i, r.maximo, negocio),
      situacion: d < 0 ? "enviado" : d === 0 ? "hoy" : "programado",
    });
  }
  const todos = recordatorios.length > 0 && recordatorios.every((x) => x.situacion === "enviado");
  return {
    recordatorios,
    fin: todos || r.maximo === 0
      ? { motivo: "maximo", texto: r.maximo === 0 ? "Sin recordatorios: los seguimientos están desactivados." : `Tras ${r.maximo} intentos se deja de insistir.` }
      : { motivo: "pendiente", texto: `Se para en cuanto el cliente responda, o tras ${r.maximo} intentos.` },
  };
}

/** El próximo envío pendiente (hoy o futuro), si lo hay. */
export function proximo(plan: Plan): Recordatorio | undefined {
  return plan.recordatorios.find((x) => x.situacion !== "enviado");
}
