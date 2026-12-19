/**
 * Demo 1 · Recepcionista telefónica para instaladores.
 * Motor de guion con reglas (modo demo, sin clave): funciones puras, sin estado global.
 * El mismo esquema (`validarAviso`) valida la salida del LLM en `integrations/`.
 */
import { capitalizar, contiene, normalizar, siNo } from "./texto";

export const NEGOCIO = "Fontanería Ejemplo";

export type Prioridad = "urgente" | "esta-semana" | "presupuesto";
export type Oficio = "fontaneria" | "electricidad" | "climatizacion" | "cerrajeria" | "otro";
export type Paso = "problema" | "nombre" | "telefono" | "zona" | "urgencia" | "confirmar" | "corregir" | "fin";

export type Datos = {
  nombre?: string;
  telefono?: string;
  zona?: string;
  problema?: string;
  oficio?: Oficio;
  prioridad?: Prioridad;
};

export type Aviso = Required<Datos> & { id: string; creado: string; aviso_seguridad: string | null };

export type Mensaje = { de: "cliente" | "recepcion"; texto: string };

export type Estado = { paso: Paso; datos: Datos; historial: Mensaje[]; seguridad: string | null };

export const SALUDO = `${NEGOCIO}, buenos días. Ahora mismo el técnico está en una obra; yo tomo nota y le paso el aviso. ¿Qué le ocurre?`;

export function inicio(): Estado {
  return { paso: "problema", datos: {}, historial: [{ de: "recepcion", texto: SALUDO }], seguridad: null };
}

/* ---------------------------------------------------------------- extracción */

/** Teléfono español: 9 cifras que empiezan por 6, 7, 8 o 9, con o sin +34 y espacios. */
export function extraerTelefono(t: string): string | undefined {
  const compact = t.replace(/[\s.\-()]/g, "");
  const m = compact.match(/(?:\+34|0034)?([6789]\d{8})(?!\d)/);
  if (!m) return undefined;
  const d = m[1];
  return `${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}`;
}

const PATRON_NOMBRE = /\b(?:me llamo|mi nombre es|soy)\s+([a-záéíóúüñ]+(?:\s+[a-záéíóúüñ]+){0,2})/i;
const NO_NOMBRE = new Set(["el", "la", "de", "del", "que", "un", "una", "y", "en", "con", "por", "vecino", "vecina", "cliente", "yo"]);

const TECLEO = ["asdf", "qwer", "zxcv", "hjkl"];
const NO_SON_NOMBRES = ["test", "prueba", "nada", "nose", "no se", "nadie", "ninguno", "hola"];

/** «asdf», «qwerty», «xxx», palabras sin vocales… no son nombres. */
export function pareceBasura(nombre: string): boolean {
  const n = normalizar(nombre);
  if (TECLEO.some((t) => n.startsWith(t)) || NO_SON_NOMBRES.includes(n)) return true;
  return n.split(" ").some((w) => (w.length >= 3 && !/[aeiouy]/.test(w)) || /(.)\1\1/.test(w));
}

export function extraerNombre(t: string, libre = false): string | undefined {
  const m = t.match(PATRON_NOMBRE);
  let cand = m?.[1];
  if (!cand && libre) {
    const limpio = t.replace(/^(hola|buenas|buenos dias|buenos días|pues|vale|si|sí)[,\s]+/i, "").trim();
    if (/\d/.test(limpio) || limpio.split(/\s+/).length > 4) return undefined;
    cand = limpio;
  }
  if (!cand) return undefined;
  const palabras = cand.split(/\s+/);
  const corte = palabras.findIndex((w, i) => i > 0 && NO_NOMBRE.has(normalizar(w)));
  const nombre = (corte > 0 ? palabras.slice(0, corte) : palabras).join(" ");
  if (!nombre || NO_NOMBRE.has(normalizar(nombre)) || nombre.length < 2 || pareceBasura(nombre)) return undefined;
  return capitalizar(nombre);
}

