/**
 * Demo 3 · Citas por WhatsApp para estética o academias.
 * Agenda ficticia + motor de conversación con reglas, como funciones puras.
 */
import { contiene, normalizar } from "./texto";
import { DIAS, diaSemana, esFestivo, fechaLargaEn, sumarDias, type Dia } from "./fechas";

export type Idioma = "es" | "en";
export const NEGOCIO_CITAS = "Estética Ejemplo";
export const NEGOCIO_CITAS_EN = "Example Beauty";

export type Servicio = { id: string; nombre: string; nombreEn: string; minutos: number; claves: string[] };

export const SERVICIOS: Servicio[] = [
  { id: "manicura", nombre: "Manicura", nombreEn: "Manicure", minutos: 45, claves: ["manicura", "unas", "esmaltado", "semipermanente", "manicure", "nails", "nail", "gel polish"] },
  { id: "facial", nombre: "Limpieza facial", nombreEn: "Facial", minutos: 60, claves: ["facial", "limpieza", "cara", "face"] },
  { id: "depilacion", nombre: "Depilación", nombreEn: "Waxing", minutos: 30, claves: ["depil*", "cera", "wax*", "hair removal"] },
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
  lang?: Idioma;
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
    if (esFestivo(dia)) continue;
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

export function nuevaConversacion(hoy: Dia, lang: Idioma = "es"): EstadoCitas {
  return {
    ...(lang === "en" ? { lang } : {}),
    hoy,
    agenda: agendaFicticia(hoy),
    miCita: null,
    pendiente: null,
    historial: [{ de: "negocio", texto: lang === "en" ? `Hi! I'm the ${NEGOCIO_CITAS_EN} assistant. I can check availability and book, move or cancel your appointment. Try: “any slots on Thursday for a manicure?”` : `¡Hola! Soy el asistente de ${NEGOCIO_CITAS}. Puedo mirar huecos, reservar, cambiar o cancelar tu cita. Prueba: «¿tenéis hueco el jueves para manicura?»` }],
    mensajesServicio: 0,
  };
}

/** Huecos libres (cada 15 min) en los que cabe el servicio. `ahora` en minutos excluye horas pasadas de hoy. */
export function huecosLibres(agenda: Cita[], dia: Dia, servicio: string, hoy: Dia, ahora = -1, excluir?: string): number[] {
  const s = SERVICIOS.find((x) => x.id === servicio);
  if (!s || dia < hoy || esFestivo(dia)) return [];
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
  if (/\bday after tomorrow\b/.test(n)) return sumarDias(hoy, 2);
  if (/\btomorrow\b/.test(n)) return sumarDias(hoy, 1);
  if (/\btoday\b/.test(n)) return hoy;
  const ord = n.match(/\b(\d{1,2})(?:st|nd|rd|th)\b/) ?? n.match(/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})\b/) ?? n.match(/\b(\d{1,2})\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/);
  if (ord) {
    const num = Number(ord[1]);
    for (let i = 0; i < 62 && num >= 1 && num <= 31; i++) {
      const d = sumarDias(hoy, i);
      if (Number(d.slice(8)) === num) return d;
    }
  }
  // Un número de día manda sobre el nombre del día («el lunes 28» → día 28)
  const m =
    n.match(/\b(?:el|dia|lunes|martes|miercoles|jueves|viernes|sabado|domingo|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+(\d{1,2})\b(?!\s*(?::|h\b|y media|am|pm))/) ??
    n.match(/\b(\d{1,2})\s+de\s+[a-z]+/);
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
  const EN = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  let idx = dias.findIndex((d) => new RegExp(`\\b${d}\\b`).test(n));
  if (idx < 0) idx = EN.findIndex((d) => new RegExp(`\\b${d}\\b`).test(n));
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
  const ampm = n.match(/\b(\d{1,2})(?::(\d{2}))?\s?(am|pm|a\.m\.|p\.m\.)/);
  if (ampm) {
    let h = Number(ampm[1]) % 12;
    if (ampm[3].startsWith("p")) h += 12;
    const min = ampm[2] ? Number(ampm[2]) : 0;
    return h <= 23 && min <= 59 ? h * 60 + min : undefined;
  }
  const m = n.match(/\b(\d{1,2}):(\d{2})\b/) ?? n.match(/\ba las? (\d{1,2})(?: y (media|cuarto))?\b/) ?? n.match(/\bat (\d{1,2})(?: (thirty|fifteen))?\b/) ?? n.match(/\b(\d{1,2})\s?h\b/);
  if (!m) return undefined;
  let h = Number(m[1]);
  let min = 0;
  if (m[2] === "media" || m[2] === "thirty") min = 30;
  else if (m[2] === "cuarto" || m[2] === "fifteen") min = 15;
  else if (m[2]) min = Number(m[2]);
  if (h > 23 || min > 59) return undefined;
  if (h >= 1 && h <= 8 && !/\b(por|de) la manana\b|\bin the morning\b/.test(n)) h += 12; // «a las 5» en un negocio así es por la tarde
  return h * 60 + min;
}

