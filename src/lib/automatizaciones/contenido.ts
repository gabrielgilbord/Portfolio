import type { L, Lang } from "@/lib/content";

export type Demo = {
  slug: string;
  n: string;
  titulo: L;
  linea: L;
  problema: L;
  para: L;
  flujo: { t: L; d: L }[];
  necesita: L[];
  /** Flujo de ejemplo de n8n descargable. */
  n8n?: string;
};

export const demos: Demo[] = [
  {
    slug: "recepcionista-instaladores",
    n: "01",
    titulo: { es: "Recepcionista telefónica para instaladores", en: "Phone receptionist for tradespeople" },
    linea: {
      es: "Atiende la llamada cuando estás en la obra, toma nota del aviso y te lo manda al móvil con su prioridad.",
      en: "Answers the call while you're on a job, takes down the details and sends them to your phone with a priority.",
    },
    problema: {
      es: "El instalador está en la obra y no puede coger el teléfono; el cliente cuelga y llama al siguiente.",
      en: "The tradesperson is on a job and can't pick up; the customer hangs up and calls the next one.",
    },
    para: { es: "Fontanería, electricidad, climatización, cerrajería", en: "Plumbing, electrical, HVAC, locksmiths" },
    flujo: [
      { t: { es: "Llamada", en: "Call" }, d: { es: "Al número de siempre, desviado si no contestas", en: "To your usual number, forwarded when you don't answer" } },
      { t: { es: "Recepcionista", en: "Receptionist" }, d: { es: "Pregunta nombre, teléfono, zona, qué pasa y urgencia", en: "Asks name, phone, area, the problem and urgency" } },
      { t: { es: "Ficha del aviso", en: "Job ticket" }, d: { es: "Datos validados con un esquema", en: "Data validated against a schema" } },
      { t: { es: "Tu móvil", en: "Your phone" }, d: { es: "Resumen por WhatsApp o SMS con la prioridad", en: "Summary by WhatsApp or SMS with the priority" } },
      { t: { es: "Agenda", en: "Calendar" }, d: { es: "El aviso queda apuntado para llamarle", en: "The job is logged so you call back" } },
    ],
    necesita: [
      { es: "Un número de teléfono virtual (o desviar el tuyo cuando no contestas).", en: "A virtual phone number (or forwarding your own when you don't answer)." },
      { es: "Elegir dónde quieres recibir los avisos: WhatsApp, SMS o correo.", en: "Choosing where you get the jobs: WhatsApp, SMS or email." },
      { es: "Tus zonas de trabajo, horarios y qué cuenta como urgente para ti.", en: "Your work areas, hours and what counts as urgent for you." },
      { es: "Un modelo de voz y de lenguaje con coste por minuto (se calcula antes de empezar).", en: "A voice and language model with a per-minute cost (estimated up front)." },
    ],
  },
  {
    slug: "seguimiento-presupuestos",
    n: "02",
    titulo: { es: "Seguimiento automático de presupuestos", en: "Automatic quote follow-up" },
    linea: {
      es: "Recuerda al cliente el presupuesto con mensajes amables y deja de insistir a tiempo.",
      en: "Reminds customers about their quote with friendly messages, and stops before it gets pushy.",
    },
    problema: { es: "Se mandan presupuestos y nadie vuelve a llamar.", en: "Quotes go out and nobody ever follows up." },
    para: { es: "Cualquier negocio que hace presupuestos", en: "Any business that sends quotes" },
    flujo: [
      { t: { es: "Presupuesto", en: "Quote" }, d: { es: "Desde tu programa o una hoja", en: "From your software or a spreadsheet" } },
      { t: { es: "Reglas", en: "Rules" }, d: { es: "Cuándo, cuántas veces, días hábiles", en: "When, how often, working days" } },
      { t: { es: "Recordatorio", en: "Reminder" }, d: { es: "Correo o WhatsApp con tu tono", en: "Email or WhatsApp in your tone" } },
      { t: { es: "Respuesta", en: "Reply" }, d: { es: "Si contesta o acepta, se para", en: "If they reply or accept, it stops" } },
    ],
    necesita: [
      { es: "Saber dónde guardas los presupuestos (programa de facturación, Excel, correo).", en: "Knowing where your quotes live (billing software, Excel, email)." },
      { es: "Una cuenta de correo o de WhatsApp Business para enviar.", en: "An email or WhatsApp Business account to send from." },
      { es: "Revisar contigo los textos para que suenen a ti.", en: "Going over the wording with you so it sounds like you." },
    ],
  },
  {
    slug: "citas-whatsapp",
    n: "03",
    titulo: { es: "Citas por WhatsApp para estética o academias", en: "WhatsApp appointments for salons or schools" },
    linea: {
      es: "Contesta «¿tenéis hueco el jueves?», reserva, cambia y cancela con tu agenda.",
      en: "Answers \u201cany slots on Thursday?\u201d, then books, moves and cancels in your calendar.",
    },
    problema: { es: "Responder a mano «¿tenéis hueco el jueves?» todo el día.", en: "Answering \u201cany slots on Thursday?\u201d by hand all day long." },
    para: { es: "Estética, peluquerías, academias", en: "Beauty, hair salons, schools" },
    flujo: [
      { t: { es: "Mensaje", en: "Message" }, d: { es: "El cliente escribe a tu WhatsApp Business", en: "The customer messages your WhatsApp Business" } },
      { t: { es: "Asistente", en: "Assistant" }, d: { es: "Entiende día, hora y servicio", en: "Understands day, time and service" } },
      { t: { es: "Agenda", en: "Calendar" }, d: { es: "Consulta huecos reales y reserva", en: "Checks real slots and books" } },
      { t: { es: "Recordatorio", en: "Reminder" }, d: { es: "El día antes, con opción de cambiar", en: "The day before, with an option to change" } },
    ],
    necesita: [
      { es: "Un número con la plataforma oficial de WhatsApp Business (no la app normal).", en: "A number on the official WhatsApp Business Platform (not the regular app)." },
      { es: "Tu agenda en un sitio conectable (Google Calendar o tu programa de citas).", en: "Your calendar somewhere we can connect (Google Calendar or your booking software)." },
      { es: "Tus servicios con su duración y tus horarios.", en: "Your services with their durations and your opening hours." },
    ],
  },
  {
    slug: "facturas-a-hoja",
    n: "04",
    titulo: { es: "Facturas de proveedores a una hoja", en: "Supplier invoices into a spreadsheet" },
    linea: {
      es: "Saca proveedor, fecha, número, base, IGIC o IVA y total de cada factura y te da un CSV.",
      en: "Pulls supplier, date, number, net, IGIC or VAT and total from each invoice into a CSV.",
    },
    problema: { es: "Pasar a mano las facturas de material al Excel o al gestor.", en: "Typing supplier invoices into Excel or for the accountant by hand." },
    para: { es: "Instaladores y talleres con muchas compras", en: "Trades and workshops with lots of purchases" },
    flujo: [
      { t: { es: "Factura", en: "Invoice" }, d: { es: "Foto, PDF o reenvío por correo", en: "Photo, PDF or forwarded email" } },
      { t: { es: "Extracción", en: "Extraction" }, d: { es: "Modelo con visión y esquema fijo", en: "Vision model with a fixed schema" } },
      { t: { es: "Comprobación", en: "Checks" }, d: { es: "Que base + impuesto = total", en: "That net + tax = total" } },
      { t: { es: "Hoja", en: "Sheet" }, d: { es: "CSV, Excel o directo a tu gestor", en: "CSV, Excel or straight to your accountant" } },
    ],
    necesita: [
      { es: "Un buzón de correo o una carpeta donde dejar las facturas.", en: "A mailbox or folder to drop invoices into." },
      { es: "El formato que usa tu gestoría o tu programa de contabilidad.", en: "The format your accountant or bookkeeping software uses." },
      { es: "Un modelo con visión con coste por factura (céntimos; se calcula antes).", en: "A vision model with a per-invoice cost (cents; estimated up front)." },
    ],
  },
  {
    slug: "resenas-automaticas",
    n: "05",
    titulo: { es: "Petición de reseñas al terminar un trabajo", en: "Review requests when a job is done" },
    linea: {
      es: "Pide la reseña en el momento justo y, si algo fue mal, te avisa a ti primero.",
      en: "Asks for the review at the right time and, if something went wrong, tells you first.",
    },
    problema: { es: "El cliente queda contento pero nunca deja la reseña en Google.", en: "The customer is happy but never leaves the Google review." },
    para: { es: "Cualquier negocio con trabajos que se terminan", en: "Any business whose jobs get finished" },
    flujo: [
      { t: { es: "Trabajo terminado", en: "Job done" }, d: { es: "Lo marcas tú o tu programa", en: "You or your software mark it" } },
      { t: { es: "Espera", en: "Wait" }, d: { es: "Unas horas, nunca de noche", en: "A few hours, never at night" } },
      { t: { es: "Mensaje", en: "Message" }, d: { es: "Gracias + enlace a la reseña", en: "Thanks + review link" } },
      { t: { es: "Respuesta", en: "Reply" }, d: { es: "Queja → aviso al dueño; si no, un recordatorio", en: "Complaint → owner alert; otherwise one reminder" } },
    ],
    necesita: [
      { es: "El enlace de reseñas de tu ficha de Google.", en: "The review link from your Google Business Profile." },
      { es: "Saber cuándo terminas un trabajo (tu programa, un botón o un mensaje).", en: "Knowing when a job is done (your software, a button or a message)." },
      { es: "Un canal para escribir al cliente: WhatsApp Business, SMS o correo.", en: "A channel to message the customer: WhatsApp Business, SMS or email." },
    ],
  },
{
    slug: "leads-a-crm",
    n: "06",
    titulo: { es: "Contactos que llegan solos al CRM", en: "Leads that land in your CRM on their own" },
    linea: {
      es: "Recoge los contactos de la web, Instagram o el correo, quita duplicados, los clasifica y te avisa si alguno se queda parado.",
      en: "Collects leads from your website, Instagram or email, removes duplicates, sorts them and nudges you when one stalls.",
    },
    problema: {
      es: "Los contactos llegan por la web, Instagram, el correo o un formulario y se quedan sin contestar o perdidos en el móvil.",
      en: "Leads arrive through the website, Instagram, email or a form, and sit unanswered or get lost on someone's phone.",
    },
    para: { es: "Cualquier negocio que capta clientes por varios canales", en: "Any business getting leads from several channels" },
    flujo: [
      { t: { es: "Entrada", en: "Intake" }, d: { es: "Formulario, DM, correo o WhatsApp", en: "Form, DM, email or WhatsApp" } },
      { t: { es: "Extracción", en: "Extraction" }, d: { es: "Nombre, contacto, qué quiere y urgencia", en: "Name, contact, what they want, urgency" } },
      { t: { es: "Sin duplicados", en: "Deduplication" }, d: { es: "Mismo correo o teléfono: se fusiona", en: "Same email or phone: merged" } },
      { t: { es: "CRM u hoja", en: "CRM or sheet" }, d: { es: "Etapa nueva, respuesta y aviso al dueño", en: "New stage, reply and owner alert" } },
      { t: { es: "Seguimiento", en: "Follow-up" }, d: { es: "Recordatorio si nadie lo mueve en X días", en: "Reminder if nobody moves it in X days" } },
    ],
    necesita: [
      { es: "Saber dónde quieres los contactos: tu CRM (HubSpot, GoHighLevel, Pipedrive…), Airtable o una hoja de Google Sheets.", en: "Where you want your leads: your CRM (HubSpot, GoHighLevel, Pipedrive…), Airtable or a Google Sheet." },
      { es: "Acceso a los canales de entrada: formulario de la web, correo y, si quieres, Instagram o WhatsApp Business.", en: "Access to the intake channels: your website form, email and, if you want, Instagram or WhatsApp Business." },
      { es: "Tus etapas de venta y cuántos días es demasiado sin contestar.", en: "Your sales stages and how many days is too long without a reply." },
      { es: "Revisar contigo el texto de la respuesta automática.", en: "Going over the automatic reply wording with you." },
    ],
    n8n: "/automatizaciones/flujos/leads-a-crm.n8n.json",
  },
  {
    slug: "cobro-facturas",
    n: "07",
    titulo: { es: "Cobro de facturas pendientes", en: "Chasing unpaid invoices" },
    linea: {
      es: "Recuerda cada factura antes y después del vencimiento, con un tono que sube un poco de firmeza y para en cuanto pagan.",
      en: "Reminds customers before and after each due date, a little firmer each time, and stops as soon as they pay.",
    },
    problema: { es: "Facturas emitidas que nadie reclama a tiempo.", en: "Invoices go out and nobody chases them in time." },
    para: { es: "Autónomos, pymes y gestorías", en: "Freelancers, small businesses and accounting firms" },
    flujo: [
      { t: { es: "Facturas", en: "Invoices" }, d: { es: "De tu programa o de una hoja", en: "From your software or a sheet" } },
      { t: { es: "Calendario", en: "Calendar" }, d: { es: "−3, 0, +7 y +15 días, nunca en fin de semana", en: "−3, 0, +7 and +15 days, never on weekends" } },
      { t: { es: "Recordatorio", en: "Reminder" }, d: { es: "Correo amable, cada vez algo más firme", en: "Friendly email, a bit firmer each time" } },
      { t: { es: "Pagada", en: "Paid" }, d: { es: "Se marca y el flujo se detiene", en: "Marked paid and the flow stops" } },
    ],
    necesita: [
      { es: "Saber de dónde salen tus facturas (programa de facturación, Excel o Google Sheets).", en: "Where your invoices live (invoicing software, Excel or Google Sheets)." },
      { es: "Cómo te enteras de que te han pagado (banco, programa o marcarlo a mano).", en: "How you find out a payment arrived (bank, software or marking it by hand)." },
      { es: "Una cuenta de correo para enviar y tus textos de cobro, si ya los tienes.", en: "An email account to send from, and your own wording if you have it." },
    ],
    n8n: "/automatizaciones/flujos/cobro-facturas.n8n.json",
  },
  {
    slug: "excel-a-facturacion",
    n: "08",
    titulo: { es: "De Excel a un programa de facturación", en: "From Excel to invoicing software" },
    linea: {
      es: "Limpia años de facturas en Excel: columnas, fechas, importes, NIF y numeración, con un informe de errores.",
      en: "Cleans years of Excel invoices: columns, dates, amounts, tax IDs and numbering, with an error report.",
    },
    problema: {
      es: "«Llevo años facturando con Excel y quiero pasarme a un programa sin perder nada.»",
      en: "“I've been invoicing in Excel for years and want to move to proper software without losing anything.”",
    },
    para: { es: "Autónomos y gestorías", en: "Freelancers and accounting firms" },
    flujo: [
      { t: { es: "Tu Excel", en: "Your Excel" }, d: { es: "XLSX o CSV, tal como lo tengas", en: "XLSX or CSV, however it looks" } },
      { t: { es: "Mapeo", en: "Mapping" }, d: { es: "Qué columna es qué; lo puedes corregir", en: "Which column is which; you can fix it" } },
      { t: { es: "Limpieza", en: "Cleaning" }, d: { es: "Fechas, importes y NIF normalizados", en: "Dates, amounts and tax IDs normalised" } },
      { t: { es: "Validación", en: "Validation" }, d: { es: "Letra del NIF, numeración y totales", en: "Tax ID check digit, numbering, totals" } },
      { t: { es: "CSV limpios", en: "Clean CSVs" }, d: { es: "Clientes y facturas, listos para importar", en: "Customers and invoices, ready to import" } },
    ],
    necesita: [
      { es: "Tus hojas de facturas, aunque estén repartidas en varios archivos o años.", en: "Your invoice spreadsheets, even if they're split across files or years." },
      { es: "El programa de facturación al que te pasas, para ajustar las columnas a su plantilla de importación.", en: "The invoicing software you're moving to, so the columns match its import template." },
      { es: "Revisar juntos las facturas con errores antes de importar nada.", en: "Going through the invoices with errors together before importing anything." },
    ],
  },
];