/** Municipios y barrios conocidos de Gran Canaria (lista corta para reconocer la zona). */
export const ZONAS = [
  "Las Palmas de Gran Canaria", "Telde", "Santa Lucía de Tirajana", "San Bartolomé de Tirajana", "Arucas", "Agüimes",
  "Ingenio", "Gáldar", "Mogán", "Santa Brígida", "Vega de San Mateo", "Teror", "Valsequillo", "Firgas", "Moya",
  "Santa María de Guía", "Agaete", "Artenara", "Tejeda", "La Aldea de San Nicolás", "Valleseco",
  "Vegueta", "Triana", "Schamann", "Escaleritas", "Tamaraceite", "Guanarteme", "Las Canteras", "Siete Palmas",
  "Maspalomas", "Playa del Inglés", "Vecindario", "Arinaga", "Jinámar", "Carrizal", "Cruce de Arinaga", "Puerto Rico",
];

const ALIAS_ZONA: Record<string, string> = {
  "las palmas": "Las Palmas de Gran Canaria",
  "la capital": "Las Palmas de Gran Canaria",
  "san mateo": "Vega de San Mateo",
  "santa lucia": "Santa Lucía de Tirajana",
  "san bartolome": "San Bartolomé de Tirajana",
  guia: "Santa María de Guía",
  "la aldea": "La Aldea de San Nicolás",
};

export function extraerZona(t: string, libre = false): string | undefined {
  const n = ` ${normalizar(t)} `;
  const conocida = [...ZONAS].sort((a, b) => b.length - a.length).find((z) => n.includes(` ${normalizar(z)} `));
  if (conocida) return conocida;
  const alias = Object.keys(ALIAS_ZONA).find((a) => n.includes(` ${a} `));
  if (alias) return ALIAS_ZONA[alias];
  if (libre) {
    const limpio = t.replace(/^(en|estoy en|vivo en|es en|por|la direccion es|la dirección es)\s+/i, "").trim();
    if (limpio.length >= 3) return limpio.charAt(0).toUpperCase() + limpio.slice(1);
  }
  return undefined;
}

// El orden importa: lo más específico primero («el aire acondicionado gotea» es climatización).
const OFICIOS: [Oficio, string[]][] = [
  ["climatizacion", ["aire acondicionado", "el aire", "split", "climatizacion", "calefaccion", "bomba de calor"]],
  ["cerrajeria", ["cerradura", "bombin", "cerrado fuera", "me he quedado fuera", "no puedo entrar", "no abre la puerta", "llaves dentro", "la llave dentro"]],
  ["fontaneria", ["agua", "grifo*", "tuberia*", "fuga", "gotea*", "cisterna", "desague", "atasc*", "termo", "inod*", "vater", "fregadero", "humedad*", "calentador", "caneria*", "bajante", "llave de paso"]],
  ["electricidad", ["luz", "enchufe*", "diferencial", "cuadro electrico", "chispa*", "cable*", "plomos", "salta", "electric*"]],
];

export function detectarOficio(t: string): Oficio | undefined {
  return OFICIOS.find(([, k]) => contiene(t, k))?.[0];
}

const URGENTE = [
  "urgente", "urgencia", "ya mismo", "cuanto antes", "ahora mismo", "inund*", "se sale el agua", "sale agua", "chorro",
  "reventad*", "revent*", "no tengo luz", "sin luz", "no tengo agua", "sin agua", "chispa*", "humo", "olor a gas", "huele a gas",
  "cerrado fuera", "no puedo entrar", "me he quedado fuera", "hoy",
];
const PRESUPUESTO = ["presupuesto", "reforma", "instalar", "instalacion nueva", "cambiar el", "cambiar la", "poner un", "poner una", "cuanto costaria", "cuanto cuesta", "precio"];
const NO_URGENTE = ["esta semana", "no es urgente", "puede esperar", "cuando pueda", "sin prisa", "no corre prisa", "otro dia", "la semana que viene"];

export function detectarPrioridad(t: string): Prioridad | undefined {
  if (contiene(t, ["no es urgente", "no corre prisa"])) return contiene(t, PRESUPUESTO) ? "presupuesto" : "esta-semana";
  if (contiene(t, URGENTE)) return "urgente";
  if (contiene(t, PRESUPUESTO)) return "presupuesto";
  if (contiene(t, NO_URGENTE)) return "esta-semana";
  return undefined;
}