export function detectarFranja(t: string): "manana" | "tarde" | undefined {
  const n = normalizar(t);
  if (/\bpor la tarde\b|\bde tarde\b|\btarde\b|\bafternoon\b|\bevening\b/.test(n)) return "tarde";
  if (/\bpor la manana\b|\bde manana\b|\ba primera hora\b|\bmorning\b|\bfirst thing\b/.test(n)) return "manana";
  return undefined;
}

type Intencion = "cancelar" | "cambiar" | "reservar" | "mi-cita" | "precio" | "saludo" | "otro";

export function detectarIntencion(t: string): Intencion {
  if (contiene(t, ["cancel*", "anul*", "no puedo ir", "no voy a poder", "can't make it", "cant make it", "won't be able"])) return "cancelar";
  if (contiene(t, ["cambi*", "mover*", "muev*", "otro dia", "otra hora", "aplaz*", "pasarla", "pasar la cita", "change", "move", "resched*", "another day", "different time", "different day"])) return "cambiar";
  if (contiene(t, ["cuando tengo", "mi cita", "a que hora tengo", "my appointment", "when is my", "what time is my", "my booking"])) return "mi-cita";
  if (contiene(t, ["cuanto cuesta", "cuanto vale", "precio*", "tarifa*", "cuanto es", "cuanto sale", "how much", "price*", "cost*"])) return "precio";
  if (contiene(t, ["hueco*", "cita", "reserv*", "libre", "disponib*", "teneis", "tienes", "hay sitio", "pedir", "book*", "appointment", "slot*", "available", "availability", "free", "space", "opening*"])) return "reservar";
  if (contiene(t, ["hola", "buenas", "buenos dias", "buenas tardes", "hi", "hello", "hey", "good morning", "good afternoon"])) return "saludo";
  return "otro";
}

/* ---------------------------------------------------------------- diálogo */

export const nombreServicioEn = (id: string | undefined, lang: Idioma = "es") => {
  const s = SERVICIOS.find((x) => x.id === id);
  return s ? (lang === "en" ? s.nombreEn : s.nombre) : "";
};

