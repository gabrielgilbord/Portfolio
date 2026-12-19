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

const NEGATIVAS = [
  "mal", "fatal", "horrible", "desastre", "queja", "reclamacion", "problema*", "sigue goteando", "sigue sin", "vuelve a", "otra vez",
  "no funciona", "no va", "no arranca", "roto", "rota", "estropead*", "decepcion*", "descontent*", "insatisfech*", "caro", "sucio",
  "mancha*", "llego tarde", "vino tarde", "no vino", "no ha venido", "no me gusto", "no estoy contento", "no estoy contenta", "gotea", "pierde agua",
];
const POSITIVAS = ["genial", "perfecto", "perfecta", "muy bien", "bien", "gracias", "contento", "contenta", "estupendo", "excelente", "encantad*", "todo ok", "todo bien", "fenomenal", "de lujo", "un 10"];
const NEGACION_DE_PROBLEMA = ["ningun problema", "sin problema*", "ni un problema", "no hay problema", "nada mal", "no esta mal", "todo perfecto"];

/** Clasificación por reglas de la respuesta del cliente. Ante la duda, «neutra». */
export function clasificar(texto: string): Sentimiento {
  const n = normalizar(texto);
  if (!n) return "neutra";
  const sinNegaciones = NEGACION_DE_PROBLEMA.reduce((acc, k) => acc.replace(new RegExp(`\\b${k.replace("*", "\\w*")}\\b`, "g"), " ok "), n);
  if (contiene(sinNegaciones, NEGATIVAS)) return "negativa";
  if (contiene(sinNegaciones, POSITIVAS) || sinNegaciones !== n) return "positiva";
  return "neutra";
}

const pila = (c: string) => c.split(/\s+/)[0];

export function mensajeInicial(t: Trabajo, negocio: string): string {
  return `Hola, ${pila(t.cliente)}. Soy de ${negocio}: gracias por confiar en nosotros para ${t.trabajo.toLowerCase()}. Si tienes un minuto, una reseña nos ayuda muchísimo: ${ENLACE_RESENA}\nY si algo no ha quedado bien, contéstanos aquí y lo arreglamos.`;
}

export function mensajeRecordatorio(t: Trabajo): string {
  return `Hola de nuevo, ${pila(t.cliente)}. Solo te lo recuerdo una vez: si te apetece dejarnos la reseña, está aquí: ${ENLACE_RESENA}. ¡Gracias!`;
}

/**
 * Calcula la secuencia. `respuesta` es lo que contesta el cliente (opcional) y `respondeTrasHoras`
 * cuántas horas después del primer mensaje lo hace.
 */
export function planResenas(t: Trabajo, reglas: ReglasResenas = REGLAS_RESENAS, respuesta?: { texto: string; trasHoras: number }, negocio = "Fontanería Ejemplo"): Evento[] {
  const primero = ajustarFranja(horas(t.terminado, reglas.espera), reglas.franja);
  const recordatorio = ajustarFranja(horas(primero, reglas.recordatorio), reglas.franja);
  const ev: Evento[] = [{ cuando: primero, tipo: "mensaje", para: "cliente", texto: mensajeInicial(t, negocio) }];

  if (respuesta && respuesta.texto.trim()) {
    const cuando = horas(primero, Math.max(0, respuesta.trasHoras));
    const s = clasificar(respuesta.texto);
    if (cuando < recordatorio) {
      if (s === "negativa") {
        ev.push({
          cuando,
          tipo: "aviso-dueno",
          para: "dueno",
          texto: `⚠️ ${t.cliente} no ha quedado contento con «${t.trabajo}». Dice: «${respuesta.texto.trim().slice(0, 200)}». Llámale hoy. No se le enviará el recordatorio de reseña.`,
        });
        ev.push({ cuando, tipo: "mensaje", para: "cliente", texto: `Sentimos mucho que no haya quedado bien, ${pila(t.cliente)}. Se lo paso ahora mismo al técnico y te llama hoy para solucionarlo.` });
        ev.push({ cuando, tipo: "fin", para: "nadie", texto: "Secuencia parada: el dueño se encarga personalmente." });
        return ev;
      }
      ev.push({ cuando, tipo: "gracias", para: "cliente", texto: s === "positiva" ? `¡Muchas gracias, ${pila(t.cliente)}! Nos alegra mucho.` : `Gracias por contestar, ${pila(t.cliente)}. Cualquier cosa, aquí estamos.` });
      ev.push({ cuando, tipo: "fin", para: "nadie", texto: "El cliente ya ha respondido: no se envía recordatorio." });
      return ev;
    }
  }
  ev.push({ cuando: recordatorio, tipo: "recordatorio", para: "cliente", texto: mensajeRecordatorio(t) });
  ev.push({ cuando: recordatorio, tipo: "fin", para: "nadie", texto: "Fin: un solo recordatorio y no se insiste más." });
  return ev;
}