/** Avisos de seguridad que la recepcionista debe dar antes que cualquier otra cosa. */
export function avisoSeguridad(t: string): string | null {
  if (contiene(t, ["gas", "huele a gas", "olor a gas"]))
    return "Si huele a gas: no encienda ni apague luces ni aparatos, abra ventanas, salga de la vivienda y llame al 112.";
  if (contiene(t, ["humo", "fuego", "chispa*", "quemado"]))
    return "Si hay humo, chispas o olor a quemado: no toque el aparato, baje el interruptor general solo si puede hacerlo sin riesgo y, si hay fuego, llame al 112.";
  if (contiene(t, ["inund*", "revent*", "chorro", "se sale el agua", "sale agua"]))
    return "Mientras llega el técnico, cierre la llave de paso general del agua si puede.";
  return null;
}

/** Saca todo lo que se pueda de un mensaje, sin pisar datos que ya teníamos (salvo `forzar`). */
export function extraer(t: string, previos: Datos, forzar = false): Datos {
  const d: Datos = { ...previos };
  const put = <K extends keyof Datos>(k: K, v: Datos[K] | undefined) => {
    if (v !== undefined && (forzar || d[k] === undefined)) d[k] = v;
  };
  put("telefono", extraerTelefono(t));
  const explicito = extraerNombre(t);
  if (explicito && PATRON_NOMBRE.test(t)) d.nombre = explicito;
  else put("nombre", explicito);
  put("zona", extraerZona(t));
  put("oficio", detectarOficio(t));
  put("prioridad", detectarPrioridad(t));
  return d;
}

/* ---------------------------------------------------------------- diálogo */

const ORDEN: (keyof Datos)[] = ["problema", "nombre", "telefono", "zona", "prioridad"];
const PASO_DE: Record<string, Paso> = { problema: "problema", nombre: "nombre", telefono: "telefono", zona: "zona", prioridad: "urgencia" };

const PREGUNTA: Record<Paso, string> = {
  problema: "Cuénteme qué le pasa, aunque sea por encima.",
  nombre: "¿Me dice su nombre, por favor?",
  telefono: "¿En qué teléfono le puede llamar el técnico?",
  zona: "¿En qué zona o dirección es el trabajo?",
  urgencia: "¿Es urgente para hoy, puede esperar a esta semana o lo que quiere es un presupuesto?",
  confirmar: "",
  corregir: "Dígame el dato correcto, por ejemplo: «mi teléfono es 600 00 00 00».",
  fin: "",
};

function siguientePaso(d: Datos): Paso {
  const falta = ORDEN.find((k) => !d[k]);
  return falta ? PASO_DE[falta] : "confirmar";
}

export const OFICIO_TXT: Record<Oficio, string> = { fontaneria: "Fontanería", electricidad: "Electricidad", climatizacion: "Climatización", cerrajeria: "Cerrajería", otro: "Otro" };

export const PRIORIDAD_TXT: Record<Prioridad, string> = { urgente: "Urgente (hoy)", "esta-semana": "Esta semana", presupuesto: "Presupuesto" };

function resumenConfirmar(d: Datos): string {
  return `Le resumo: ${d.nombre}, teléfono ${d.telefono}, en ${d.zona}. ${d.problema}. Prioridad: ${PRIORIDAD_TXT[d.prioridad!].toLowerCase()}. ¿Está todo bien?`;
}

/** Interpreta la respuesta del cliente al paso actual. Devuelve los datos nuevos o `null` si no se entiende. */
function interpretarPaso(paso: Paso, t: string, d: Datos): Datos | null {
  const extra = extraer(t, d);
  switch (paso) {
    case "problema": {
      const limpio = t.trim();
      if (limpio.length < 4) return null;
      return { ...extra, problema: recortarProblema(limpio) };
    }
    case "nombre": {
      const nombre = extraerNombre(t, true);
      return nombre ? { ...extra, nombre } : extra.nombre ? extra : null;
    }
    case "telefono":
      return extra.telefono ? extra : null;
    case "zona": {
      const zona = extra.zona ?? extraerZona(t, true);
      return zona ? { ...extra, zona } : null;
    }
    case "urgencia": {
      const p = detectarPrioridad(t);
      if (p) return { ...extra, prioridad: p };
      const sn = siNo(t);
      if (sn === true) return { ...extra, prioridad: "urgente" };
      if (sn === false) return { ...extra, prioridad: "esta-semana" };
      return null;
    }
    default:
      return extra;
  }
}

