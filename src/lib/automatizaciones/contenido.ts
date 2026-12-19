import type { L } from "@/lib/content";

export type Demo = {
  slug: string;
  n: string;
  titulo: L;
  linea: L;
  problema: L;
  para: L;
  flujo: { t: L; d: L }[];
  necesita: L[];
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
];

export const tx = {
  nav: { es: "Automatizaciones", en: "Automations" },
  kicker: { es: "Automatizaciones para pymes · Canarias", en: "Automations for small businesses · Canary Islands" },
  titular: { es: "Automatizaciones para negocios que no pueden estar pegados al teléfono.", en: "Automations for businesses that can't be glued to the phone." },
  lema: {
    es: "Conecto tus llamadas, mensajes y papeles con tu agenda y tus presupuestos para que no pierdas clientes ni tiempo.",
    en: "I connect your calls, messages and paperwork to your calendar and your quotes, so you don't lose customers or time.",
  },
  demosTitulo: { es: "Cinco demos que puedes probar ahora", en: "Five demos you can try now" },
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
  para: { es: "Para", en: "For" },
  tarjeta: { es: "5 demos de automatización para pymes: llamadas, presupuestos, citas, facturas y reseñas.", en: "5 automation demos for small businesses: calls, quotes, bookings, invoices and reviews." },
} satisfies Record<string, L | { t: L; d: L }[]>;
