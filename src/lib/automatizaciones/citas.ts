/**
 * Demo 3 · Citas por WhatsApp para estética o academias.
 * Agenda ficticia + motor de conversación con reglas, como funciones puras.
 */
import { contiene, normalizar } from "./texto";
import { DIAS, diaSemana, fechaLarga, sumarDias, type Dia } from "./fechas";

export const NEGOCIO_CITAS = "Estética Ejemplo";

export type Servicio = { id: string; nombre: string; minutos: number; claves: string[] };

export const SERVICIOS: Servicio[] = [
  { id: "manicura", nombre: "Manicura", minutos: 45, claves: ["manicura", "unas", "esmaltado", "semipermanente"] },
  { id: "facial", nombre: "Limpieza facial", minutos: 60, claves: ["facial", "limpieza", "cara"] },
  { id: "depilacion", nombre: "Depilación", minutos: 30, claves: ["depil*", "cera"] },
];

/** Horario: [apertura, cierre] en minutos, por día de la semana (0 = domingo). */
export const HORARIO: Record<number, [number, number][]> = {
  0: [],
  1: [[540, 840], [960, 1200]],
  2: [[540, 840], [960, 1200]],
  3: [[540, 840], [960, 1200]],
  4: [[540, 840], [960, 1200]],
  5: [[540, 840], [960, 1200]],
  6: [[540, 780]],
};

export type Cita = { id: string; dia: Dia; inicio: number; minutos: number; servicio: string; mia: boolean };

export type Msg = { de: "cliente" | "negocio"; texto: string; huecos?: string[] };

export type EstadoCitas = {
  hoy: Dia;
  agenda: Cita[];
  miCita: string | null;
  pendiente: { accion: "reservar" | "cambiar"; servicio?: string; dia?: Dia; huecos?: number[] } | null;
  historial: Msg[];
  /** Mensajes de servicio enviados por el negocio (respuestas dentro de la ventana de 24 h). */
  mensajesServicio: number;
};

