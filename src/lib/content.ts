export const LANGS = ["en", "es"] as const;
export type Lang = (typeof LANGS)[number];
export type L = Record<Lang, string>;

export const isLang = (v: string): v is Lang => (LANGS as readonly string[]).includes(v);

export type Project = {
  slug: string;
  name: string;
  url: string;
  host: string;
  img: string;
  extra?: string;
  tone: "dark" | "light";
  kind: L;
  role: L;
  summary: L;
  brief: L;
  built: Record<Lang, string[]>;
  tags: string[];
  quote?: { text: L; by: string };
};

export const projects: Project[] = [
  {
    slug: "syncbiosis",
    name: "Syncbiosis",
    url: "https://www.syncbiosis.es",
    host: "syncbiosis.es",
    img: "syncbiosis",
    tone: "dark",
    kind: { en: "SaaS for dance and music schools", es: "SaaS para academias de danza y música" },
    role: { en: "Co-founder, product and development", es: "Cofundador, producto y desarrollo" },
    summary: {
      en: "Management software for dance and music schools: enrolment, fees and SEPA direct debits, timetables, a family portal and Verifactu invoicing. Already running in a real dance school.",
      es: "Software de gestión para academias de danza y música: matrículas, cuotas y remesas SEPA, horarios, portal para las familias y facturación VeriFactu. Ya funciona en una escuela de danza real.",
    },
    brief: {
      en: "Schools were chasing monthly fees by hand and running enrolment, timetables and invoices on spreadsheets.",
      es: "Las academias perseguían las cuotas a mano y llevaban matrículas, horarios y facturas en hojas de cálculo.",
    },
    built: {
      en: ["Fee collection by SEPA direct debit", "Online enrolment", "Timetables and classes", "Family portal", "Verifactu-compliant invoicing", "Data migration support for new schools"],
      es: ["Cobro de cuotas por remesa SEPA", "Matrículas online", "Horarios y clases", "Portal de familias", "Facturación conforme a VeriFactu", "Acompañamiento en la migración de datos"],
    },
    tags: ["SaaS", "SEPA", "Multi-tenant", "Billing"],
    quote: {
      text: {
        en: "You save time and money, and you can keep track of the accounts at any moment. Everything is in one place.",
        es: "Te ahorras tiempo y dinero y puedes llevar la contabilidad en todo momento. Lo tienes todo en un mismo lugar.",
      },
      by: "Centro de Danza Zaida Ortiz",
    },
  },
  {
    slug: "atenta",
    name: "Atenta",
    url: "https://atenta-iota.vercel.app",
    host: "atenta-iota.vercel.app",
    img: "atenta",
    tone: "light",
    kind: { en: "AI assistant on WhatsApp", es: "Asistente de IA en WhatsApp" },
    role: { en: "Product and development, with a partner", es: "Producto y desarrollo, con un socio" },
    summary: {
      en: "An AI assistant on WhatsApp for barbers, salons, beauty, clinics and physios. It answers customers, explains services and prices, and manages appointments in the business's real calendar.",
      es: "Asistente de IA para WhatsApp pensado para barberías, peluquerías, estética, clínicas y fisioterapia. Responde a los clientes, informa de servicios y precios y gestiona las citas con la agenda real del negocio.",
    },
    brief: {
      en: "Appointment-based businesses lose bookings because nobody answers WhatsApp at night, on weekends or mid-service.",
      es: "Los negocios con cita pierden reservas porque nadie contesta WhatsApp de noche, en fin de semana o mientras atienden.",
    },
    built: {
      en: ["Answers with the business's own prices, durations and opening hours", "Checks real availability, books, moves and cancels appointments", "Automatic reminders before each appointment", "Live inbox, calendars per professional and client history", "Hands over to a person when needed", "Official WhatsApp Business Platform connection"],
      es: ["Responde con los precios, duraciones y horarios del propio negocio", "Consulta huecos reales, reserva, cambia y cancela citas", "Recordatorios automáticos antes de cada cita", "Bandeja en directo, agendas por profesional e historial de clientes", "Traspaso a una persona cuando hace falta", "Conexión con la API oficial de WhatsApp Business"],
    },
    tags: ["AI", "WhatsApp", "Scheduling", "SaaS"],
  },
  {
    slug: "luxops",
    name: "LuxOps",
    url: "https://luxops.es",
    host: "luxops.es",
    img: "luxops",
    tone: "dark",
    kind: { en: "CRM for solar and fibre installers", es: "CRM para instaladoras solares y de fibra" },
    role: { en: "Product and development", es: "Producto y desarrollo" },
    summary: {
      en: "A CRM for solar panel and fibre-optic installers: quotes, site checklists, geotagged photos, subsidy tracking and PDF reports.",
      es: "CRM para instaladoras de placas solares y fibra óptica: presupuestos, checklist de obra, fotos geolocalizadas, control de subvenciones e informes en PDF.",
    },
    brief: {
      en: "Rooftop crews, fibre technicians and the office were coordinating jobs over WhatsApp and shared folders.",
      es: "Los equipos de tejado, los técnicos de fibra y la oficina coordinaban las obras por WhatsApp y carpetas compartidas.",
    },
    built: {
      en: ["Quotes", "Guided on-site checklists", "Geotagged before, during and after photos", "Subsidy paperwork tracking", "PDF reports", "Multi-company setup"],
      es: ["Presupuestos", "Checklists guiados en obra", "Fotos geolocalizadas antes, durante y después", "Control de expedientes de subvenciones", "Informes en PDF", "Varias empresas en una misma plataforma"],
    },
    tags: ["SaaS", "CRM", "Field app", "PDF"],
  },
  {
    slug: "planit",
    name: "PlanIt",
    url: "https://plan-it-five-woad.vercel.app",
    host: "plan-it-five-woad.vercel.app",
    img: "planit",
    extra: "planit-map",
    tone: "light",
    kind: { en: "Social platform for plans", es: "Plataforma social de planes" },
    role: { en: "Product, design and development", es: "Producto, diseño y desarrollo" },
    summary: {
      en: "Plans, and people to share them with. Anyone proposes a plan with a date, place and spots, and the group talks in a chat.",
      es: "Planes y gente con quien hacerlos. Cada persona propone un plan con fecha, lugar y plazas, y el grupo habla por chat.",
    },
    brief: {
      en: "Finding what to do today, where, and with whom, without jumping between five apps.",
      es: "Saber qué hacer hoy, dónde y con quién, sin saltar entre cinco aplicaciones.",
    },
    built: {
      en: ["Map and list explorer kept in sync", "Drawn-area search filtered in PostGIS", "Organisers with four team roles", "Group plans with chat, limits and moderation", "Admin panel", "SEO pages and installable PWA, with end-to-end tests"],
      es: ["Explorador de mapa y lista sincronizados", "Búsqueda por zona dibujada filtrada en PostGIS", "Organizadores con cuatro roles de equipo", "Planes en grupo con chat, límites y moderación", "Panel de administración", "Páginas SEO y PWA instalable, con tests end-to-end"],
    },
    tags: ["Next.js", "PostgreSQL", "PostGIS", "MapLibre"],
  },
  {
    slug: "frantana",
    name: "Frantana",
    url: "https://frantana.es",
    host: "frantana.es",
    img: "frantana",
    tone: "dark",
    kind: { en: "Official site for a Canarian singer", es: "Web oficial de un cantante canario" },
    role: { en: "Design and development", es: "Diseño y desarrollo" },
    summary: {
      en: "The official website of Canarian singer-songwriter Frantana: music, concert dates across the Canaries and mainland Spain, news, gallery, shop and a channel to book shows.",
      es: "Web oficial de Frantana, cantante y compositor canario: música, agenda de conciertos por Canarias y la península, novedades, galería, tienda y un canal para contratar actuaciones.",
    },
    brief: {
      en: "An artist needed one place for his music, his dates and the people who want to hire him.",
      es: "Un artista necesitaba un solo sitio para su música, su agenda y la gente que quiere contratarle.",
    },
    built: {
      en: ["Music and releases", "Concert calendar", "News and gallery", "Shop", "Booking channel", "SEO"],
      es: ["Música y lanzamientos", "Agenda de conciertos", "Novedades y galería", "Tienda", "Canal de contratación", "SEO"],
    },
    tags: ["Music", "Booking", "Shop", "SEO"],
  },
  {
    slug: "frantana-booking",
    name: "Frantana Booking",
    url: "https://frantana.vercel.app",
    host: "frantana.vercel.app",
    img: "frantana-booking",
    tone: "light",
    kind: { en: "Booking engine for an artist", es: "Motor de reservas para un artista" },
    role: { en: "Design and development", es: "Diseño y desarrollo" },
    summary: {
      en: "A system to book Frantana for weddings, communions, birthdays, corporate events and private parties. The client describes the event step by step and gets a tailored proposal.",
      es: "Sistema para contratar a Frantana en bodas, comuniones, cumpleaños, eventos de empresa y fiestas privadas. El cliente cuenta su evento paso a paso y recibe una propuesta personalizada.",
    },
    brief: {
      en: "People want to book the artist for very different events, and each one needs its own proposal.",
      es: "La gente quiere contratar al artista para eventos muy distintos, y cada uno necesita su propia propuesta.",
    },
    built: {
      en: ["Step-by-step event form", "Event types and options", "Tailored proposal for each request", "Base for private artist quotes"],
      es: ["Formulario del evento paso a paso", "Tipos de evento y opciones", "Propuesta personalizada para cada petición", "Base para presupuestos privados de artistas"],
    },
    tags: ["Bookings", "Quotes", "Events"],
  },
  {
    slug: "armonia-show",
    name: "Armonía Show",
    url: "https://armoniashow.es",
    host: "armoniashow.es",
    img: "armonia-show",
    tone: "dark",
    kind: { en: "Orchestra website and Android app", es: "Web y app Android de una orquesta" },
    role: { en: "Design and development", es: "Diseño y desarrollo" },
    summary: {
      en: "The website of Gran Canaria's Armonía Show orchestra: the band, its singers and musicians, event dates, contact and WhatsApp channel. Plus its Android app.",
      es: "Web de la orquesta Armonía Show de Gran Canaria: el grupo, sus cantantes y músicos, la agenda de eventos, el contacto y su canal de WhatsApp. Además, su app para Android.",
    },
    brief: {
      en: "An orchestra needed its dates, musicians and contact in one place, on the web and on Android.",
      es: "Una orquesta necesitaba su agenda, sus músicos y su contacto en un solo sitio, en la web y en Android.",
    },
    built: {
      en: ["Band, singers and musicians", "Event calendar", "Contact and WhatsApp channel", "Android app"],
      es: ["El grupo, cantantes y músicos", "Agenda de eventos", "Contacto y canal de WhatsApp", "App para Android"],
    },
    tags: ["Music", "Events", "Android"],
  },
  {
    slug: "muxgo",
    name: "Muxgo",
    url: "https://muxgo.es",
    host: "muxgo.es",
    img: "muxgo",
    tone: "light",
    kind: { en: "Michelin-starred restaurant", es: "Restaurante con estrella Michelin" },
    role: { en: "Design and development", es: "Diseño y desarrollo" },
    summary: {
      en: "The website of chef Borja Marrero's restaurant in Gran Canaria, holder of a Michelin Star and a Michelin Green Star: local, zero-mile cuisine, press, menu and bookings.",
      es: "Web del restaurante del chef Borja Marrero en Gran Canaria, con Estrella Roja y Estrella Verde Michelin: cocina de territorio y kilómetro 0, prensa, menú y reservas.",
    },
    brief: {
      en: "A restaurant with a Michelin Star and a Green Star: its cuisine, its press and a short path to a booking.",
      es: "Un restaurante con Estrella Roja y Verde Michelin: su cocina, su prensa y un camino corto hasta la reserva.",
    },
    built: {
      en: ["Philosophy and the chef's story", "Menu", "Press", "Bookings"],
      es: ["Filosofía e historia del chef", "Menú", "Prensa", "Reservas"],
    },
    tags: ["Restaurant", "Bookings", "Brand"],
  },
  {
    slug: "la-casa-del-abuelo",
    name: "La Casa del Abuelo",
    url: "https://lacasadelabuelo.com",
    host: "lacasadelabuelo.com",
    img: "la-casa-del-abuelo",
    tone: "dark",
    kind: { en: "Rural hotel in Asturias", es: "Hotel rural en Asturias" },
    role: { en: "Design and development", es: "Diseño y desarrollo" },
    summary: {
      en: "A rural hotel in Tapia de Casariego, Asturias, with a heated pool and garden: rooms, dining, gallery, activities, direct booking and an accessibility bar.",
      es: "Hotel rural en Tapia de Casariego (Asturias) con piscina climatizada y jardín: habitaciones, comedor, galería, actividades, reserva directa y barra de accesibilidad.",
    },
    brief: {
      en: "A rural hotel needed its rooms, dining and activities in one place, with booking directly on its own site.",
      es: "Un hotel rural necesitaba sus habitaciones, su comedor y sus actividades en un solo sitio, con reserva directa en su propia web.",
    },
    built: {
      en: ["Rooms and dining", "Gallery and activities", "Direct booking", "Accessibility bar"],
      es: ["Habitaciones y comedor", "Galería y actividades", "Reserva directa", "Barra de accesibilidad"],
    },
    tags: ["Hotel", "Bookings", "Accessibility"],
  },
  {
    slug: "comercial-rovesa",
    name: "Comercial Rovesa",
    url: "https://comercialrovesa.com",
    host: "comercialrovesa.com",
    img: "comercial-rovesa",
    tone: "light",
    kind: { en: "Food distributor, corporate site", es: "Distribuidor gastronómico, web corporativa" },
    role: { en: "Design and development", es: "Diseño y desarrollo" },
    summary: {
      en: "A food distributor from Arinaga for restaurants, hotels, shops and catering: brands, products, HoReCa and Christmas catalogues, blog and WhatsApp orders, in Spanish and English.",
      es: "Distribuidor gastronómico de Arinaga para restaurantes, hoteles, tiendas y catering: marcas, productos, catálogo Horeca y de Navidad, blog y pedidos por WhatsApp, en español e inglés.",
    },
    brief: {
      en: "A distributor for restaurants, hotels and shops needed its brands, catalogues and orders in one place, in two languages.",
      es: "Un distribuidor para restaurantes, hoteles y tiendas necesitaba sus marcas, catálogos y pedidos en un solo sitio, en dos idiomas.",
    },
    built: {
      en: ["Brands and products", "HoReCa and Christmas catalogues", "Blog", "WhatsApp orders", "Spanish and English"],
      es: ["Marcas y productos", "Catálogos Horeca y de Navidad", "Blog", "Pedidos por WhatsApp", "Español e inglés"],
    },
    tags: ["Corporate", "Catalogues", "ES / EN"],
  },
  {
    slug: "cota",
    name: "Cota",
    url: "https://cota-studio-kohl.vercel.app",
    host: "cota-studio-kohl.vercel.app",
    img: "cota",
    tone: "dark",
    kind: { en: "My studio", es: "Mi estudio" },
    role: { en: "Brand, design and development", es: "Marca, diseño y desarrollo" },
    summary: {
      en: "The website of my custom digital engineering studio: software, apps, artificial intelligence, data and IoT, with one point of contact from start to finish.",
      es: "La web de mi estudio de ingeniería digital a medida: software, apps, inteligencia artificial, datos e IoT, con un único interlocutor de principio a fin.",
    },
    brief: {
      en: "A studio that builds from the sensor to the screen needed a brand that looks engineered, not decorated.",
      es: "Un estudio que construye del sensor a la pantalla necesitaba una marca que pareciera ingeniería, no decoración.",
    },
    built: {
      en: ["Brand identity and logo system", "Isometric illustration system", "Website and project pages", "Contact and project intake"],
      es: ["Identidad de marca y sistema de logotipos", "Sistema de ilustración isométrica", "Web y páginas de proyectos", "Contacto y recogida de proyectos"],
    },
    tags: ["Brand", "Custom software", "AI", "IoT"],
  },
];

