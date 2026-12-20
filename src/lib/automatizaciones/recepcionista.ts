/**
 * Demo 1 · Recepcionista telefónica para instaladores.
 * Motor de guion con reglas (modo demo, sin clave): funciones puras, sin estado global.
 * El mismo esquema (`validarAviso`) valida la salida del LLM en `integrations/`.
 */
import { capitalizar, contiene, normalizar, siNo } from "./texto";

export type Idioma = "es" | "en";

export const NEGOCIO = "Fontanería Ejemplo";
export const NEGOCIO_EN = "Example Plumbing";
export const negocio = (lang: Idioma = "es") => (lang === "en" ? NEGOCIO_EN : NEGOCIO);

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

export type Estado = { paso: Paso; datos: Datos; historial: Mensaje[]; seguridad: string | null; lang?: Idioma };

export const SALUDO = `${NEGOCIO}, buenos días. Ahora mismo el técnico está en una obra; yo tomo nota y le paso el aviso. ¿Qué le ocurre?`;
export const SALUDO_EN = `${NEGOCIO_EN}, good morning. The technician is on a job right now, so I'll take your details and pass them on. What's the problem?`;

export function inicio(lang: Idioma = "es"): Estado {
  return { paso: "problema", datos: {}, historial: [{ de: "recepcion", texto: lang === "en" ? SALUDO_EN : SALUDO }], seguridad: null, ...(lang === "en" ? { lang } : {}) };
}

/* ---------------------------------------------------------------- extracción */

/** Teléfono español: 9 cifras que empiezan por 6, 7, 8 o 9, con o sin +34 y espacios. */
export function extraerTelefono(t: string, lang: Idioma = "es"): string | undefined {
  const compact = t.replace(/[\s.\-()]/g, "");
  const m = compact.match(/(?:\+34|0034)?([6789]\d{8})(?!\d)/);
  if (m && (lang === "es" || !/(?:\+|00)(?!34)\d/.test(compact))) {
    const d = m[1];
    return `${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}`;
  }
  if (lang === "en") return telefonoInternacional(compact);
  return undefined;
}

