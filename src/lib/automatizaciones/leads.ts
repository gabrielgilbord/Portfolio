/**
 * Demo 6 · Contactos que llegan solos al CRM.
 * Extracción por reglas, deduplicación, etapas, recordatorios y exportación: funciones puras.
 */
import { capitalizar, contiene, normalizar } from "./texto";

export type Idioma = "es" | "en";
export type Canal = "web" | "instagram" | "correo" | "whatsapp";
export type Etapa = "nuevo" | "contactado" | "presupuesto" | "ganado" | "perdido";
export type Interes = "presupuesto" | "cita" | "informacion" | "incidencia";
export type Urgencia = "alta" | "normal";

export const ETAPAS: Etapa[] = ["nuevo", "contactado", "presupuesto", "ganado", "perdido"];
export const ETAPAS_ABIERTAS: Etapa[] = ["nuevo", "contactado", "presupuesto"];

export type Lead = {
  id: string;
  nombre: string;
  email: string;
  telefono: string;
  canal: Canal;
  interes: Interes;
  urgencia: Urgencia;
  etapa: Etapa;
  mensajes: string[];
  creado: string; // ISO
  actualizado: string; // ISO: último cambio de etapa o mensaje
};

export type Entrada = { canal: Canal; texto: string; nombre?: string; email?: string; telefono?: string };

export const T = {
  etapa: {
    nuevo: { es: "Nuevo", en: "New" },
    contactado: { es: "Contactado", en: "Contacted" },
    presupuesto: { es: "Presupuesto", en: "Quote sent" },
    ganado: { es: "Ganado", en: "Won" },
    perdido: { es: "Perdido", en: "Lost" },
  },
  interes: {
    presupuesto: { es: "Pide presupuesto", en: "Wants a quote" },
    cita: { es: "Quiere cita", en: "Wants a booking" },
    informacion: { es: "Pide información", en: "Asks for info" },
    incidencia: { es: "Problema o queja", en: "Problem or complaint" },
  },
  canal: {
    web: { es: "Formulario web", en: "Website form" },
    instagram: { es: "Mensaje de Instagram", en: "Instagram DM" },
    correo: { es: "Correo", en: "Email" },
    whatsapp: { es: "WhatsApp", en: "WhatsApp" },
  },
  urgencia: { alta: { es: "Urgente", en: "Urgent" }, normal: { es: "Normal", en: "Normal" } },
} as const;

/* ---------------------------------------------------------------- extracción */

export function extraerEmail(t: string): string {
  return (t.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "").toLowerCase();
}

/** Teléfono: español de 9 cifras (se le pone +34) o internacional con prefijo +. Devuelve «+34612345678». */
export function extraerTelefono(t: string): string {
  const sinEmail = t.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, " ");
  const intl = sinEmail.match(/(?:\+|00)(\d[\d\s.\-()]{7,16}\d)/);
  if (intl) {
    const d = intl[1].replace(/\D/g, "");
    if (d.length >= 9 && d.length <= 15) return `+${d}`;
  }
  const es = sinEmail.replace(/[\s.\-()]/g, "").match(/(?<!\d)([6789]\d{8})(?!\d)/);
  return es ? `+34${es[1]}` : "";
}

const PALABRAS_NO_NOMBRE = new Set(
  ["el", "la", "de", "del", "y", "en", "con", "un", "una", "interesado", "interesada", "a", "the", "and", "from", "in", "at", "looking", "interested", "writing", "here", "calling", "not", "very", "so"].map(normalizar),
);

function limpiarNombre(raw: string): string {
  const palabras = raw.trim().split(/\s+/);
  const out: string[] = [];
  for (const w of palabras) {
    const n = normalizar(w);
    if (!n || PALABRAS_NO_NOMBRE.has(n) || /\d|@/.test(w)) break;
    if (out.length > 0 && /^[a-záéíóúüñ]/.test(w)) break; // «soy Carla otra vez» → «Carla»
    out.push(w.replace(/[.,;:!]+$/, ""));
    if (out.length === 3) break;
  }
  const nombre = out.join(" ");
  return nombre.length >= 2 ? capitalizar(nombre) : "";
}