function recortarProblema(t: string): string {
  const s = t.replace(/\s+/g, " ").replace(/^(hola|buenas|buenos dias|buenos días)[,.\s]+/i, "");
  const frase = s.charAt(0).toUpperCase() + s.slice(1);
  return frase.length > 220 ? `${frase.slice(0, 217)}…` : frase.replace(/[.\s]+$/, "");
}

/** Un turno de conversación: recibe el texto del cliente y devuelve el estado nuevo con la respuesta añadida. */
export function responder(estado: Estado, entrada: string): Estado {
  const texto = entrada.trim();
  if (!texto || estado.paso === "fin") return estado;
  const historial: Mensaje[] = [...estado.historial, { de: "cliente", texto }];
  let { datos, seguridad } = estado;
  let paso: Paso = estado.paso;
  const decir: string[] = [];

  const nuevaSeg = avisoSeguridad(texto);
  if (nuevaSeg && nuevaSeg !== seguridad) {
    seguridad = nuevaSeg;
    decir.push(nuevaSeg);
  }

  if (paso === "confirmar") {
    const sn = siNo(texto);
    const corregido = extraer(texto, datos, true);
    const cambio = JSON.stringify(corregido) !== JSON.stringify(datos);
    if (sn === true && !cambio) {
      decir.push(`Perfecto, ${datos.nombre?.split(" ")[0]}. Le paso el aviso al técnico ahora mismo${datos.prioridad === "urgente" ? " como urgente" : ""} y le llamará al ${datos.telefono}. Gracias por llamar a ${NEGOCIO}.`);
      return { paso: "fin", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad };
    }
    if (cambio) {
      datos = corregido;
      decir.push(`Corregido. ${resumenConfirmar(datos)}`);
      return { paso: "confirmar", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad };
    }
    decir.push(PREGUNTA.corregir);
    return { paso: "corregir", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad };
  }

  if (paso === "corregir") {
    const corregido = extraer(texto, datos, true);
    if (JSON.stringify(corregido) === JSON.stringify(datos)) {
      // Si no reconocemos el dato, entendemos que corrige el problema descrito.
      corregido.problema = recortarProblema(texto);
    }
    datos = corregido;
    decir.push(`Corregido. ${resumenConfirmar(datos)}`);
    return { paso: "confirmar", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad };
  }

  const nuevos = interpretarPaso(paso, texto, datos);
  if (!nuevos && paso !== "nombre" && PATRON_NOMBRE.test(texto)) {
    const n = extraerNombre(texto);
    if (n) {
      datos = { ...datos, nombre: n };
      decir.push(`Perdone, ${n.split(" ")[0]}, lo corrijo. ${PREGUNTA[paso]}`);
      return { paso, datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad };
    }
  }
  if (!nuevos) {
    decir.push(paso === "telefono" ? "Perdone, no he entendido bien el número. ¿Me lo repite? Son nueve cifras." : `Perdone, no le he entendido. ${PREGUNTA[paso]}`);
    return { paso, datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad };
  }
  datos = { ...nuevos, oficio: nuevos.oficio ?? datos.oficio };
  paso = siguientePaso(datos);
  if (paso === "confirmar") decir.push(resumenConfirmar(datos));
  else decir.push(acuse(estado.paso, datos) + PREGUNTA[paso]);
  return { paso, datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad };
}

function acuse(pasoAnterior: Paso, d: Datos): string {
  if (pasoAnterior === "problema") return d.prioridad === "urgente" ? "Entendido, lo marco como urgente. " : "Entendido. ";
  if (pasoAnterior === "nombre" && d.nombre) return `Gracias, ${d.nombre.split(" ")[0]}. `;
  return "Apuntado. ";
}

/* ---------------------------------------------------------------- salida */