/** En inglés también vale un número internacional (+44 7700 900123) o nacional de 10-11 cifras (07700 900123). */
function telefonoInternacional(compact: string): string | undefined {
  const intl = compact.match(/(?:\+|00)(\d{9,15})(?!\d)/);
  if (intl) {
    const d = intl[1];
    return `+${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}`;
  }
  const nac = compact.match(/(?<!\d)(0\d{10}|[2-9]\d{9})(?!\d)/);
  if (nac) {
    const d = nac[1];
    return d.length === 11 ? `${d.slice(0, 5)} ${d.slice(5)}` : `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  }
  return undefined;
}

const PATRON_NOMBRE = /\b(?:me llamo|mi nombre es|soy|my name is|my name's|i'm|i am|this is|it's|name's)\s+([a-záéíóúüñ]+(?:\s+[a-záéíóúüñ]+){0,2})/i;
const NO_NOMBRE = new Set([
  "el", "la", "de", "del", "que", "un", "una", "y", "en", "con", "por", "vecino", "vecina", "cliente", "yo",
  "the", "a", "an", "and", "from", "in", "at", "on", "with", "calling", "ringing", "here", "not", "so", "really", "having", "just", "about", "looking", "trying", "your", "my", "tenant", "neighbour", "neighbor", "customer", "again",
]);

const TECLEO = ["asdf", "qwer", "zxcv", "hjkl"];
const NO_SON_NOMBRES = ["test", "prueba", "nada", "nose", "no se", "nadie", "ninguno", "hola", "hello", "hi", "nobody", "none", "nothing", "yes", "no"];

/** «asdf», «qwerty», «xxx», palabras sin vocales… no son nombres. */
export function pareceBasura(nombre: string): boolean {
  const n = normalizar(nombre);
  if (TECLEO.some((t) => n.startsWith(t)) || NO_SON_NOMBRES.includes(n)) return true;
  return n.split(" ").some((w) => (w.length >= 3 && !/[aeiouy]/.test(w)) || /(.)\1\1/.test(w));
}

/** En inglés, «I'm…», «it's…» o «this is…» solo introducen un nombre si va en mayúscula («I'm locked out» no es un nombre). */
const AMBIGUOS = /\b(?:i'm|i am|it's|this is|name's)\s+([a-záéíóúüñ]+)/i;

export function extraerNombre(t: string, libre = false): string | undefined {
  const m = t.match(PATRON_NOMBRE);
  let cand = m?.[1];
  const amb = t.match(AMBIGUOS);
  if (cand && amb && amb[1] === cand.split(/\s+/)[0] && !/^[A-ZÁÉÍÓÚÑ]/.test(amb[1])) cand = undefined;
  if (!cand && libre) {
    const limpio = t.replace(/^(hola|buenas|buenos dias|buenos días|pues|vale|si|sí|hi|hello|hey|yes|yeah|sure|ok|it's|its)[,\s]+/i, "").trim();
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

/** «Calle Mayor 3, Telde», «c/ Triana 12», «12 High Street»: una dirección dicha en cualquier momento. */
const VIA = /\b(calle|c\/|avda\.?|avenida|plaza|paseo|camino|carretera|ctra\.?|urbanizaci[oó]n|urb\.|barrio|street|st\.|road|rd\.|avenue|ave\.|lane|drive|way|close)\b/i;

export function extraerDireccion(t: string): string | undefined {
  if (!VIA.test(t)) return undefined;
  const trozo = t
    .split(/[.;!?\n]|\b(?:y|and)\s+(?:mi|my)\b/i)
    .find((x) => VIA.test(x))
    ?.replace(/^.*?\b(?:es en|vivo en|estoy en|en la|en el|en|is at|i live at|i live on|at|on|the address is|la direcci[oó]n es)\s+(?=(?:la\s+|el\s+)?(?:calle|c\/|avda|avenida|plaza|paseo|camino|carretera|ctra|urb|barrio|\d))/i, "")
    .replace(/^(?:la|el)\s+/i, "")
    .trim();
  return trozo && trozo.length >= 5 && trozo.length <= 120 ? trozo.charAt(0).toUpperCase() + trozo.slice(1) : undefined;
}

export function extraerZona(t: string, libre = false): string | undefined {
  const n = ` ${normalizar(t)} `;
  const conocida = [...ZONAS].sort((a, b) => b.length - a.length).find((z) => n.includes(` ${normalizar(z)} `));
  if (conocida) return conocida;
  const alias = Object.keys(ALIAS_ZONA).find((a) => n.includes(` ${a} `));
  if (alias) return ALIAS_ZONA[alias];
  if (libre) {
    const limpio = t
      .replace(/^(en|estoy en|vivo en|es en|por|la direccion es|la dirección es|in|at|i'm in|i am in|i live in|it's in|its in|the address is|address is|address:)\s+/i, "")
      .trim();
    if (limpio.length >= 3) return limpio.charAt(0).toUpperCase() + limpio.slice(1);
  }
  return undefined;
}

// El orden importa: lo más específico primero («el aire acondicionado gotea» es climatización).
const OFICIOS: [Oficio, string[]][] = [
  ["climatizacion", ["aire acondicionado", "el aire", "split", "climatizacion", "calefaccion", "bomba de calor", "air conditioning", "air con", "aircon", "ac unit", "heating", "heat pump", "hvac"]],
  ["cerrajeria", ["cerradura", "bombin", "cerrado fuera", "me he quedado fuera", "no puedo entrar", "no abre la puerta", "llaves dentro", "la llave dentro", "lock", "locks", "locked out", "keys inside", "key inside", "can't get in", "cant get in", "locksmith"]],
  ["fontaneria", ["agua", "grifo*", "tuberia*", "fuga", "gotea*", "cisterna", "desague", "atasc*", "termo", "inod*", "vater", "fregadero", "humedad*", "calentador", "caneria*", "bajante", "llave de paso", "water", "tap", "taps", "faucet*", "pipe*", "leak*", "drip*", "toilet*", "drain*", "blocked", "clogged", "sink", "boiler", "water heater", "flood*", "shower"]],
  ["electricidad", ["luz", "enchufe*", "diferencial", "cuadro electrico", "chispa*", "cable*", "plomos", "salta", "electric*", "power", "socket*", "outlet*", "fuse*", "breaker", "tripping", "trips", "wiring", "spark*", "lights"]],
];

export function detectarOficio(t: string): Oficio | undefined {
  return OFICIOS.find(([, k]) => contiene(t, k))?.[0];
}

const URGENTE = [
  "urgente", "urgencia", "ya mismo", "cuanto antes", "ahora mismo", "inund*", "se sale el agua", "sale agua", "sale el agua", "se me sale", "saliendo agua", "chorro",
  "reventad*", "revent*", "no tengo luz", "sin luz", "no tengo agua", "sin agua", "chispa*", "humo", "olor a gas", "huele a gas",
  "cerrado fuera", "no puedo entrar", "me he quedado fuera", "hoy",
  "urgent", "emergency", "asap", "right now", "flood*", "burst", "pouring", "no power", "no electricity", "power is out", "power's out", "no water",
  "spark*", "smoke", "smell gas", "smells of gas", "gas smell", "gas leak", "locked out", "can't get in", "cant get in", "today",
];
const PRESUPUESTO = [
  "presupuesto", "reforma", "instalar", "instalacion nueva", "cambiar el", "cambiar la", "poner un", "poner una", "cuanto costaria", "cuanto cuesta", "precio",
  "quote", "estimate", "how much", "price", "pricing", "install*", "replace", "replacing", "new boiler", "fit a", "fitting",
];
const NO_URGENTE = [
  "esta semana", "no es urgente", "puede esperar", "cuando pueda", "sin prisa", "no corre prisa", "otro dia", "la semana que viene",
  "this week", "not urgent", "can wait", "no rush", "whenever", "next week", "no hurry", "it can wait",
];

export function detectarPrioridad(t: string): Prioridad | undefined {
  if (contiene(t, ["no es urgente", "no corre prisa", "not urgent", "no rush", "no hurry", "isn't urgent", "not an emergency"])) return contiene(t, PRESUPUESTO) ? "presupuesto" : "esta-semana";
  if (contiene(t, URGENTE)) return "urgente";
  if (contiene(t, PRESUPUESTO)) return "presupuesto";
  if (contiene(t, NO_URGENTE)) return "esta-semana";
  return undefined;
}

const AGUA_SALIENDO = [
  "inund*", "revent*", "chorro", "se sale el agua", "sale agua", "sale el agua", "se me sale", "sale mucha agua", "saliendo agua", "esta saliendo agua", "pierde agua", "perdiendo agua",
  "fuga de agua", "salta el agua", "se esta saliendo", "flood*", "burst", "pouring", "gushing", "water everywhere", "leaking everywhere",
];

/** Avisos de seguridad que la recepcionista debe dar antes que cualquier otra cosa. */
export function avisoSeguridad(t: string, lang: Idioma = "es"): string | null {
  const en = lang === "en";
  if (contiene(t, ["gas", "huele a gas", "olor a gas", "smell gas", "smells of gas", "gas smell", "gas leak", "smell of gas"]))
    return en
      ? "If you can smell gas: don't switch any lights or appliances on or off, open the windows, leave the property and call 112 (or your local emergency number)."
      : "Si huele a gas: no encienda ni apague luces ni aparatos, abra ventanas, salga de la vivienda y llame al 112.";
  if (contiene(t, ["humo", "fuego", "chispa*", "quemado", "smoke", "fire", "spark*", "burning"]))
    return en
      ? "If there's smoke, sparks or a burning smell: don't touch the appliance, switch off the main breaker only if it's safe to do so and, if there's a fire, call 112 (or your local emergency number)."
      : "Si hay humo, chispas o olor a quemado: no toque el aparato, baje el interruptor general solo si puede hacerlo sin riesgo y, si hay fuego, llame al 112.";
  if (contiene(t, AGUA_SALIENDO))
    return en ? "Until the technician arrives, turn off the main water valve (stopcock) if you can." : "Mientras llega el técnico, cierre la llave de paso general del agua si puede.";
  return null;
}

/** Saca todo lo que se pueda de un mensaje, sin pisar datos que ya teníamos (salvo `forzar`). */
export function extraer(t: string, previos: Datos, forzar = false, lang: Idioma = "es"): Datos {
  const d: Datos = { ...previos };
  const put = <K extends keyof Datos>(k: K, v: Datos[K] | undefined) => {
    if (v !== undefined && (forzar || d[k] === undefined)) d[k] = v;
  };
  put("telefono", extraerTelefono(t, lang));
  const explicito = extraerNombre(t);
  if (explicito && PATRON_NOMBRE.test(t) && extraerNombre(t) !== undefined) d.nombre = explicito;
  else put("nombre", explicito);
  put("zona", extraerDireccion(t) ?? extraerZona(t));
  put("oficio", detectarOficio(t));
  put("prioridad", detectarPrioridad(t));
  return d;
}

/* ---------------------------------------------------------------- diálogo */

const ORDEN: (keyof Datos)[] = ["problema", "nombre", "telefono", "zona", "prioridad"];
const PASO_DE: Record<string, Paso> = { problema: "problema", nombre: "nombre", telefono: "telefono", zona: "zona", prioridad: "urgencia" };

const PREGUNTAS: Record<Idioma, Record<Paso, string>> = {
  es: {
    problema: "Cuénteme qué le pasa, aunque sea por encima.",
    nombre: "¿Me dice su nombre, por favor?",
    telefono: "¿En qué teléfono le puede llamar el técnico?",
    zona: "¿En qué zona o dirección es el trabajo?",
    urgencia: "¿Es urgente para hoy, puede esperar a esta semana o lo que quiere es un presupuesto?",
    confirmar: "",
    corregir: "Dígame el dato correcto, por ejemplo: «mi teléfono es 600 00 00 00».",
    fin: "",
  },
  en: {
    problema: "Tell me what's happening, even roughly.",
    nombre: "Could I have your name, please?",
    telefono: "What number can the technician call you on?",
    zona: "What area or address is the job at?",
    urgencia: "Is it urgent for today, can it wait until this week, or are you after a quote?",
    confirmar: "",
    corregir: "Tell me the correct detail, for example: “my number is 07700 900123”.",
    fin: "",
  },
};

/** Frases sueltas de la recepcionista en cada idioma. */
const FR = {
  es: {
    fin: (n: string, urg: boolean, tel: string) => `Perfecto, ${n}. Le paso el aviso al técnico ahora mismo${urg ? " como urgente" : ""} y le llamará al ${tel}. Gracias por llamar a ${NEGOCIO}.`,
    corregido: "Corregido.",
    corrigeNombre: (n: string) => `Perdone, ${n}, lo corrijo.`,
    noNumero: "Perdone, no he entendido bien el número. ¿Me lo repite? Son nueve cifras.",
    noEntiendo: "Perdone, no le he entendido.",
    hola: "¡Hola!",
    siONo: "¿Está todo bien? Dígame sí o no, o el dato que haya que cambiar.",
    urgente: "Entendido, lo marco como urgente. ",
    entendido: "Entendido. ",
    gracias: (n: string) => `Gracias, ${n}. `,
    apuntado: "Apuntado. ",
    resumen: (d: Datos) => `Le resumo: ${d.nombre}, teléfono ${d.telefono}, en ${d.zona}. ${d.problema}. Prioridad: ${PRIORIDAD_TXT[d.prioridad!].toLowerCase()}. ¿Está todo bien?`,
  },
  en: {
    fin: (n: string, urg: boolean, tel: string) => `Perfect, ${n}. I'm passing this to the technician now${urg ? " as urgent" : ""} and they'll call you on ${tel}. Thanks for calling ${NEGOCIO_EN}.`,
    corregido: "Corrected.",
    corrigeNombre: (n: string) => `Sorry, ${n}, let me fix that.`,
    noNumero: "Sorry, I didn't catch the number. Could you repeat it?",
    noEntiendo: "Sorry, I didn't understand.",
    hola: "Hello!",
    siONo: "Is that all correct? Just say yes or no, or tell me what to change.",
    urgente: "Got it, I'll mark it as urgent. ",
    entendido: "Got it. ",
    gracias: (n: string) => `Thanks, ${n}. `,
    apuntado: "Noted. ",
    resumen: (d: Datos) => `Let me read that back: ${d.nombre}, phone ${d.telefono}, in ${d.zona}. ${d.problema}. Priority: ${PRIORIDAD_EN[d.prioridad!].toLowerCase()}. Is that all correct?`,
  },
};

function siguientePaso(d: Datos): Paso {
  const falta = ORDEN.find((k) => !d[k]);
  return falta ? PASO_DE[falta] : "confirmar";
}

export const OFICIO_TXT: Record<Oficio, string> = { fontaneria: "Fontanería", electricidad: "Electricidad", climatizacion: "Climatización", cerrajeria: "Cerrajería", otro: "Otro" };

export const PRIORIDAD_TXT: Record<Prioridad, string> = { urgente: "Urgente (hoy)", "esta-semana": "Esta semana", presupuesto: "Presupuesto" };
export const OFICIO_EN: Record<Oficio, string> = { fontaneria: "Plumbing", electricidad: "Electrical", climatizacion: "HVAC", cerrajeria: "Locksmith", otro: "Other" };
export const PRIORIDAD_EN: Record<Prioridad, string> = { urgente: "Urgent (today)", "esta-semana": "This week", presupuesto: "Quote" };
export const oficioTxt = (o: Oficio, lang: Idioma = "es") => (lang === "en" ? OFICIO_EN : OFICIO_TXT)[o];
export const prioridadTxt = (p: Prioridad, lang: Idioma = "es") => (lang === "en" ? PRIORIDAD_EN : PRIORIDAD_TXT)[p];

const resumenConfirmar = (d: Datos, lang: Idioma) => FR[lang].resumen(d);

/** Interpreta la respuesta del cliente al paso actual. Devuelve los datos nuevos o `null` si no se entiende. */
function interpretarPaso(paso: Paso, t: string, d: Datos, lang: Idioma): Datos | null {
  const extra = extraer(t, d, false, lang);
  switch (paso) {
    case "problema": {
      if (!describeProblema(t)) return null;
      return { ...extra, problema: recortarProblema(limpiarProblema(t)) };
    }
    case "nombre": {
      const nombre = extraerNombre(t, true);
      return nombre ? { ...extra, nombre } : extra.nombre ? extra : null;
    }
    case "telefono":
      return extra.telefono ? extra : null;
    case "zona": {
      if (extra.zona) return extra;
      // «Sí, es urgente», «mi teléfono es…» o una presentación no son una zona
      const pareceOtraCosa = detectarPrioridad(t) || siNo(t) !== null || extraerTelefono(t, lang) || PATRON_NOMBRE.test(t) || detectarOficio(t);
      const zona = pareceOtraCosa ? undefined : extraerZona(t, true);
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

/** Quita del mensaje el saludo, la presentación («me llamo Pedro Suárez»), el teléfono y la dirección. */
export function limpiarProblema(t: string): string {
  return t
    .replace(/^(hola|buenas|buenos d[ií]as|buenas tardes|hi|hello|hey|good morning|good afternoon|good evening)(\s+there)?[,.!\s]*/i, "")
    .replace(/^(mira|oiga|oye|pues|bueno|verá|vera|look|well|so|right)[,.\s]+/i, "")
    .replace(/\b(me llamo|mi nombre es|soy|my name is|my name's|i'm|i am|this is|it's)\s+[A-ZÁÉÍÓÚÑ][\wáéíóúñ'-]*(\s+[A-ZÁÉÍÓÚÑ][\wáéíóúñ'-]*){0,2}\s*[,.;]?/g, " ")
    .replace(/\b(mi (tel[eé]fono|n[uú]mero|m[oó]vil) es( el)?|my (phone|number|mobile)( number)? is|ll[aá]mame al|call me on)\s*/gi, " ")
    .replace(/(?:\+|00)?\d[\d\s.-]{7,}\d/g, " ")
    .replace(/\b(llamo desde|te llamo desde|i'm in|i am in|i live in|vivo en|estoy en)\s+[A-ZÁÉÍÓÚÑ][\wáéíóúñ]*(\s+(de|del|la|las|los|el|[A-ZÁÉÍÓÚÑ][\wáéíóúñ]*))*\s*[,.;]?/g, " ")
    .replace(/\s+([,.;])/g, "$1")
    .replace(/^[\s,.;:y]+|^(and|y)\s+/i, "")
    .replace(/\s+/g, " ")
    .replace(/[\s,;]+$/, "")
    .trim();
}

const VACIAS = new Set(["hola", "buenas", "si", "no", "vale", "pues", "que", "y", "el", "la", "de", "a", "hi", "hello", "hey", "yes", "ok", "so", "and", "the", "um", "eh", "gracias", "thanks", "llamaba", "calling", "te", "le", "por", "for", "about"]);

/** ¿Describe un problema o solo es un saludo o una presentación? */
export function describeProblema(t: string): boolean {
  const resto = limpiarProblema(t);
  if (!resto) return false;
  if (detectarOficio(resto) || detectarPrioridad(resto) || avisoSeguridad(resto)) return true;
  return normalizar(resto).split(" ").filter((w) => w.length > 1 && !VACIAS.has(w)).length >= 3;
}

function recortarProblema(t: string): string {
  const s = t.replace(/\s+/g, " ").replace(/^(hola|buenas|buenos dias|buenos días|hi|hello|hey|good morning|good afternoon|good evening)(\s+there)?[,.!\s]+/i, "");
  const frase = s.charAt(0).toUpperCase() + s.slice(1);
  return frase.length > 220 ? `${frase.slice(0, 217)}…` : frase.replace(/[.\s]+$/, "");
}

/** Un turno de conversación: recibe el texto del cliente y devuelve el estado nuevo con la respuesta añadida. */
export function responder(estado: Estado, entrada: string): Estado {
  const texto = entrada.trim();
  if (!texto || estado.paso === "fin") return estado;
  const historial: Mensaje[] = [...estado.historial, { de: "cliente", texto }];
  const lang: Idioma = estado.lang ?? "es";
  const f = FR[lang];
  const PREGUNTA = PREGUNTAS[lang];
  const sigue = (e: Omit<Estado, "lang">): Estado => (estado.lang ? { ...e, lang: estado.lang } : e);
  let { datos, seguridad } = estado;
  let paso: Paso = estado.paso;
  const decir: string[] = [];

  const nuevaSeg = avisoSeguridad(texto, lang);
  if (nuevaSeg && nuevaSeg !== seguridad) {
    seguridad = nuevaSeg;
    decir.push(nuevaSeg);
  }

  if (paso === "confirmar") {
    const sn = siNo(texto);
    const corregido = extraer(texto, datos, true, lang);
    const cambio = JSON.stringify(corregido) !== JSON.stringify(datos);
    if (sn === true && !cambio) {
      decir.push(f.fin(datos.nombre?.split(" ")[0] ?? "", datos.prioridad === "urgente", datos.telefono ?? ""));
      return sigue({ paso: "fin", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
    }
    if (cambio) {
      datos = corregido;
      decir.push(`${f.corregido} ${resumenConfirmar(datos, lang)}`);
      return sigue({ paso: "confirmar", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
    }
    if (sn === null) {
      decir.push(f.siONo);
      return sigue({ paso: "confirmar", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
    }
    decir.push(PREGUNTA.corregir);
    return sigue({ paso: "corregir", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
  }

  if (paso === "corregir") {
    const corregido = extraer(texto, datos, true, lang);
    const sinCambios = JSON.stringify(corregido) === JSON.stringify(datos);
    if (sinCambios && siNo(texto) === true) {
      decir.push(f.fin(datos.nombre?.split(" ")[0] ?? "", datos.prioridad === "urgente", datos.telefono ?? ""));
      return sigue({ paso: "fin", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
    }
    if (sinCambios && !describeProblema(texto)) {
      decir.push(PREGUNTA.corregir);
      return sigue({ paso: "corregir", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
    }
    if (sinCambios) {
      // Si no reconocemos el dato, entendemos que corrige el problema descrito.
      corregido.problema = recortarProblema(texto);
    }
    datos = corregido;
    decir.push(`${f.corregido} ${resumenConfirmar(datos, lang)}`);
    return sigue({ paso: "confirmar", datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
  }

  let nuevos = interpretarPaso(paso, texto, datos, lang);
  // El problema puede llegar en cualquier momento («me llamo Pedro» → «se me ha roto el grifo»)
  if (nuevos && !nuevos.problema && paso !== "problema" && describeProblema(texto) && !PATRON_NOMBRE.test(texto.split(/[,.]/)[0] ?? "")) {
    nuevos = { ...nuevos, problema: recortarProblema(limpiarProblema(texto)) };
  }
  // (si corrige un nombre que ya teníamos, lo gestiona el bloque siguiente con «Perdone, …, lo corrijo»)
  if (!nuevos && !(datos.nombre && PATRON_NOMBRE.test(texto) && extraerNombre(texto))) {
    const extra = extraer(texto, datos, false, lang);
    if (!extra.problema && paso !== "problema" && describeProblema(texto)) extra.problema = recortarProblema(limpiarProblema(texto));
    const aprendido = (Object.keys(extra) as (keyof Datos)[]).filter((k) => k !== "oficio" && extra[k] !== datos[k]);
    if (aprendido.length) {
      datos = { ...extra, oficio: extra.oficio ?? datos.oficio };
      const sig = siguientePaso(datos);
      const nombre = aprendido.includes("nombre") && datos.nombre ? datos.nombre.split(" ")[0] : null;
      const ack = nombre ? f.gracias(nombre) : f.apuntado;
      if (sig === "confirmar") decir.push(resumenConfirmar(datos, lang));
      else decir.push(ack + (sig === "problema" ? PREGUNTAS[lang].problema : PREGUNTA[sig]));
      return sigue({ paso: sig, datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
    }
  }
  if (!nuevos && paso !== "nombre" && PATRON_NOMBRE.test(texto)) {
    const n = extraerNombre(texto);
    if (n) {
      datos = { ...datos, nombre: n };
      decir.push(`${f.corrigeNombre(n.split(" ")[0])} ${PREGUNTA[paso]}`);
      return sigue({ paso, datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
    }
  }
  const soloSaludo = /^(hola|buenas|buenos d[ií]as|buenas tardes|hi|hello|hey|good morning|good afternoon|good evening)(\s+there)?[\s,.!]*$/i.test(texto);
  if (!nuevos) {
    decir.push(soloSaludo ? `${f.hola} ${PREGUNTA[paso]}` : paso === "telefono" ? f.noNumero : `${f.noEntiendo} ${PREGUNTA[paso]}`);
    return sigue({ paso, datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
  }
  datos = { ...nuevos, oficio: nuevos.oficio ?? datos.oficio };
  paso = siguientePaso(datos);
  if (paso === "confirmar") decir.push(resumenConfirmar(datos, lang));
  else decir.push(acuse(estado.paso, datos, lang) + PREGUNTA[paso]);
  return sigue({ paso, datos, historial: [...historial, { de: "recepcion", texto: decir.join(" ") }], seguridad });
}

function acuse(pasoAnterior: Paso, d: Datos, lang: Idioma): string {
  const f = FR[lang];
  if (pasoAnterior === "problema") return d.prioridad === "urgente" ? f.urgente : f.entendido;
  if (pasoAnterior === "nombre" && d.nombre) return f.gracias(d.nombre.split(" ")[0]);
  return f.apuntado;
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
const ICONO_EN: Record<Prioridad, string> = { urgente: "🔴 URGENT", "esta-semana": "🟡 This week", presupuesto: "🔵 Quote" };

/** El mensaje corto que le llegaría al dueño al móvil. */
export function resumenDueno(a: Aviso, lang: Idioma = "es"): string {
  if (lang === "en")
    return [
      `${ICONO_EN[a.prioridad]} · New job ${a.id}`,
      `${a.nombre} · ${a.telefono}`,
      `Area: ${a.zona}`,
      `Problem: ${a.problema}`,
      a.aviso_seguridad ? "Safety advice was given." : null,
      a.prioridad === "urgente" ? "Call them as soon as you can." : a.prioridad === "presupuesto" ? "Wants a quote: call to arrange a visit." : "Can wait until this week.",
    ]
      .filter(Boolean)
      .join("\n");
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
