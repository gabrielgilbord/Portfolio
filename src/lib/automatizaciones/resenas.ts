/**
 * Demo 5 · Petición de reseñas al terminar un trabajo.
 *
 * Nota de diseño: las normas de Google prohíben pedir reseñas solo a los clientes contentos
 * («review gating»). Por eso el primer mensaje lleva el enlace a todos los clientes y, además,
 * invita a contar si algo fue mal. Si el cliente responde con una queja, no se le insiste con
 * el recordatorio y se avisa al dueño para que lo arregle.
 */
import { contiene, normalizar } from "./texto";

export type ReglasResenas = {
  /** Horas tras terminar el trabajo hasta el primer mensaje. */
  espera: number;
  /** Horas tras el primer mensaje hasta el recordatorio (único). */
  recordatorio: number;
  /** Franja permitida de envío [desde, hasta) en horas. Fuera de ella se espera a la apertura. */
  franja: [number, number];
};

export const REGLAS_RESENAS: ReglasResenas = { espera: 2, recordatorio: 48, franja: [9, 21] };

export type Trabajo = { cliente: string; trabajo: string; terminado: Date };

export type Sentimiento = "positiva" | "negativa" | "neutra";

export type Evento = {
  cuando: Date;
  tipo: "mensaje" | "recordatorio" | "aviso-dueno" | "gracias" | "fin";
  para: "cliente" | "dueno" | "nadie";
  texto: string;
};

/** Enlace de ejemplo (dominio reservado): en un negocio real sería el de su ficha de Google. */
export const ENLACE_RESENA = "https://example.com/resena";

/** Si cae fuera de la franja, pasa a la apertura (de ese día o del siguiente). */
export function ajustarFranja(d: Date, [desde, hasta]: [number, number]): Date {
  const x = new Date(d);
  const h = x.getHours() + x.getMinutes() / 60;
  if (h < desde) x.setHours(desde, 0, 0, 0);
  else if (h >= hasta) {
    x.setDate(x.getDate() + 1);
    x.setHours(desde, 0, 0, 0);
  }
  return x;
}

const horas = (d: Date, h: number) => new Date(d.getTime() + h * 3_600_000);

export type Idioma = "es" | "en";

const NEGATIVAS = [
  // quejas dichas con palabras propias («quedó regular, el grifo hace ruido»)
  "regular", "ruido", "ruidos", "hace ruido", "mejorable", "a medias", "no del todo", "deja que desear", "no me convence", "podria estar mejor",
  "chapuza", "sigue igual", "igual que antes", "no se ha arreglado", "no esta arreglado", "se ha vuelto a", "ha vuelto a", "suelto", "suelta", "flojo", "floja",
  "torcid*", "huele", "olor", "noisy", "noise", "so so", "so-so", "not quite", "could be better", "meh", "still the same", "came back", "half done",
  "botch*", "wobbly", "loose", "smells", "squeak*", "rattl*", "drips", "dripping",
  "bad", "terrible", "awful", "still leaking", "still not", "not working", "doesn't work", "broken", "dirty", "mess", "not happy", "unhappy", "disappointed", "late", "complaint", "problem*", "leaking", "leaks", "issue*", "wrong", "poor",
  "mal", "fatal", "horrible", "desastre", "queja", "reclamacion", "problema*", "sigue goteando", "sigue sin", "vuelve a", "otra vez",
  "no funciona", "no va", "no arranca", "roto", "rota", "estropead*", "decepcion*", "descontent*", "insatisfech*", "caro", "sucio",
  "mancha*", "llego tarde", "llegaron tarde", "vino tarde", "vinieron tarde", "retraso", "con retraso", "no vino", "no ha venido", "no me gusto", "no estoy contento", "no estoy contenta", "gotea", "pierde agua",
];
const POSITIVAS = ["great", "perfect", "thanks", "thank you", "happy", "excellent", "brilliant", "all good", "lovely", "fantastic", "spot on", "awesome", "genial", "perfecto", "perfecta", "muy bien", "bien", "gracias", "contento", "contenta", "estupendo", "excelente", "encantad*", "todo ok", "todo bien", "fenomenal", "de lujo", "un 10"];
const NEGACION_DE_PROBLEMA = ["no problem*", "no issue*", "not bad", "nothing wrong", "ningun problema", "sin problema*", "ni un problema", "no hay problema", "nada mal", "no esta mal", "todo perfecto"];