export function crearAviso(d: Datos, seguridad: string | null, ahora = new Date()): Aviso | null {
  if (!d.nombre || !d.telefono || !d.zona || !d.problema || !d.prioridad) return null;
  const id = `AV-${ahora.toISOString().slice(2, 10).replace(/-/g, "")}-${String(ahora.getHours()).padStart(2, "0")}${String(ahora.getMinutes()).padStart(2, "0")}`;
  return {
    id,
    creado: ahora.toISOString(),
    nombre: d.nombre,
    telefono: d.telefono,
    zona: d.zona,
    problema: d.problema,
    oficio: d.oficio ?? "otro",
    prioridad: d.prioridad,
    aviso_seguridad: seguridad,
  };
}

const ICONO: Record<Prioridad, string> = { urgente: "🔴 URGENTE", "esta-semana": "🟡 Esta semana", presupuesto: "🔵 Presupuesto" };

/** El mensaje corto que le llegaría al dueño al móvil. */
export function resumenDueno(a: Aviso): string {
  return [
    `${ICONO[a.prioridad]} · Nuevo aviso ${a.id}`,
    `${a.nombre} · ${a.telefono}`,
    `Zona: ${a.zona}`,
    `Qué pasa: ${a.problema}`,
    a.aviso_seguridad ? "Se le han dado indicaciones de seguridad." : null,
    a.prioridad === "urgente" ? "Llámale en cuanto puedas." : a.prioridad === "presupuesto" ? "Quiere presupuesto: llámale para concretar visita." : "Puede esperar a esta semana.",
  ]
    .filter(Boolean)
    .join("\n");
}

/* ---------------------------------------------------------------- esquema */

const PRIORIDADES: readonly Prioridad[] = ["urgente", "esta-semana", "presupuesto"];
const OFICIOS_VALIDOS: readonly Oficio[] = ["fontaneria", "electricidad", "climatizacion", "cerrajeria", "otro"];

/** Esquema JSON del aviso (para pedir salida estructurada al LLM). */
export const ESQUEMA_AVISO = {
  type: "object",
  additionalProperties: false,
  required: ["nombre", "telefono", "zona", "problema", "oficio", "prioridad"],
  properties: {
    nombre: { type: "string", minLength: 2, maxLength: 80 },
    telefono: { type: "string", pattern: "^[6789]\\d{2} \\d{2} \\d{2} \\d{2}$" },
    zona: { type: "string", minLength: 2, maxLength: 120 },
    problema: { type: "string", minLength: 4, maxLength: 240 },
    oficio: { type: "string", enum: OFICIOS_VALIDOS },
    prioridad: { type: "string", enum: PRIORIDADES },
  },
} as const;

export type ResultadoValidacion<T> = { ok: true; valor: T } | { ok: false; errores: string[] };

/** Valida (sin dependencias) que un objeto cumple `ESQUEMA_AVISO`. Normaliza el teléfono. */
export function validarDatosAviso(x: unknown): ResultadoValidacion<Required<Datos>> {
  const e: string[] = [];
  if (!x || typeof x !== "object") return { ok: false, errores: ["no es un objeto"] };
  const o = x as Record<string, unknown>;
  const str = (k: string, min: number, max: number) => {
    const v = o[k];
    if (typeof v !== "string" || v.trim().length < min || v.length > max) e.push(`${k}: texto de ${min} a ${max} caracteres`);
    return typeof v === "string" ? v.trim() : "";
  };
  const nombre = str("nombre", 2, 80);
  const zona = str("zona", 2, 120);
  const problema = str("problema", 4, 240);
  const telefono = typeof o.telefono === "string" ? extraerTelefono(o.telefono) : undefined;
  if (!telefono) e.push("telefono: número español de 9 cifras");
  const oficio = o.oficio as Oficio;
  if (!OFICIOS_VALIDOS.includes(oficio)) e.push(`oficio: uno de ${OFICIOS_VALIDOS.join(", ")}`);
  const prioridad = o.prioridad as Prioridad;
  if (!PRIORIDADES.includes(prioridad)) e.push(`prioridad: uno de ${PRIORIDADES.join(", ")}`);
  const extra = Object.keys(o).filter((k) => !(k in ESQUEMA_AVISO.properties));
  if (extra.length) e.push(`campos no permitidos: ${extra.join(", ")}`);
  if (e.length) return { ok: false, errores: e };
  return { ok: true, valor: { nombre, telefono: telefono!, zona, problema, oficio, prioridad } };
}