/** Bloques de la página índice. */
export const bloques: { t: L; d: L; slugs: string[] }[] = [
  { t: { es: "Que no se te escape ningún cliente", en: "Never miss a customer" }, d: { es: "Llamadas, mensajes y contactos que se contestan y se apuntan solos.", en: "Calls, messages and leads that get answered and logged on their own." }, slugs: ["recepcionista-instaladores", "leads-a-crm", "citas-whatsapp"] },
  { t: { es: "Menos papeles", en: "Less paperwork" }, d: { es: "Facturas, cobros y datos que dejan de pasarse a mano.", en: "Invoices, payments and data you stop typing up by hand." }, slugs: ["facturas-a-hoja", "cobro-facturas", "excel-a-facturacion"] },
  { t: { es: "Clientes que vuelven", en: "Customers who come back" }, d: { es: "Seguimiento y reseñas en el momento justo.", en: "Follow-ups and reviews at the right moment." }, slugs: ["seguimiento-presupuestos", "resenas-automaticas"] },
];

export const tx = {
  nav: { es: "Automatizaciones", en: "Automations" },
  kicker: { es: "Automatizaciones para pymes · Canarias", en: "Automations for small businesses · Canary Islands" },
  titular: { es: "Automatizaciones para negocios que no pueden estar pegados al teléfono.", en: "Automations for businesses that can't be glued to the phone." },
  lema: {
    es: "Conecto tus llamadas, mensajes y papeles con tu agenda y tus presupuestos para que no pierdas clientes ni tiempo.",
    en: "I connect your calls, messages and paperwork to your calendar and your quotes, so you don't lose customers or time.",
  },
  demosTitulo: { es: "Ocho demos que puedes probar ahora", en: "Eight demos you can try now" },
  demosIntro: {
    es: "Son proyectos de demostración con negocios ficticios. Funcionan en tu navegador sin registrarte y no guardan nada de lo que escribas.",
    en: "These are demo projects with fictional businesses. They run in your browser with no sign-up and don't store anything you type.",
  },
  probar: { es: "Probar la demo", en: "Try the demo" },
  como: { es: "Cómo trabajo", en: "How I work" },
  pasos: [
    { t: { es: "Vemos qué se te escapa", en: "We find what's slipping through" }, d: { es: "Una charla sobre tu día a día: llamadas perdidas, presupuestos sin respuesta, papeles que pasas a mano.", en: "A chat about your day: missed calls, unanswered quotes, paperwork you type up by hand." } },
    { t: { es: "Monto una prueba de 14 días", en: "I set up a 14-day trial" }, d: { es: "Con tus datos reales y tus canales, para ver si de verdad te sirve antes de comprometerte.", en: "With your real data and channels, so you see whether it actually helps before committing." } },
    { t: { es: "Cuota mensual de mantenimiento", en: "Monthly maintenance fee" }, d: { es: "Si te convence, lo dejo funcionando y me ocupo de que siga funcionando.", en: "If it works for you, I keep it running and look after it." } },
  ],
  contactoTitulo: { es: "¿Hablamos de tu negocio?", en: "Shall we talk about your business?" },
  contactoP: { es: "Escríbeme y cuéntame qué se te escapa. Respondo yo, no un bot.", en: "Write to me and tell me what's slipping through. I reply myself, not a bot." },
  escribir: { es: "Escribir un correo", en: "Send an email" },
  asunto: { es: "Automatización para mi negocio", en: "Automation for my business" },
  demo: { es: "Proyecto de demostración", en: "Demo project" },
  problema: { es: "El problema", en: "The problem" },
  pruebalo: { es: "Pruébalo", en: "Try it" },
  dentro: { es: "Cómo funciona por dentro", en: "How it works inside" },
  falta: { es: "Qué haría falta para usarlo en tu negocio", en: "What it would take for your business" },
  volver: { es: "Todas las automatizaciones", en: "All automations" },
  siguiente: { es: "Siguiente demo", en: "Next demo" },
  aviso: {
    es: "Demo con datos ficticios. No escribas datos reales: nombres, teléfonos ni direcciones de verdad. Nada se envía ni se guarda en ningún servidor.",
    en: "Demo with fictional data. Don't type real names, phone numbers or addresses. Nothing is sent or stored on any server.",
  },
  enEspanol: {
    es: "",
    en: "The interactive demo runs in Spanish, as it would for a business in the Canary Islands.",
  },
  /** Demos cuya parte interactiva ya está traducida. */
  bilingues: ["citas-whatsapp", "facturas-a-hoja", "recepcionista-instaladores", "leads-a-crm", "cobro-facturas", "excel-a-facturacion", "seguimiento-presupuestos", "resenas-automaticas"] as string[],
  para: { es: "Para", en: "For" },
  tarjeta: { es: "8 demos de automatización para pymes: llamadas, contactos al CRM, citas, facturas, cobros, Excel, presupuestos y reseñas.", en: "8 automation demos for small businesses: calls, leads to CRM, bookings, invoices, payments, Excel, quotes and reviews." },
  gestorias: { es: "Para gestorías", en: "For accounting firms" },
  gestoriasP: {
    es: "Si llevas la contabilidad de muchos clientes, puedo automatizar la recogida de facturas y la limpieza de datos de todos ellos.",
    en: "If you keep the books for lots of clients, I can automate invoice collection and data cleaning for all of them.",
  },
  gestoriasAsunto: { es: "Automatización para mi gestoría", en: "Automation for my accounting firm" },
  n8n: { es: "Descargar el flujo de n8n", en: "Download the n8n workflow" },
  n8nNota: { es: "Flujo de ejemplo sin credenciales: impórtalo en n8n y conecta tus cuentas.", en: "Example workflow with no credentials: import it into n8n and connect your own accounts." },
} satisfies Record<string, L | { t: L; d: L }[] | string[]>;