/** Todo lo que dice el asistente, en cada idioma. */
const M = {
  es: {
    cerrado: (d: string, fest: boolean) => `El ${d} estamos cerrados${fest ? " (es festivo)" : ""}. ¿Te viene bien otro día?`,
    sinHueco: (d: string, franja: string, srv: string) => `El ${d} no me queda hueco${franja} para ${srv}. ¿Miro otro día?`,
    franja: (f: "manana" | "tarde") => ` por la ${f === "manana" ? "mañana" : "tarde"}`,
    ofrezco: (srv: string, d: string, h: string) => `Para ${srv} el ${d} tengo: ${h}. ¿Cuál te viene bien?`,
    cancelada: (srv: string, d: string, h: string) => `Hecho: he cancelado tu ${srv} del ${d} a las ${h}. Si quieres otra fecha, dime.`,
    sinCita: "No veo ninguna cita a tu nombre. ¿Quieres reservar una?",
    tienes: (srv: string, d: string, h: string) => `Tienes ${srv} el ${d} a las ${h}.`,
    ningunaCita: "Ahora mismo no tienes ninguna cita. ¿Te busco hueco?",
    precio: (hay: boolean) => `Los precios te los confirma una persona del equipo, que te escribirá en cuanto pueda. Yo te puedo ayudar con la cita: ${hay ? "¿te reservo alguna de las horas que te he dicho?" : "¿qué día te viene bien?"}`,
    noCabeDia: (d: string, h: string, c: string) => `El ${d} a las ${h} no me cabe. Lo más cerca que tengo: ${c}.`,
    noCabe: (h: string, c: string) => `A las ${h} no me cabe. Lo más cerca que tengo: ${c}.`,
    nadaQueCambiar: "No tienes ninguna cita que cambiar. ¿Te busco hueco para una nueva?",
    aQueDia: (d: string, h: string) => `Claro. Tu cita es el ${d} a las ${h}. ¿A qué día la paso?`,
    queServicio: (l: string) => `¿Para qué servicio? Tenemos ${l}.`,
    queDia: (srv: string) => `Perfecto, ${srv}. ¿Qué día te viene bien?`,
    saludo: "¡Hola! ¿Quieres reservar, cambiar o cancelar una cita?",
    otro: "Soy un asistente automático y solo gestiono citas. Puedes pedirme un hueco («¿tenéis hueco el viernes por la tarde?»), cambiar o cancelar tu cita. Para otra cosa, te llamará una persona del equipo.",
    cambiada: (srv: string, d: string, h: string) => `Cambiada: ${srv} el ${d} a las ${h}. Te mandaré un recordatorio el día antes.`,
    reservada: (srv: string, d: string, h: string) => `¡Reservado! ${srv} el ${d} a las ${h}. Te mandaré un recordatorio el día antes. Si necesitas cambiarla o cancelarla, escríbeme por aquí.`,
  },
  en: {
    cerrado: (d: string, fest: boolean) => `We're closed on ${d}${fest ? " (public holiday)" : ""}. Would another day work?`,
    sinHueco: (d: string, franja: string, srv: string) => `I've no slots left on ${d}${franja} for a ${srv}. Shall I check another day?`,
    franja: (f: "manana" | "tarde") => ` in the ${f === "manana" ? "morning" : "afternoon"}`,
    ofrezco: (srv: string, d: string, h: string) => `For a ${srv} on ${d} I have: ${h}. Which suits you?`,
    cancelada: (srv: string, d: string, h: string) => `Done: I've cancelled your ${srv} on ${d} at ${h}. If you'd like another date, just say.`,
    sinCita: "I can't see any appointment under your name. Would you like to book one?",
    tienes: (srv: string, d: string, h: string) => `You have a ${srv} on ${d} at ${h}.`,
    ningunaCita: "You don't have any appointment right now. Shall I find you a slot?",
    precio: (hay: boolean) => `Someone from the team will confirm prices and message you as soon as they can. I can help with the booking: ${hay ? "shall I book one of the times I mentioned?" : "which day suits you?"}`,
    noCabeDia: (d: string, h: string, c: string) => `${h} on ${d} isn't free. The closest I have: ${c}.`,
    noCabe: (h: string, c: string) => `${h} isn't free. The closest I have: ${c}.`,
    nadaQueCambiar: "You don't have an appointment to change. Shall I find you a new slot?",
    aQueDia: (d: string, h: string) => `Sure. Your appointment is on ${d} at ${h}. Which day should I move it to?`,
    queServicio: (l: string) => `Which service? We offer ${l}.`,
    queDia: (srv: string) => `Great, a ${srv}. Which day suits you?`,
    saludo: "Hi! Would you like to book, move or cancel an appointment?",
    otro: "I'm an automated assistant and I only handle appointments. You can ask me for a slot (“any slots on Friday afternoon?”), or to move or cancel your appointment. For anything else, someone from the team will call you.",
    cambiada: (srv: string, d: string, h: string) => `Moved: ${srv} on ${d} at ${h}. I'll send you a reminder the day before.`,
    reservada: (srv: string, d: string, h: string) => `Booked! ${srv} on ${d} at ${h}. I'll send you a reminder the day before. If you need to move or cancel it, just message me here.`,
  },
};