export const terms: [L, L][] = [
  [{ en: "Your brand on everything", es: "Tu marca en todo" }, { en: "Always", es: "Siempre" }],
  [{ en: "Talking to your client", es: "Hablar con tu cliente" }, { en: "Only if you ask", es: "Solo si me lo pides" }],
  [{ en: "NDA", es: "NDA" }, { en: "I'll sign yours", es: "Firmo el tuyo" }],
  [{ en: "Preview link", es: "Vista previa" }, { en: "From week one", es: "Desde la primera semana" }],
  [{ en: "Time zone", es: "Zona horaria" }, { en: "Canary time, same as London", es: "Hora canaria, la de Londres" }],
  [{ en: "Languages", es: "Idiomas" }, { en: "English and Spanish", es: "Español e inglés" }],
  [{ en: "Closed-scope project", es: "Proyecto cerrado" }, { en: "From €1,900", es: "Desde 1.900 €" }],
  [{ en: "Ongoing work", es: "Trabajo continuo" }, { en: "20 hours a month", es: "20 horas al mes" }],
  [{ en: "One-off fix or feature", es: "Arreglo o función suelta" }, { en: "By the hour", es: "Por horas" }],
];

export const briefs: { t: L; d: L }[] = [
  { t: { en: "A Figma that has to become a real site", es: "Un Figma que tiene que ser una web de verdad" }, d: { en: "Faithful to the design, fast and responsive, in Next.js and React. No design yet? I can work from your brand guidelines.", es: "Fiel al diseño, rápida y responsive, en Next.js y React. ¿Aún sin diseño? Puedo partir de vuestra guía de marca." } },
  { t: { en: "A client who needs logins, bookings or payments", es: "Un cliente que necesita login, reservas o pagos" }, d: { en: "Accounts, roles, bookings, payments and admin panels. Syncbiosis charges dance-school fees by SEPA every month.", es: "Cuentas, roles, reservas, pagos y paneles de administración. Syncbiosis cobra cada mes las cuotas de una escuela de danza por SEPA." } },
  { t: { en: "An integration that keeps breaking", es: "Una integración que siempre falla" }, d: { en: "CRMs, webhooks, WhatsApp, and AI assistants like Atenta, which books real appointments in a salon's calendar.", es: "CRMs, webhooks, WhatsApp y asistentes de IA como Atenta, que reserva citas reales en la agenda de una peluquería." } },
  { t: { en: "Hosting and deploys nobody wants to touch", es: "Hosting y despliegues que nadie quiere tocar" }, d: { en: "Docker, CI/CD and Kubernetes. I led my company's backend migration to Kubernetes.", es: "Docker, CI/CD y Kubernetes. Lideré la migración del backend de mi empresa a Kubernetes." } },
  { t: { en: "Something with hardware in it", es: "Algo con hardware dentro" }, d: { en: "Sensors, Raspberry Pi, gateways and the dashboards that read them. That's where I started.", es: "Sensores, Raspberry Pi, gateways y los paneles que los leen. Por ahí empecé." } },
];