/* ---------------------------------------------------------------- rutas */

/** Slug de cada demo en inglés. El español es `Demo.slug`. */
export const SLUG_EN: Record<string, string> = {
  "recepcionista-instaladores": "phone-receptionist",
  "seguimiento-presupuestos": "quote-follow-up",
  "citas-whatsapp": "whatsapp-bookings",
  "facturas-a-hoja": "supplier-invoices-to-sheet",
  "resenas-automaticas": "review-requests",
  "leads-a-crm": "leads-to-crm",
  "cobro-facturas": "invoice-chasing",
  "excel-a-facturacion": "excel-to-invoicing",
};

/** Carpeta de las automatizaciones en cada idioma. */
export const CARPETA: Record<Lang, string> = { es: "automatizaciones", en: "automations" };

export const slugDe = (d: Demo, lang: Lang) => (lang === "es" ? d.slug : SLUG_EN[d.slug]);
export const rutaIndice = (lang: Lang) => `/${lang}/${CARPETA[lang]}/`;
export const rutaDemo = (d: Demo, lang: Lang) => `/${lang}/${CARPETA[lang]}/${slugDe(d, lang)}/`;
export const demoPorSlug = (slug: string, lang: Lang) => demos.find((d) => slugDe(d, lang) === slug);

/** Ruta equivalente en el otro idioma (para el selector de idioma). `null` si no es una ruta de automatizaciones. */
export function rutaTraducida(path: string, a: Lang): string | null {
  const m = path.match(/^\/(es|en)\/(automatizaciones|automations)\/?(?:([^/]+)\/?)?$/);
  if (!m) return null;
  const de = m[1] as Lang;
  if (!m[3]) return rutaIndice(a);
  const d = demoPorSlug(m[3], de) ?? demos.find((x) => x.slug === m[3] || SLUG_EN[x.slug] === m[3]);
  return d ? rutaDemo(d, a) : rutaIndice(a);
}