/** Nombre: «me llamo…», «soy…», «my name is…», «I'm…», o la firma al final («Saludos, Ana López»). */
export function extraerNombre(t: string): string {
  const pat = t.match(/\b(?:me llamo|mi nombre es|soy|my name is|i am|i'm|this is)\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,40})/i);
  if (pat) {
    const n = limpiarNombre(pat[1]);
    if (n) return n;
  }
  // Firma: la primera línea con letras después de «Saludos», «Gracias», «Best regards»… (puede seguirle el teléfono)
  const lineas = t.split(/\r?\n/).map((l) => l.trim());
  const iFirma = lineas.findIndex((l) => /^(?:un saludo|saludos|gracias|muchas gracias|atentamente|un abrazo|best|regards|thanks|thank you|cheers|kind regards|best regards|many thanks)[,!.]?$/i.test(l));
  if (iFirma >= 0) {
    const cand = lineas.slice(iFirma + 1).find((l) => l && !/[\d@]/.test(l) && !/^(tel|tlf|telefono|teléfono|phone|mob|movil|móvil)\b/i.test(l));
    if (cand) {
      const n = limpiarNombre(cand.replace(/^[-—–]\s*/, ""));
      if (n) return n;
    }
  }
  const guion = t.match(/\n\s*[-—–]\s*([A-Za-zÁÉÍÓÚÜÑáéíóúüñ' ]{2,40})\s*$/);
  return guion ? limpiarNombre(guion[1]) : "";
}

const CLAVES_INTERES: [Interes, string[]][] = [
  ["incidencia", ["queja", "reclamacion", "no funciona", "se ha roto", "averia", "problema", "gotera", "fuga", "leak*", "damp", "humedad", "complaint", "broken", "not working", "issue", "refund", "devolucion"]],
  ["presupuesto", ["presupuesto", "precio*", "cuanto cuesta", "cuanto costaria", "tarifa*", "coste", "quote", "price*", "pricing", "how much", "cost*", "estimate"]],
  ["cita", ["cita", "reserv*", "hueco", "disponibilidad", "agendar", "visita", "appointment", "book*", "availability", "schedule", "slot*"]],
];

export function detectarInteres(t: string): Interes {
  return CLAVES_INTERES.find(([, k]) => contiene(t, k))?.[0] ?? "informacion";
}

const URGENTE = ["urgente", "urgencia", "hoy", "cuanto antes", "lo antes posible", "ya mismo", "manana", "asap", "urgent", "today", "tomorrow", "as soon as possible", "right away", "emergency"];

export function detectarUrgencia(t: string): Urgencia {
  return contiene(t, URGENTE) ? "alta" : "normal";
}

/** Saca un lead nuevo de una entrada (formulario o mensaje pegado). Los campos del formulario mandan. */
export function extraerLead(e: Entrada, ahora: Date, id: string): Lead {
  const texto = e.texto.trim().slice(0, 2000);
  const iso = ahora.toISOString();
  const email = (e.email?.trim().toLowerCase() || extraerEmail(texto)).slice(0, 120);
  const telefono = e.telefono?.trim() ? extraerTelefono(e.telefono) : extraerTelefono(texto);
  return {
    id,
    nombre: (e.nombre?.trim() ? capitalizar(e.nombre.trim()) : extraerNombre(texto)).slice(0, 60),
    email,
    telefono,
    canal: e.canal,
    interes: detectarInteres(texto),
    urgencia: detectarUrgencia(texto),
    etapa: "nuevo",
    mensajes: texto ? [texto] : [],
    creado: iso,
    actualizado: iso,
  };
}

/* ---------------------------------------------------------------- deduplicación */

/** ¿Es la misma persona? Mismo correo o mismo teléfono (ya normalizados). */
export function mismoContacto(a: Pick<Lead, "email" | "telefono">, b: Pick<Lead, "email" | "telefono">): boolean {
  return Boolean((a.email && a.email === b.email) || (a.telefono && a.telefono === b.telefono));
}

const RANGO_INTERES: Record<Interes, number> = { informacion: 0, cita: 1, presupuesto: 2, incidencia: 3 };

/** Fusiona el nuevo en el existente: rellena huecos, suma el mensaje y vuelve a abrir si estaba perdido. */
export function fusionar(existente: Lead, nuevo: Lead): Lead {
  return {
    ...existente,
    nombre: existente.nombre || nuevo.nombre,
    email: existente.email || nuevo.email,
    telefono: existente.telefono || nuevo.telefono,
    interes: RANGO_INTERES[nuevo.interes] > RANGO_INTERES[existente.interes] ? nuevo.interes : existente.interes,
    urgencia: nuevo.urgencia === "alta" ? "alta" : existente.urgencia,
    etapa: existente.etapa === "perdido" ? "nuevo" : existente.etapa,
    mensajes: [...existente.mensajes, ...nuevo.mensajes],
    actualizado: nuevo.creado,
  };
}

export type ResultadoAlta = { leads: Lead[]; lead: Lead; fusionado: boolean; incompleto: boolean };

/** Añade un lead a la lista evitando duplicados. Un lead sin correo ni teléfono se marca como incompleto. */
export function anadirLead(leads: Lead[], nuevo: Lead): ResultadoAlta {
  const i = leads.findIndex((l) => mismoContacto(l, nuevo));
  const incompleto = !nuevo.email && !nuevo.telefono;
  if (i >= 0) {
    const lead = fusionar(leads[i], nuevo);
    return { leads: leads.map((l, j) => (j === i ? lead : l)), lead, fusionado: true, incompleto };
  }
  return { leads: [...leads, nuevo], lead: nuevo, fusionado: false, incompleto };
}

/* ---------------------------------------------------------------- etapas */

export function moverEtapa(leads: Lead[], id: string, etapa: Etapa, ahora: Date): Lead[] {
  return leads.map((l) => (l.id === id && l.etapa !== etapa ? { ...l, etapa, actualizado: ahora.toISOString() } : l));
}

/** Etapa anterior o siguiente (para los botones de teclado). */
export function etapaVecina(etapa: Etapa, paso: -1 | 1): Etapa | null {
  const i = ETAPAS.indexOf(etapa) + paso;
  return i >= 0 && i < ETAPAS.length ? ETAPAS[i] : null;
}

/* ---------------------------------------------------------------- recordatorios */

export type Recordatorio = { lead: Lead; dias: number; texto: string };

const diasDesde = (iso: string, ahora: Date) => Math.floor((ahora.getTime() - new Date(iso).getTime()) / 86_400_000);

/** Leads abiertos que llevan `limite` días o más sin moverse de etapa. Los urgentes, la mitad del plazo. */
export function recordatorios(leads: Lead[], ahora: Date, limite: number, lang: Idioma): Recordatorio[] {
  return leads
    .filter((l) => ETAPAS_ABIERTAS.includes(l.etapa))
    .map((l) => ({ l, d: diasDesde(l.actualizado, ahora), max: l.urgencia === "alta" ? Math.max(1, Math.ceil(limite / 2)) : limite }))
    .filter(({ d, max }) => d >= max)
    .sort((a, b) => b.d - a.d)
    .map(({ l, d }) => ({ lead: l, dias: d, texto: textoRecordatorio(l, d, lang) }));
}

const quien = (l: Lead, lang: Idioma) => l.nombre || l.email || l.telefono || (lang === "es" ? "Contacto sin nombre" : "Unnamed contact");

export function textoRecordatorio(l: Lead, dias: number, lang: Idioma): string {
  const etapa = T.etapa[l.etapa][lang].toLowerCase();
  return lang === "es"
    ? `⏰ ${quien(l, lang)} lleva ${dias} ${dias === 1 ? "día" : "días"} en «${etapa}». ${l.etapa === "presupuesto" ? "¿Le llamas para ver si tiene dudas con el presupuesto?" : "¿Le escribes o lo mueves de etapa?"}`
    : `⏰ ${quien(l, lang)} has been in “${etapa}” for ${dias} ${dias === 1 ? "day" : "days"}. ${l.etapa === "presupuesto" ? "Give them a call to see if they have questions about the quote?" : "Follow up, or move them to another stage?"}`;
}

/* ---------------------------------------------------------------- mensajes */

/** Lo que recibe el cliente a los 5 minutos, por el mismo canal por el que escribió. */
export function respuestaAutomatica(l: Lead, negocio: string, lang: Idioma): string {
  const nombre = l.nombre ? ` ${l.nombre.split(" ")[0]}` : "";
  if (lang === "en") {
    const que = { presupuesto: "We'll prepare your quote and send it over", cita: "We'll check availability and offer you a couple of time slots", informacion: "We'll get back to you with the details", incidencia: "We're sorry about this. Someone from the team will look into it personally" }[l.interes];
    const cuando = l.urgencia === "alta" ? "today" : "within one working day";
    return `Hi${nombre}, thanks for getting in touch with ${negocio}. ${que} ${cuando}.${!l.telefono && !l.email ? " Could you share a phone number or email so we can reply?" : ""}`;
  }
  const que = { presupuesto: "Te preparamos el presupuesto y te lo enviamos", cita: "Miramos la agenda y te proponemos un par de horas", informacion: "Te respondemos con toda la información", incidencia: "Sentimos lo ocurrido. Una persona del equipo lo revisará personalmente y te dirá algo" }[l.interes];
  const cuando = l.urgencia === "alta" ? "hoy mismo" : "en menos de un día laborable";
  return `Hola${nombre}, gracias por escribir a ${negocio}. ${que} ${cuando}.${!l.telefono && !l.email ? " ¿Nos dejas un teléfono o un correo para contestarte?" : ""}`;
}

/** El aviso que le llega al dueño. */
export function avisoDueno(l: Lead, fusionado: boolean, lang: Idioma): string {
  const c = [l.telefono, l.email].filter(Boolean).join(" · ") || (lang === "es" ? "sin datos de contacto" : "no contact details");
  const ultimo = l.mensajes.at(-1) ?? "";
  const resumen = ultimo.length > 140 ? `${ultimo.slice(0, 137)}…` : ultimo;
  const cab = lang === "es"
    ? `${l.urgencia === "alta" ? "🔴 URGENTE · " : ""}${fusionado ? "Contacto que ya tenías" : "Nuevo contacto"} (${T.canal[l.canal].es})`
    : `${l.urgencia === "alta" ? "🔴 URGENT · " : ""}${fusionado ? "Existing contact" : "New lead"} (${T.canal[l.canal].en})`;
  const persona = l.nombre ? `${l.nombre} · ${c}` : `${lang === "es" ? "Sin nombre" : "No name"} · ${c}`;
  return [cab, persona, `${T.interes[l.interes][lang]} · ${T.etapa[l.etapa][lang]}`, ...(resumen ? [`“${resumen}”`] : [])].join("\n");
}

/* ---------------------------------------------------------------- exportación */

/** Columnas típicas de una importación de contactos en un CRM (nombres en inglés, los más habituales). */
export const COLUMNAS_CSV = ["First Name", "Last Name", "Email", "Phone Number", "Lead Status", "Lead Source", "Interest", "Priority", "Notes", "Create Date", "Last Activity Date"];

const celda = (v: string) => {
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function partirNombre(n: string): [string, string] {
  const p = n.trim().split(/\s+/).filter(Boolean);
  return p.length ? [p[0], p.slice(1).join(" ")] : ["", ""];
}

/** CSV separado por comas, UTF-8 con BOM. Etapas y fuentes en inglés para que sirva en cualquier CRM. */
export function aCSV(leads: Lead[]): string {
  const filas = leads.map((l) => {
    const [first, last] = partirNombre(l.nombre);
    return [first, last, l.email, l.telefono, T.etapa[l.etapa].en, T.canal[l.canal].en, T.interes[l.interes].en, l.urgencia === "alta" ? "High" : "Normal", l.mensajes.join(" | "), l.creado.slice(0, 10), l.actualizado.slice(0, 10)]
      .map((v) => celda(String(v)))
      .join(",");
  });
  return `\uFEFF${[COLUMNAS_CSV.join(","), ...filas].join("\r\n")}\r\n`;
}

/* ---------------------------------------------------------------- datos de ejemplo */

export const NEGOCIO_LEADS = { es: "Reformas Ejemplo", en: "Example Renovations" };

export const EJEMPLOS: Record<Idioma, { titulo: string; entrada: Entrada }[]> = {
  es: [
    { titulo: "DM de Instagram", entrada: { canal: "instagram", texto: "Holaa! Vi vuestro trabajo en un baño. Me llamo Carla y quería saber cuánto costaría cambiar la bañera por plato de ducha. Mi número es 600 11 22 33" } },
    { titulo: "Correo", entrada: { canal: "correo", texto: "Buenos días:\n\nTenemos una gotera en el techo de la cocina y necesitamos que alguien venga lo antes posible.\nPodéis escribirme a jorge.demo@example.com\n\nGracias,\nJorge Ramos" } },
    { titulo: "Duplicado (mismo teléfono que Carla)", entrada: { canal: "whatsapp", texto: "Hola, soy Carla otra vez (600112233). ¿Tendríais visita el jueves para ver el baño?" } },
  ],
  en: [
    { titulo: "Instagram DM", entrada: { canal: "instagram", texto: "Hi! Saw your bathroom project. My name is Carla and I'd like to know how much it would cost to swap the bathtub for a walk-in shower. My number is +44 7700 900123" } },
    { titulo: "Email", entrada: { canal: "correo", texto: "Hello,\n\nWe have a leak in the kitchen ceiling and need someone to come round as soon as possible.\nYou can reach me at george.demo@example.com\n\nThanks,\nGeorge Ramos" } },
    { titulo: "Duplicate (same phone as Carla)", entrada: { canal: "whatsapp", texto: "Hi, it's Carla again (+44 7700 900123). Could you come over on Thursday to see the bathroom?" } },
  ],
};

/** Tres contactos ficticios para que el tablero no empiece vacío. */
export function leadsIniciales(ahora: Date, lang: Idioma): Lead[] {
  const hace = (d: number) => new Date(ahora.getTime() - d * 86_400_000).toISOString();
  const base = (id: string, nombre: string, email: string, telefono: string, canal: Canal, interes: Interes, etapa: Etapa, dias: number, msg: string): Lead => ({
    id, nombre, email, telefono, canal, interes, urgencia: "normal", etapa, mensajes: [msg], creado: hace(dias + 2), actualizado: hace(dias),
  });
  return lang === "es"
    ? [
        base("L-1", "Marta Ejemplo", "marta.demo@example.com", "", "web", "presupuesto", "presupuesto", 4, "Presupuesto para alicatar una cocina de 9 m²."),
        base("L-2", "Iván Demo", "", "+34611000222", "whatsapp", "cita", "contactado", 1, "¿Podéis pasar a ver una humedad el lunes?"),
        base("L-3", "Lucía Prueba", "lucia.demo@example.com", "", "correo", "informacion", "ganado", 6, "¿Trabajáis en Telde?"),
      ]
    : [
        base("L-1", "Martha Example", "martha.demo@example.com", "", "web", "presupuesto", "presupuesto", 4, "Quote to tile a 9 m² kitchen."),
        base("L-2", "Ivan Demo", "", "+447700900456", "whatsapp", "cita", "contactado", 1, "Could you come and look at a damp patch on Monday?"),
        base("L-3", "Lucy Sample", "lucy.demo@example.com", "", "correo", "informacion", "ganado", 6, "Do you work in my area?"),
      ];
}