export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Pseudoaleatorio determinista a partir de un texto (para que la agenda ficticia sea estable). */
function semilla(s: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Rellena una agenda ficticia con citas ya ocupadas en los próximos 14 días. */
export function agendaFicticia(hoy: Dia): Cita[] {
  const citas: Cita[] = [];
  for (let i = 0; i < 14; i++) {
    const dia = sumarDias(hoy, i);
    const rnd = semilla(dia);
    for (const [a, b] of HORARIO[diaSemana(dia)]) {
      for (let t = a; t + 60 <= b; t += 60) {
        if (rnd() < 0.45) {
          const s = SERVICIOS[Math.floor(rnd() * SERVICIOS.length)];
          citas.push({ id: `x-${dia}-${t}`, dia, inicio: t, minutos: s.minutos, servicio: s.id, mia: false });
        }
      }
    }
  }
  return citas;
}

export function nuevaConversacion(hoy: Dia): EstadoCitas {
  return {
    hoy,
    agenda: agendaFicticia(hoy),
    miCita: null,
    pendiente: null,
    historial: [{ de: "negocio", texto: `¡Hola! Soy el asistente de ${NEGOCIO_CITAS}. Puedo mirar huecos, reservar, cambiar o cancelar tu cita. Prueba: «¿tenéis hueco el jueves para manicura?»` }],
    mensajesServicio: 0,
  };
}

/** Huecos libres (cada 15 min) en los que cabe el servicio. `ahora` en minutos excluye horas pasadas de hoy. */
export function huecosLibres(agenda: Cita[], dia: Dia, servicio: string, hoy: Dia, ahora = -1, excluir?: string): number[] {
  const s = SERVICIOS.find((x) => x.id === servicio);
  if (!s || dia < hoy) return [];
  const ocupadas = agenda.filter((c) => c.dia === dia && c.id !== excluir);
  const libres: number[] = [];
  for (const [a, b] of HORARIO[diaSemana(dia)]) {
    for (let t = a; t + s.minutos <= b; t += 15) {
      if (dia === hoy && t <= ahora + 30) continue;
      const choca = ocupadas.some((c) => t < c.inicio + c.minutos && c.inicio < t + s.minutos);
      if (!choca) libres.push(t);
    }
  }
  return libres;
}

/* ---------------------------------------------------------------- interpretación */

export function detectarServicio(t: string): string | undefined {
  return SERVICIOS.find((s) => contiene(t, s.claves))?.id;
}

/** Interpreta «hoy», «mañana», «el jueves», «el 23», «23 de diciembre». */
export function detectarDia(t: string, hoy: Dia): Dia | undefined {
  const n = normalizar(t);
  if (/\bpasado manana\b/.test(n)) return sumarDias(hoy, 2);
  if (/\bmanana\b/.test(n.replace(/\b(por|de) la manana\b|\bde manana\b/g, ""))) return sumarDias(hoy, 1);
  if (/\bhoy\b/.test(n)) return hoy;
  // Un número de día manda sobre el nombre del día («el lunes 28» → día 28)
  const m = n.match(/\b(?:el|dia|lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s+(\d{1,2})\b(?!\s*(?::|h\b|y media))/) ?? n.match(/\b(\d{1,2})\s+de\s+[a-z]+/);
  if (m) {
    const num = Number(m[1]);
    if (num >= 1 && num <= 31) {
      for (let i = 0; i < 62; i++) {
        const d = sumarDias(hoy, i);
        if (Number(d.slice(8)) === num) return d;
      }
    }
  }
  const dias = DIAS.map((d) => normalizar(d));
  const idx = dias.findIndex((d) => new RegExp(`\\b${d}\\b`).test(n));
  if (idx >= 0) {
    const delta = (idx - diaSemana(hoy) + 7) % 7;
    return sumarDias(hoy, delta);
  }
  return undefined;
}

/** Interpreta «a las 10», «10:30», «a las 5 y media» (tarde), «17h». Devuelve minutos. */
export function detectarHora(t: string): number | undefined {
  const n = t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(\d)[.h](\d{2})/, "$1:$2");
  const m = n.match(/\b(\d{1,2}):(\d{2})\b/) ?? n.match(/\ba las? (\d{1,2})(?: y (media|cuarto))?\b/) ?? n.match(/\b(\d{1,2})\s?h\b/);
  if (!m) return undefined;
  let h = Number(m[1]);
  let min = 0;
  if (m[2] === "media") min = 30;
  else if (m[2] === "cuarto") min = 15;
  else if (m[2]) min = Number(m[2]);
  if (h > 23 || min > 59) return undefined;
  if (h >= 1 && h <= 8 && !/\b(por|de) la manana\b/.test(n)) h += 12; // «a las 5» en un negocio así es por la tarde
  return h * 60 + min;
}

export function detectarFranja(t: string): "manana" | "tarde" | undefined {
  const n = normalizar(t);
  if (/\bpor la tarde\b|\bde tarde\b|\btarde\b/.test(n)) return "tarde";
  if (/\bpor la manana\b|\bde manana\b|\ba primera hora\b/.test(n)) return "manana";
  return undefined;
}

type Intencion = "cancelar" | "cambiar" | "reservar" | "mi-cita" | "precio" | "saludo" | "otro";

export function detectarIntencion(t: string): Intencion {
  if (contiene(t, ["cancel*", "anul*", "no puedo ir", "no voy a poder"])) return "cancelar";
  if (contiene(t, ["cambi*", "mover*", "muev*", "otro dia", "otra hora", "aplaz*", "pasarla", "pasar la cita"])) return "cambiar";
  if (contiene(t, ["cuando tengo", "mi cita", "a que hora tengo"])) return "mi-cita";
  if (contiene(t, ["cuanto cuesta", "cuanto vale", "precio*", "tarifa*", "cuanto es", "cuanto sale"])) return "precio";
  if (contiene(t, ["hueco*", "cita", "reserv*", "libre", "disponib*", "teneis", "tienes", "hay sitio", "pedir"])) return "reservar";
  if (contiene(t, ["hola", "buenas", "buenos dias", "buenas tardes"])) return "saludo";
  return "otro";
}

/* ---------------------------------------------------------------- diálogo */

const nombreServicio = (id?: string) => SERVICIOS.find((s) => s.id === id)?.nombre ?? "";
const listaServicios = () => SERVICIOS.map((s) => `${s.nombre.toLowerCase()} (${s.minutos} min)`).join(", ");

function decir(e: EstadoCitas, texto: string, huecos?: number[]): EstadoCitas {
  const msg: Msg = { de: "negocio", texto, huecos: huecos?.map(hhmm) };
  return { ...e, historial: [...e.historial, msg], mensajesServicio: e.mensajesServicio + 1 };
}

function ofrecerHuecos(e: EstadoCitas, accion: "reservar" | "cambiar", servicio: string, dia: Dia, franja: "manana" | "tarde" | undefined, ahora: number): EstadoCitas {
  const mia = e.agenda.find((c) => c.id === e.miCita);
  let libres = huecosLibres(e.agenda, dia, servicio, e.hoy, ahora, accion === "cambiar" ? mia?.id : undefined);
  if (franja) libres = libres.filter((t) => (franja === "manana" ? t < 900 : t >= 900));
  if (HORARIO[diaSemana(dia)].length === 0) {
    return decir({ ...e, pendiente: { accion, servicio } }, `El ${fechaLarga(dia)} estamos cerrados. ¿Te viene bien otro día?`);
  }
  if (!libres.length) {
    return decir({ ...e, pendiente: { accion, servicio } }, `El ${fechaLarga(dia)} no me queda hueco${franja ? ` por la ${franja === "manana" ? "mañana" : "tarde"}` : ""} para ${nombreServicio(servicio).toLowerCase()}. ¿Miro otro día?`);
  }
  // Ofrecemos pocas opciones repartidas por el día, como haría una persona.
  const paso = Math.max(1, Math.floor(libres.length / 4));
  const ofrecidos = libres.filter((_, i) => i % paso === 0).slice(0, 4);
  return decir(
    { ...e, pendiente: { accion, servicio, dia, huecos: libres } },
    `Para ${nombreServicio(servicio).toLowerCase()} el ${fechaLarga(dia)} tengo: ${ofrecidos.map(hhmm).join(", ")}. ¿Cuál te viene bien?`,
    ofrecidos,
  );
}

/** Un turno: el cliente escribe, el negocio responde. `ahora` = minutos desde medianoche de hoy. */
export function responderCita(estado: EstadoCitas, entrada: string, ahora = -1): EstadoCitas {
  const texto = entrada.trim().slice(0, 300);
  if (!texto) return estado;
  let e: EstadoCitas = { ...estado, historial: [...estado.historial, { de: "cliente", texto }] };
  const intencion = detectarIntencion(texto);
  const dia = detectarDia(texto, e.hoy);
  const hora = detectarHora(texto);
  const franja = detectarFranja(texto);
  const servicioDicho = detectarServicio(texto);
  const mia = e.agenda.find((c) => c.id === e.miCita);

  if (intencion === "cancelar") {
    if (!mia) return decir({ ...e, pendiente: null }, "No veo ninguna cita a tu nombre. ¿Quieres reservar una?");
    return decir(
      { ...e, agenda: e.agenda.filter((c) => c.id !== mia.id), miCita: null, pendiente: null },
      `Hecho: he cancelado tu ${nombreServicio(mia.servicio).toLowerCase()} del ${fechaLarga(mia.dia)} a las ${hhmm(mia.inicio)}. Si quieres otra fecha, dime.`,
    );
  }

  if (intencion === "mi-cita") {
    return decir(e, mia ? `Tienes ${nombreServicio(mia.servicio).toLowerCase()} el ${fechaLarga(mia.dia)} a las ${hhmm(mia.inicio)}.` : "Ahora mismo no tienes ninguna cita. ¿Te busco hueco?");
  }

  if (intencion === "precio") {
    return decir(e, `Los precios te los confirma una persona del equipo, que te escribirá en cuanto pueda. Yo te puedo ayudar con la cita: ${e.pendiente?.huecos?.length ? "¿te reservo alguna de las horas que te he dicho?" : "¿qué día te viene bien?"}`);
  }

  if (intencion === "cambiar") {
    if (!mia) return decir({ ...e, pendiente: null }, "No tienes ninguna cita que cambiar. ¿Te busco hueco para una nueva?");
    if (dia && hora !== undefined) {
      const libres = huecosLibres(e.agenda, dia, mia.servicio, e.hoy, ahora, mia.id);
      if (libres.includes(hora)) return confirmar(e, "cambiar", mia.servicio, dia, hora);
      if (libres.length) {
        const cercanos = [...libres].sort((a, b) => Math.abs(a - hora) - Math.abs(b - hora)).slice(0, 3).sort((a, b) => a - b);
        return decir({ ...e, pendiente: { accion: "cambiar", servicio: mia.servicio, dia, huecos: libres } }, `El ${fechaLarga(dia)} a las ${hhmm(hora)} no me cabe. Lo más cerca que tengo: ${cercanos.map(hhmm).join(", ")}.`, cercanos);
      }
    }
    if (dia) return ofrecerHuecos({ ...e, pendiente: null }, "cambiar", mia.servicio, dia, franja, ahora);
    return decir({ ...e, pendiente: { accion: "cambiar", servicio: mia.servicio } }, `Claro. Tu cita es el ${fechaLarga(mia.dia)} a las ${hhmm(mia.inicio)}. ¿A qué día la paso?`);
  }

  // Elegir hora entre los huecos ofrecidos
  const p = e.pendiente;
  if (p?.dia && p.huecos && p.servicio) {
    const elegido = hora ?? elegirPorOrden(texto, e.historial);
    if (elegido !== undefined && !dia) {
      if (!p.huecos.includes(elegido)) {
        const cercanos = [...p.huecos].sort((a, b) => Math.abs(a - elegido) - Math.abs(b - elegido)).slice(0, 3).sort((a, b) => a - b);
        return decir(e, `A las ${hhmm(elegido)} no me cabe. Lo más cerca que tengo: ${cercanos.map(hhmm).join(", ")}.`, cercanos);
      }
      return confirmar(e, p.accion, p.servicio, p.dia, elegido);
    }
  }

  // Reservar o consultar: necesitamos servicio y día
  const servicio = servicioDicho ?? p?.servicio;
  const diaFinal = dia ?? (servicioDicho ? p?.dia : undefined);
  if (intencion === "reservar" || servicio || dia || p) {
    const accion = p?.accion ?? "reservar";
    if (!servicio) {
      return decir({ ...e, pendiente: { accion, dia: diaFinal } }, `¿Para qué servicio? Tenemos ${listaServicios()}.`);
    }
    if (!diaFinal) {
      return decir({ ...e, pendiente: { accion, servicio } }, `Perfecto, ${nombreServicio(servicio).toLowerCase()}. ¿Qué día te viene bien?`);
    }
    if (hora !== undefined) {
      const libres = huecosLibres(e.agenda, diaFinal, servicio, e.hoy, ahora, accion === "cambiar" ? mia?.id : undefined);
      if (libres.includes(hora)) return confirmar(e, accion, servicio, diaFinal, hora);
      if (libres.length) {
        const cercanos = [...libres].sort((a, b) => Math.abs(a - hora) - Math.abs(b - hora)).slice(0, 3).sort((a, b) => a - b);
        return decir({ ...e, pendiente: { accion, servicio, dia: diaFinal, huecos: libres } }, `El ${fechaLarga(diaFinal)} a las ${hhmm(hora)} no me cabe. Lo más cerca que tengo: ${cercanos.map(hhmm).join(", ")}.`, cercanos);
      }
    }
    return ofrecerHuecos(e, accion, servicio, diaFinal, franja, ahora);
  }

  if (intencion === "saludo") return decir(e, "¡Hola! ¿Quieres reservar, cambiar o cancelar una cita?");
  return decir(e, `Soy un asistente automático y solo gestiono citas. Puedes pedirme un hueco («¿tenéis hueco el viernes por la tarde?»), cambiar o cancelar tu cita. Para otra cosa, te llamará una persona del equipo.`);
}

function confirmar(e: EstadoCitas, accion: "reservar" | "cambiar", servicio: string, dia: Dia, elegido: number): EstadoCitas {
  const s = SERVICIOS.find((x) => x.id === servicio)!;
  const mia = e.agenda.find((c) => c.id === e.miCita);
  if (accion === "cambiar" && mia) {
    const agenda = e.agenda.map((c) => (c.id === mia.id ? { ...c, dia, inicio: elegido } : c));
    return decir({ ...e, agenda, pendiente: null }, `Cambiada: ${s.nombre.toLowerCase()} el ${fechaLarga(dia)} a las ${hhmm(elegido)}. Te mandaré un recordatorio el día antes.`);
  }
  const nueva: Cita = { id: `mia-${dia}-${elegido}`, dia, inicio: elegido, minutos: s.minutos, servicio: s.id, mia: true };
  const agenda = mia ? e.agenda.filter((c) => c.id !== mia.id) : e.agenda;
  return decir(
    { ...e, agenda: [...agenda, nueva], miCita: nueva.id, pendiente: null },
    `¡Reservado! ${s.nombre} el ${fechaLarga(dia)} a las ${hhmm(elegido)}. Te mandaré un recordatorio el día antes. Si necesitas cambiarla o cancelarla, escríbeme por aquí.`,
  );
}

/** «la primera», «la segunda», «1», «2»… sobre los últimos huecos ofrecidos. */
function elegirPorOrden(t: string, historial: Msg[]): number | undefined {
  const ofrecidos = [...historial].reverse().find((m) => m.huecos?.length)?.huecos;
  if (!ofrecidos) return undefined;
  const n = normalizar(t);
  const ord = ["primer*", "segund*", "tercer*", "cuart*"].findIndex((k) => contiene(n, [k]));
  const num = n.match(/^(\d)$/)?.[1];
  const i = ord >= 0 ? ord : num ? Number(num) - 1 : contiene(n, ["ultim*"]) ? ofrecidos.length - 1 : -1;
  if (i < 0 || i >= ofrecidos.length) return undefined;
  const [h, m] = ofrecidos[i].split(":").map(Number);
  return h * 60 + m;
}

/* ---------------------------------------------------------------- coste */

/** Desde el 1 de octubre de 2026, Meta da 1.000 mensajes de servicio gratis al mes por número. */
export const LIMITE_GRATIS_SERVICIO = 1000;

export type Proyeccion = { mensajes: number; gratis: number; dePago: number; porcentaje: number };

/** Proyección mensual de mensajes de servicio a partir de clientes al mes y mensajes por conversación. */
export function proyectarMes(clientesMes: number, mensajesPorConversacion: number, limite = LIMITE_GRATIS_SERVICIO): Proyeccion {
  const mensajes = Math.max(0, Math.round(clientesMes)) * Math.max(0, Math.round(mensajesPorConversacion));
  return { mensajes, gratis: Math.min(mensajes, limite), dePago: Math.max(0, mensajes - limite), porcentaje: Math.min(100, Math.round((mensajes / limite) * 100)) };
}