/** Clasificación por reglas de la respuesta del cliente. Ante la duda, «neutra». */
export function clasificar(texto: string): Sentimiento {
  const n = normalizar(texto);
  if (!n) return "neutra";
  const sinNegaciones = NEGACION_DE_PROBLEMA.reduce((acc, k) => acc.replace(new RegExp(`\\b${k.replace("*", "\\w*")}\\b`, "g"), " ok "), n);
  // «no estoy nada contento», «no quedó bien», «not very happy»: negación delante de una palabra positiva
  if (/\bno\b(?:\s+\S+){0,3}?\s+(content[oa]s?|satisfech[oa]s?|bien|gust[oó]|encantad[oa]|perfect[oa])\b/.test(sinNegaciones)) return "negativa";
  if (/\bnot\b(?:\s+\S+){0,2}?\s+(happy|good|great|satisfied|pleased|fine|right)\b/.test(sinNegaciones)) return "negativa";
  if (contiene(sinNegaciones, NEGATIVAS)) return "negativa";
  if (contiene(sinNegaciones, POSITIVAS) || sinNegaciones !== n) return "positiva";
  return "neutra";
}

const pila = (c: string) => c.split(/\s+/)[0];

/**
 * Una respuesta que no es claramente positiva y dice algo concreto (4 palabras o más) puede ser una queja
 * que las reglas no reconocen. No se insiste con la reseña y el dueño la lee.
 */
export function pideRevision(texto: string): boolean {
  if (clasificar(texto) !== "neutra") return false;
  return normalizar(texto).split(" ").filter((w) => w.length > 1).length >= 4;
}

export function mensajeInicial(t: Trabajo, negocio: string, lang: Idioma = "es"): string {
  if (lang === "en")
    return `Hi ${pila(t.cliente)}, it's ${negocio}: thanks for trusting us with ${t.trabajo.charAt(0).toLowerCase() + t.trabajo.slice(1)}. If you have a minute, a review helps us a lot: ${ENLACE_RESENA}\nAnd if anything isn't right, just reply here and we'll fix it.`;
  return `Hola, ${pila(t.cliente)}. Soy de ${negocio}: gracias por confiar en nosotros para ${t.trabajo.toLowerCase()}. Si tienes un minuto, una reseña nos ayuda muchísimo: ${ENLACE_RESENA}\nY si algo no ha quedado bien, contéstanos aquí y lo arreglamos.`;
}

export function mensajeRecordatorio(t: Trabajo, lang: Idioma = "es"): string {
  if (lang === "en") return `Hi again ${pila(t.cliente)}, a one-time reminder: if you'd like to leave us a review, here's the link: ${ENLACE_RESENA}. Thanks!`;
  return `Hola de nuevo, ${pila(t.cliente)}. Solo te lo recuerdo una vez: si te apetece dejarnos la reseña, está aquí: ${ENLACE_RESENA}. ¡Gracias!`;
}

/**
 * Calcula la secuencia. `respuesta` es lo que contesta el cliente (opcional) y `respondeTrasHoras`
 * cuántas horas después del primer mensaje lo hace.
 */