const idioma = (e: EstadoCitas): Idioma => e.lang ?? "es";
const msg = (e: EstadoCitas) => M[idioma(e)];
const fechaLarga = (d: Dia, e: EstadoCitas) => fechaLargaEn(d, idioma(e));
const srvMin = (id: string | undefined, e: EstadoCitas) => {
  const n = nombreServicioEn(id, idioma(e));
  return idioma(e) === "es" ? n.toLowerCase() : n.toLowerCase();
};
const listaServicios = (e: EstadoCitas) => SERVICIOS.map((s) => `${(idioma(e) === "en" ? s.nombreEn : s.nombre).toLowerCase()} (${s.minutos} min)`).join(", ");

function decir(e: EstadoCitas, texto: string, huecos?: number[]): EstadoCitas {
  const msg: Msg = { de: "negocio", texto, huecos: huecos?.map(hhmm) };
  return { ...e, historial: [...e.historial, msg], mensajesServicio: e.mensajesServicio + 1 };
}

function ofrecerHuecos(e: EstadoCitas, accion: "reservar" | "cambiar", servicio: string, dia: Dia, franja: "manana" | "tarde" | undefined, ahora: number): EstadoCitas {
  const mia = e.agenda.find((c) => c.id === e.miCita);
  let libres = huecosLibres(e.agenda, dia, servicio, e.hoy, ahora, accion === "cambiar" ? mia?.id : undefined);
  if (franja) libres = libres.filter((t) => (franja === "manana" ? t < 900 : t >= 900));
  if (HORARIO[diaSemana(dia)].length === 0 || esFestivo(dia)) {
    return decir({ ...e, pendiente: { accion, servicio } }, msg(e).cerrado(fechaLarga(dia, e), esFestivo(dia)));
  }
  if (!libres.length) {
    return decir({ ...e, pendiente: { accion, servicio } }, msg(e).sinHueco(fechaLarga(dia, e), franja ? msg(e).franja(franja) : "", srvMin(servicio, e)));
  }
  // Ofrecemos pocas opciones repartidas por el día, como haría una persona.
  const paso = Math.max(1, Math.floor(libres.length / 4));
  const ofrecidos = libres.filter((_, i) => i % paso === 0).slice(0, 4);
  return decir(
    { ...e, pendiente: { accion, servicio, dia, huecos: libres } },
    msg(e).ofrezco(srvMin(servicio, e), fechaLarga(dia, e), ofrecidos.map(hhmm).join(", ")),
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
    if (!mia) return decir({ ...e, pendiente: null }, msg(e).sinCita);
    return decir(
      { ...e, agenda: e.agenda.filter((c) => c.id !== mia.id), miCita: null, pendiente: null },
      msg(e).cancelada(srvMin(mia.servicio, e), fechaLarga(mia.dia, e), hhmm(mia.inicio)),
    );
  }

  if (intencion === "mi-cita") {
    return decir(e, mia ? msg(e).tienes(srvMin(mia.servicio, e), fechaLarga(mia.dia, e), hhmm(mia.inicio)) : msg(e).ningunaCita);
  }

  if (intencion === "precio") {
    return decir(e, msg(e).precio(Boolean(e.pendiente?.huecos?.length)));
  }

  if (intencion === "cambiar") {
    if (!mia) return decir({ ...e, pendiente: null }, msg(e).nadaQueCambiar);
    if (dia && hora !== undefined) {
      const libres = huecosLibres(e.agenda, dia, mia.servicio, e.hoy, ahora, mia.id);
      if (libres.includes(hora)) return confirmar(e, "cambiar", mia.servicio, dia, hora);
      if (libres.length) {
        const cercanos = [...libres].sort((a, b) => Math.abs(a - hora) - Math.abs(b - hora)).slice(0, 3).sort((a, b) => a - b);
        return decir({ ...e, pendiente: { accion: "cambiar", servicio: mia.servicio, dia, huecos: libres } }, msg(e).noCabeDia(fechaLarga(dia, e), hhmm(hora), cercanos.map(hhmm).join(", ")), cercanos);
      }
    }
    if (dia) return ofrecerHuecos({ ...e, pendiente: null }, "cambiar", mia.servicio, dia, franja, ahora);
    return decir({ ...e, pendiente: { accion: "cambiar", servicio: mia.servicio } }, msg(e).aQueDia(fechaLarga(mia.dia, e), hhmm(mia.inicio)));
  }

  // Elegir hora entre los huecos ofrecidos
  const p = e.pendiente;
  if (p?.dia && p.huecos && p.servicio) {
    const elegido = hora ?? elegirPorOrden(texto, e.historial);
    if (elegido !== undefined && !dia) {
      if (!p.huecos.includes(elegido)) {
        const cercanos = [...p.huecos].sort((a, b) => Math.abs(a - elegido) - Math.abs(b - elegido)).slice(0, 3).sort((a, b) => a - b);
        return decir(e, msg(e).noCabe(hhmm(elegido), cercanos.map(hhmm).join(", ")), cercanos);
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
      return decir({ ...e, pendiente: { accion, dia: diaFinal } }, msg(e).queServicio(listaServicios(e)));
    }
    if (!diaFinal) {
      return decir({ ...e, pendiente: { accion, servicio } }, msg(e).queDia(srvMin(servicio, e)));
    }
    if (hora !== undefined) {
      const libres = huecosLibres(e.agenda, diaFinal, servicio, e.hoy, ahora, accion === "cambiar" ? mia?.id : undefined);
      if (libres.includes(hora)) return confirmar(e, accion, servicio, diaFinal, hora);
      if (libres.length) {
        const cercanos = [...libres].sort((a, b) => Math.abs(a - hora) - Math.abs(b - hora)).slice(0, 3).sort((a, b) => a - b);
        return decir({ ...e, pendiente: { accion, servicio, dia: diaFinal, huecos: libres } }, msg(e).noCabeDia(fechaLarga(diaFinal, e), hhmm(hora), cercanos.map(hhmm).join(", ")), cercanos);
      }
    }
    return ofrecerHuecos(e, accion, servicio, diaFinal, franja, ahora);
  }

  if (intencion === "saludo") return decir(e, msg(e).saludo);
  return decir(e, msg(e).otro);
}

function confirmar(e: EstadoCitas, accion: "reservar" | "cambiar", servicio: string, dia: Dia, elegido: number): EstadoCitas {
  const s = SERVICIOS.find((x) => x.id === servicio)!;
  const mia = e.agenda.find((c) => c.id === e.miCita);
  if (accion === "cambiar" && mia) {
    const agenda = e.agenda.map((c) => (c.id === mia.id ? { ...c, dia, inicio: elegido } : c));
    return decir({ ...e, agenda, pendiente: null }, msg(e).cambiada(srvMin(s.id, e), fechaLarga(dia, e), hhmm(elegido)));
  }
  const nueva: Cita = { id: `mia-${dia}-${elegido}`, dia, inicio: elegido, minutos: s.minutos, servicio: s.id, mia: true };
  const agenda = mia ? e.agenda.filter((c) => c.id !== mia.id) : e.agenda;
  return decir(
    { ...e, agenda: [...agenda, nueva], miCita: nueva.id, pendiente: null },
    msg(e).reservada(idioma(e) === "en" ? s.nombreEn : s.nombre, fechaLarga(dia, e), hhmm(elegido)),
  );
}

/** «la primera», «la segunda», «1», «2»… sobre los últimos huecos ofrecidos. */
function elegirPorOrden(t: string, historial: Msg[]): number | undefined {
  const ofrecidos = [...historial].reverse().find((m) => m.huecos?.length)?.huecos;
  if (!ofrecidos) return undefined;
  const n = normalizar(t);
  let ord = ["primer*", "segund*", "tercer*", "cuart*"].findIndex((k) => contiene(n, [k]));
  if (ord < 0) ord = ["first", "second", "third", "fourth"].findIndex((k) => contiene(n, [k]));
  const num = n.match(/^(\d)$/)?.[1];
  const i = ord >= 0 ? ord : num ? Number(num) - 1 : contiene(n, ["ultim*", "last"]) ? ofrecidos.length - 1 : -1;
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