export const timeline: [L, L][] = [
  [{ en: "Acoustic lab", es: "Laboratorio acústico" }, { en: "Maintaining an acoustic chamber: instrumentation and equipment that has to work every time.", es: "Mantenimiento de una cámara acústica: instrumentación y equipos que tienen que funcionar siempre." }],
  [{ en: "University of Las Palmas", es: "Universidad de Las Palmas" }, { en: "BSc and MSc in Telecommunications Engineering: signals, networks, electronics and software.", es: "Grado y Máster en Ingeniería de Telecomunicación: señal, redes, electrónica y software." }],
  [{ en: "La Fábrica Tropical", es: "La Fábrica Tropical" }, { en: "Instead of a Raspberry Pi per factory TV, one central server switching every screen, plus downtime and Pareto dashboards by zone.", es: "En vez de una Raspberry Pi por televisión, un servidor central que enciende y apaga todas las pantallas, y paneles de paradas y Pareto por zonas." }],
  [{ en: "Técnicas Competitivas", es: "Técnicas Competitivas" }, { en: "An app for a local police force and maintenance of Grupo Boluda's stevedoring software: old code, CTO-level decisions.", es: "Una app para una policía local y el mantenimiento del software de estiba de Grupo Boluda: código antiguo y decisiones de CTO." }],
  [{ en: "ULPGC, EU project H2TRAIN", es: "ULPGC, proyecto europeo H2TRAIN" }, { en: "Mobile app, remote control panel and Raspberry Pi IoT: server, clients and gateway, plus signal processing.", es: "App móvil, panel de control remoto e IoT con Raspberry Pi: servidor, clientes y gateway, además de tratamiento de señal." }],
  [{ en: "Today", es: "Hoy" }, { en: "Lead Developer of a team building AI and backend for transport, where I led the move to Kubernetes. And my own studio, Cota.", es: "Lead Developer de un equipo que crea IA y backend para el transporte, donde lideré el paso a Kubernetes. Y mi propio estudio, Cota." }],
];

