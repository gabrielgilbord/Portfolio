/**
 * Demo 7 · Cobro de facturas pendientes.
 * Calendario de recordatorios (−3, 0, +7 y +15 días respecto al vencimiento), movidos al lunes si caen
 * en fin de semana, con un tono que sube un poco de firmeza y nunca amenaza. Funciones puras.
 */
import { diasEntre, fechaLargaEn, sumarDias, type Dia } from "./fechas";
import { siguienteHabil } from "./presupuestos";

export type Idioma = "es" | "en";

export type FacturaCobro = {
  id: string;
  cliente: string;
  concepto: string;
  importe: number;
  emitida: Dia;
  vence: Dia;
  /** Día en que se marcó como pagada (o null). */
  pagada: Dia | null;
};

export type ReglasCobro = { pasos: number[]; soloLaborables: boolean; festivos: Dia[] };
export const REGLAS_COBRO: ReglasCobro = { pasos: [-3, 0, 7, 15], soloLaborables: true, festivos: [] };

export type Situacion = "enviado" | "hoy" | "programado";
export type RecordatorioCobro = { paso: number; offset: number; dia: Dia; movido: boolean; situacion: Situacion; asunto: string; texto: string };
export type Estado = "pagada" | "al-dia" | "vence-hoy" | "vencida";
export type PlanCobro = { estado: Estado; diasVencida: number; recordatorios: RecordatorioCobro[]; fin: string };

const dinero = (n: number, lang: Idioma) => n.toLocaleString(lang === "es" ? "es-ES" : "en-GB", { style: "currency", currency: "EUR" });

export const fecha = (d: Dia, lang: Idioma) => fechaLargaEn(d, lang);

/** Textos de cada paso: amable → recordatorio → algo más firme → firme pero ofreciendo ayuda. Nunca amenaza. */
export function textoCobro(f: FacturaCobro, paso: number, lang: Idioma, negocio: string): { asunto: string; texto: string } {
  const imp = dinero(f.importe, lang);
  const v = fecha(f.vence, lang);
  if (lang === "en") {
    return [
      { asunto: `Friendly reminder: invoice ${f.id} is due on ${v}`, texto: `Hi ${f.cliente},\n\nJust a quick heads-up that invoice ${f.id} (${f.concepto}, ${imp}) is due on ${v}. If it's already in hand, please ignore this message.\n\nThanks,\n${negocio}` },
      { asunto: `Invoice ${f.id} is due today`, texto: `Hi ${f.cliente},\n\nInvoice ${f.id} for ${imp} is due today. I'm attaching it again in case you need it. Let me know if anything's unclear.\n\nBest,\n${negocio}` },
      { asunto: `Invoice ${f.id}: payment still pending`, texto: `Hi ${f.cliente},\n\nWe haven't received payment for invoice ${f.id} (${imp}), which was due on ${v}. Could it have slipped through the cracks? I'd be grateful if you could arrange it this week, or let me know if there's any problem.\n\nThank you,\n${negocio}` },
      { asunto: `Invoice ${f.id}: overdue since ${v}`, texto: `Hi ${f.cliente},\n\nI'm writing again about invoice ${f.id} (${imp}), which was due on ${v}. Could you please settle it in the next few days? If it's difficult to pay all at once, reply to this email and we'll find a solution, for example splitting it into two payments.\n\nKind regards,\n${negocio}` },
    ][Math.min(paso, 3)];
  }
  return [
    { asunto: `Recordatorio: tu factura ${f.id} vence el ${v}`, texto: `Hola, ${f.cliente}:\n\nSolo un recordatorio amable: la factura ${f.id} (${f.concepto}, ${imp}) vence el ${v}. Si ya la tienes en marcha, ignora este mensaje.\n\nGracias,\n${negocio}` },
    { asunto: `Hoy vence la factura ${f.id}`, texto: `Hola, ${f.cliente}:\n\nHoy vence la factura ${f.id} de ${imp}. Te la adjunto de nuevo por si la necesitas. Cualquier duda, dime.\n\nUn saludo,\n${negocio}` },
    { asunto: `Factura ${f.id}: seguimos pendientes del pago`, texto: `Hola, ${f.cliente}:\n\nNo nos consta todavía el pago de la factura ${f.id} (${imp}), que vencía el ${v}. ¿Puede que se haya traspapelado? Te agradecería que la abonases esta semana o que me dijeras si hay algún problema.\n\nGracias,\n${negocio}` },
    { asunto: `Factura ${f.id}: vencida desde el ${v}`, texto: `Hola, ${f.cliente}:\n\nTe escribo de nuevo por la factura ${f.id} (${imp}), que vencía el ${v}. Te pido que la abones en los próximos días. Si te resulta difícil pagarla de una vez, contéstame y buscamos una solución, por ejemplo en dos plazos.\n\nUn saludo,\n${negocio}` },
  ][Math.min(paso, 3)];
}