export function planResenas(t: Trabajo, reglas: ReglasResenas = REGLAS_RESENAS, respuesta?: { texto: string; trasHoras: number }, negocio = "Fontanería Ejemplo", lang: Idioma = "es"): Evento[] {
  const en = lang === "en";
  const primero = ajustarFranja(horas(t.terminado, reglas.espera), reglas.franja);
  const recordatorio = ajustarFranja(horas(primero, reglas.recordatorio), reglas.franja);
  const ev: Evento[] = [{ cuando: primero, tipo: "mensaje", para: "cliente", texto: mensajeInicial(t, negocio, lang) }];

  if (respuesta && respuesta.texto.trim()) {
    const cuando = horas(primero, Math.max(0, respuesta.trasHoras));
    const s = clasificar(respuesta.texto);
    if (cuando < recordatorio) {
      if (s === "negativa") {
        ev.push({
          cuando,
          tipo: "aviso-dueno",
          para: "dueno",
          texto: en
            ? `⚠️ ${t.cliente} isn't happy with “${t.trabajo}”. They said: “${respuesta.texto.trim().slice(0, 200)}”. Call them today. The review reminder won't be sent.`
            : `⚠️ Queja de ${t.cliente} sobre «${t.trabajo}». Dice: «${respuesta.texto.trim().slice(0, 200)}». Llámale hoy. No se le enviará el recordatorio de reseña.`,
        });
        ev.push({ cuando, tipo: "mensaje", para: "cliente", texto: en ? `We're really sorry it isn't right, ${pila(t.cliente)}. I'm passing it to the technician now and they'll call you today to sort it out.` : `Sentimos mucho que no haya quedado bien, ${pila(t.cliente)}. Se lo paso ahora mismo al técnico y te llama hoy para solucionarlo.` });
        ev.push({ cuando, tipo: "fin", para: "nadie", texto: en ? "Sequence stopped: the owner takes it from here." : "Secuencia parada: el dueño se encarga personalmente." });
        return ev;
      }
      if (pideRevision(respuesta.texto)) {
        const dice = respuesta.texto.trim().slice(0, 200);
        ev.push({
          cuando,
          tipo: "aviso-dueno",
          para: "dueno",
          texto: en
            ? `📝 ${t.cliente} replied about “${t.trabajo}”: “${dice}”. It's not clearly positive, so take a look. The review reminder won't be sent.`
            : `📝 ${t.cliente} ha contestado sobre «${t.trabajo}»: «${dice}». No es claramente positivo, así que conviene leerlo. No se le enviará el recordatorio de reseña.`,
        });
        ev.push({ cuando, tipo: "mensaje", para: "cliente", texto: en ? `Thanks for letting us know, ${pila(t.cliente)}. I'm passing it to the technician in case anything needs checking.` : `Gracias por contárnoslo, ${pila(t.cliente)}. Se lo paso al técnico por si hay que revisar algo.` });
        ev.push({ cuando, tipo: "fin", para: "nadie", texto: en ? "Sequence stopped: the owner reads the reply." : "Secuencia parada: el dueño lee la respuesta." });
        return ev;
      }
      ev.push({ cuando, tipo: "gracias", para: "cliente", texto: en ? (s === "positiva" ? `Thank you so much, ${pila(t.cliente)}! We're really glad.` : `Thanks for replying, ${pila(t.cliente)}. Anything else, we're here.`) : s === "positiva" ? `¡Muchas gracias, ${pila(t.cliente)}! Nos alegra mucho.` : `Gracias por contestar, ${pila(t.cliente)}. Cualquier cosa, aquí estamos.` });
      ev.push({ cuando, tipo: "fin", para: "nadie", texto: en ? "The customer already replied: no reminder is sent." : "El cliente ya ha respondido: no se envía recordatorio." });
      return ev;
    }
  }
  ev.push({ cuando: recordatorio, tipo: "recordatorio", para: "cliente", texto: mensajeRecordatorio(t, lang) });
  ev.push({ cuando: recordatorio, tipo: "fin", para: "nadie", texto: en ? "Done: a single reminder and no more follow-ups." : "Fin: un solo recordatorio y no se insiste más." });
  return ev;
}