const ui = {
  nav: { work: { en: "Work", es: "Proyectos" }, briefs: { en: "What I build", es: "Qué construyo" }, terms: { en: "How we work", es: "Cómo trabajamos" }, contact: { en: "Send a brief", es: "Mándame un brief" } },
  hero: {
    kicker: { en: "White-label developer for agencies", es: "Desarrollador en marca blanca para agencias" },
    title: { en: "Your agency designs it. I build it.", es: "Tu agencia lo diseña. Yo lo construyo." },
    lead: { en: "Telecom engineer and Lead Developer in Gran Canaria. Design and marketing agencies send me the part they can't build in-house, and deliver it to their clients as their own.", es: "Ingeniero de telecomunicación y Lead Developer en Gran Canaria. Las agencias de diseño y marketing me pasan la parte que no pueden construir dentro, y se la entregan a sus clientes como suya." },
    cta: { en: "Send me a brief", es: "Mándame un brief" },
    cta2: { en: "See the work", es: "Ver proyectos" },
    pages: { en: "Projects", es: "Proyectos" },
    inspect: { en: "Inspect", es: "Inspeccionar" },
    wire: { en: "Design", es: "Diseño" },
    building: { en: "Building", es: "Construyendo" },
    live: { en: "Live", es: "En producción" },
    note: { en: "Every wireframe here is traced from the live site. Pick a project to rebuild it.", es: "Cada boceto está calcado de la web real. Elige un proyecto para reconstruirlo." },
    replay: { en: "Rebuild", es: "Reconstruir" },
  },
  work: {
    title: { en: "Selected work", es: "Trabajo seleccionado" },
    intro: { en: "Live sites and products for artists, a Michelin-starred restaurant, a rural hotel, a food distributor, schools and my own studio.", es: "Webs y productos en producción para artistas, un restaurante con estrella Michelin, un hotel rural, un distribuidor, academias y mi propio estudio." },
    all: { en: "Every project", es: "Todos los proyectos" },
    open: { en: "Open case", es: "Ver caso" },
  },
  briefs: { title: { en: "Send me the hard part", es: "Pásame la parte difícil" } },
  terms: {
    title: { en: "You keep the client", es: "Tú te quedas con el cliente" },
    p1: { en: "Your client never sees my name unless you want them to. You get a preview link to share while I build, and clean, documented code at handover, ready for your team or whoever comes next.", es: "Tu cliente no ve mi nombre salvo que tú quieras. Tienes un enlace de vista previa para compartir mientras construyo, y código limpio y documentado en la entrega, listo para tu equipo o para quien venga después." },
    p2: { en: "If something in the design is unclear, I ask you, not your client.", es: "Si algo del diseño no está claro, te pregunto a ti, no a tu cliente." },
  },
  about: {
    title: { en: "Who builds it", es: "Quién lo construye" },
    p: { en: "Telecom engineer, BSc and MSc from the University of Las Palmas. I've worked in an acoustic lab, a factory, port software and a European research project. Today I lead a development team and run my own studio, Cota.", es: "Ingeniero de telecomunicación, grado y máster por la Universidad de Las Palmas. He trabajado en un laboratorio acústico, en una fábrica, en software para el puerto y en un proyecto europeo de investigación. Hoy lidero un equipo de desarrollo y llevo mi propio estudio, Cota." },
  },
  contact: {
    title: { en: "Send me a brief", es: "Mándame un brief" },
    p: { en: "A Figma link, a deadline and a rough budget is enough. I usually reply the same day.", es: "Con un enlace al Figma, una fecha y un presupuesto aproximado me basta. Suelo responder el mismo día." },
    copy: { en: "Copy email", es: "Copiar correo" },
    copied: { en: "Copied", es: "Copiado" },
    mail: { en: "Open mail app", es: "Abrir el correo" },
  },
  cs: {
    back: { en: "All work", es: "Todos los proyectos" },
    role: { en: "Role", es: "Papel" },
    type: { en: "Scope", es: "Alcance" },
    site: { en: "Live site", es: "Web" },
    brief: { en: "The brief", es: "El encargo" },
    built: { en: "What I built", es: "Qué construí" },
    visit: { en: "Visit the site", es: "Visitar la web" },
    next: { en: "Next project", es: "Siguiente proyecto" },
    cta: { en: "Need something like this for a client?", es: "¿Necesitas algo así para un cliente?" },
    client: { en: "Client", es: "Cliente" },
    translated: { en: "Translated from Spanish", es: "" },
  },
  pick: { line: "Choose a language to continue.", line2: "Elige un idioma para continuar." },
};
export default ui;

export const EMAIL = "ggilbordon@gmail.com";
export const SITE = "https://gabriel-gil-portfolio.vercel.app";