export function estadoFactura(f: FacturaCobro, hoy: Dia): { estado: Estado; diasVencida: number } {
  if (f.pagada && f.pagada <= hoy) return { estado: "pagada", diasVencida: 0 };
  const d = diasEntre(f.vence, hoy);
  return { estado: d < 0 ? "al-dia" : d === 0 ? "vence-hoy" : "vencida", diasVencida: Math.max(0, d) };
}

/** Plan completo de recordatorios de una factura en el día `hoy`. */
export function planCobro(f: FacturaCobro, hoy: Dia, lang: Idioma, negocio: string, reglas: ReglasCobro = REGLAS_COBRO): PlanCobro {
  const { estado, diasVencida } = estadoFactura(f, hoy);
  const pagada = f.pagada && f.pagada <= hoy ? f.pagada : null;
  const recordatorios: RecordatorioCobro[] = [];
  reglas.pasos.forEach((offset, paso) => {
    const ideal = sumarDias(f.vence, offset);
    const dia = siguienteHabil(ideal, reglas);
    if (dia < f.emitida) return; // no tiene sentido recordar antes de emitirla
    if (pagada && dia >= pagada) return; // el flujo se detiene al pagar
    const d = diasEntre(hoy, dia);
    recordatorios.push({ paso, offset, dia, movido: dia !== ideal, situacion: d < 0 ? "enviado" : d === 0 ? "hoy" : "programado", ...textoCobro(f, paso, lang, negocio) });
  });
  const fin = pagada
    ? lang === "es"
      ? `Pagada el ${fecha(pagada, lang)}: no sale ningún recordatorio más.`
      : `Paid on ${fecha(pagada, lang)}: no more reminders go out.`
    : recordatorios.every((r) => r.situacion === "enviado")
      ? lang === "es"
        ? "Enviados todos los recordatorios. A partir de aquí, mejor una llamada personal."
        : "All reminders sent. From here, a personal phone call works better."
      : lang === "es"
        ? "Se detiene en cuanto se marque como pagada."
        : "Stops as soon as it's marked as paid.";
  return { estado, diasVencida, recordatorios, fin };
}

export type Resumen = { pendiente: number; vencido: number; cobrado: number };

/** Pendiente = sin pagar y aún no vencida (o vence hoy). Vencido = sin pagar y pasada la fecha. */
export function resumen(facturas: FacturaCobro[], hoy: Dia): Resumen {
  const r: Resumen = { pendiente: 0, vencido: 0, cobrado: 0 };
  for (const f of facturas) {
    const { estado } = estadoFactura(f, hoy);
    const k = estado === "pagada" ? "cobrado" : estado === "vencida" ? "vencido" : "pendiente";
    r[k] = Math.round((r[k] + f.importe) * 100) / 100;
  }
  return r;
}

export const NEGOCIO_COBROS = { es: "Estudio Ejemplo", en: "Example Studio" };

/** Facturas ficticias con fechas relativas al día de hoy. */
export function facturasEjemplo(hoy: Dia, lang: Idioma): FacturaCobro[] {
  const f = (id: string, cliente: string, concepto: string, importe: number, emitida: number, plazo: number, pagada: number | null = null): FacturaCobro => ({
    id, cliente, concepto, importe, emitida: sumarDias(hoy, emitida), vence: sumarDias(hoy, emitida + plazo), pagada: pagada === null ? null : sumarDias(hoy, pagada),
  });
  return lang === "es"
    ? [
        f("2026-041", "Carmen", "Diseño de carta para restaurante", 480, -25, 30),
        f("2026-038", "Taller Ejemplo", "Mantenimiento web de noviembre", 150, -40, 30),
        f("2026-035", "Academia Demo", "Fotografía de producto", 1210, -50, 30),
        f("2026-043", "Panadería Prueba", "Rediseño de logotipo", 360, -10, 30),
        f("2026-030", "Bodega Ficticia", "Etiquetas de vino", 890, -70, 30, -38),
      ]
    : [
        f("2026-041", "Carmen", "Restaurant menu design", 480, -25, 30),
        f("2026-038", "Example Garage", "Website maintenance, November", 150, -40, 30),
        f("2026-035", "Demo Academy", "Product photography", 1210, -50, 30),
        f("2026-043", "Sample Bakery", "Logo redesign", 360, -10, 30),
        f("2026-030", "Fictional Winery", "Wine labels", 890, -70, 30, -38),
      ];
}
