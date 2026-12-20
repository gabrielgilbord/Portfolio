import { describe, expect, it } from "vitest";
import {
  aCSV, anadirLead, avisoDueno, COLUMNAS_CSV, detectarInteres, detectarUrgencia, EJEMPLOS, etapaVecina, extraerEmail, extraerLead, extraerNombre,
  extraerTelefono, leadsIniciales, moverEtapa, recordatorios, respuestaAutomatica, type Lead,
} from "./leads";

const AHORA = new Date("2026-12-21T10:00:00Z");
const dias = (n: number) => new Date(AHORA.getTime() + n * 86_400_000);

describe("extracción", () => {
  it("correo y teléfono", () => {
    expect(extraerEmail("escribe a Jorge.Demo@Example.com por favor")).toBe("jorge.demo@example.com");
    expect(extraerTelefono("mi número es 600 11 22 33")).toBe("+34600112233");
    expect(extraerTelefono("call me on +44 7700 900123 tomorrow")).toBe("+447700900123");
    expect(extraerTelefono("0034 928-123-456")).toBe("+34928123456");
    expect(extraerTelefono("tengo 3 baños y 12 m2")).toBe("");
  });

  it("nombre en español e inglés, también por la firma", () => {
    expect(extraerNombre("Hola, me llamo Carla y quería…")).toBe("Carla");
    expect(extraerNombre("Hola, soy Carla otra vez")).toBe("Carla");
    expect(extraerNombre("Hi, my name is John Smith and I need a quote")).toBe("John Smith");
    expect(extraerNombre("I'm interested in a quote")).toBe("");
    expect(extraerNombre("Necesito ayuda\n\nGracias,\nJorge Ramos")).toBe("Jorge Ramos");
    expect(extraerNombre("Need help\n\nBest regards,\nGeorge Ramos")).toBe("George Ramos");
  });

  it("interés y urgencia", () => {
    expect(detectarInteres("¿Cuánto costaría cambiar la bañera?")).toBe("presupuesto");
    expect(detectarInteres("Could I book an appointment?")).toBe("cita");
    expect(detectarInteres("Tenemos una gotera en el techo")).toBe("incidencia");
    expect(detectarInteres("¿Trabajáis en Telde?")).toBe("informacion");
    expect(detectarUrgencia("lo antes posible")).toBe("alta");
    expect(detectarUrgencia("need it ASAP")).toBe("alta");
    expect(detectarUrgencia("cuando podáis")).toBe("normal");
  });

  it("los campos del formulario mandan sobre el texto", () => {
    const l = extraerLead({ canal: "web", texto: "soy Pepe, 600000000", nombre: "ana lópez", email: "ANA@EXAMPLE.COM", telefono: "611 22 33 44" }, AHORA, "x");
    expect(l).toMatchObject({ nombre: "Ana López", email: "ana@example.com", telefono: "+34611223344", etapa: "nuevo", canal: "web" });
  });
});

describe("deduplicación", () => {
  it("fusiona por teléfono y conserva lo que ya había", () => {
    for (const lang of ["es", "en"] as const) {
      const [a, , dup] = EJEMPLOS[lang];
      let r = anadirLead([], extraerLead(a.entrada, AHORA, "1"));
      expect(r.fusionado).toBe(false);
      r = anadirLead(r.leads, extraerLead(dup.entrada, dias(1), "2"));
      expect(r.fusionado).toBe(true);
      expect(r.leads).toHaveLength(1);
      expect(r.lead.mensajes).toHaveLength(2);
      expect(r.lead.interes).toBe("presupuesto"); // no baja de presupuesto a cita
      expect(r.lead.creado).toBe(AHORA.toISOString());
      expect(r.lead.actualizado).toBe(dias(1).toISOString());
    }
  });

  it("fusiona por correo y reabre un contacto perdido", () => {
    const viejo: Lead = { ...extraerLead({ canal: "correo", texto: "info", email: "a@example.com" }, AHORA, "1"), etapa: "perdido" };
    const r = anadirLead([viejo], extraerLead({ canal: "web", texto: "Quiero presupuesto urgente", email: "A@example.com" }, dias(2), "2"));
    expect(r.fusionado).toBe(true);
    expect(r.lead).toMatchObject({ etapa: "nuevo", urgencia: "alta", interes: "presupuesto" });
  });

  it("no fusiona contactos sin datos y los marca incompletos", () => {
    const r1 = anadirLead([], extraerLead({ canal: "instagram", texto: "hola, info?" }, AHORA, "1"));
    const r2 = anadirLead(r1.leads, extraerLead({ canal: "instagram", texto: "hola de nuevo" }, AHORA, "2"));
    expect(r2.incompleto).toBe(true);
    expect(r2.leads).toHaveLength(2);
  });
});

describe("etapas y recordatorios", () => {
  it("mueve de etapa y actualiza la fecha", () => {
    const ls = leadsIniciales(AHORA, "es");
    const m = moverEtapa(ls, "L-2", "presupuesto", dias(1));
    expect(m.find((l) => l.id === "L-2")).toMatchObject({ etapa: "presupuesto", actualizado: dias(1).toISOString() });
    expect(etapaVecina("nuevo", -1)).toBeNull();
    expect(etapaVecina("nuevo", 1)).toBe("contactado");
    expect(etapaVecina("perdido", 1)).toBeNull();
  });

  it("avisa de los leads abiertos parados X días, antes si son urgentes", () => {
    const ls = leadsIniciales(AHORA, "es"); // L-1 presupuesto hace 4 d, L-2 contactado hace 1 d, L-3 ganado
    expect(recordatorios(ls, AHORA, 3, "es").map((r) => r.lead.id)).toEqual(["L-1"]);
    expect(recordatorios(ls, dias(2), 3, "es").map((r) => r.lead.id)).toEqual(["L-1", "L-2"]);
    const urg = ls.map((l) => (l.id === "L-2" ? { ...l, urgencia: "alta" as const } : l));
    expect(recordatorios(urg, dias(1), 4, "en").map((r) => r.lead.id)).toEqual(["L-1", "L-2"]);
    expect(recordatorios(ls, AHORA, 3, "en")[0].texto).toMatch(/Martha|Marta/);
  });
});

describe("mensajes y exportación", () => {
  const l = extraerLead(EJEMPLOS.en[1].entrada, AHORA, "1");
  it("respuesta automática y aviso al dueño en los dos idiomas", () => {
    expect(respuestaAutomatica(l, "Example Renovations", "en")).toMatch(/^Hi George, thanks.*today\.$/);
    const es = extraerLead(EJEMPLOS.es[1].entrada, AHORA, "1");
    expect(respuestaAutomatica(es, "Reformas Ejemplo", "es")).toMatch(/^Hola Jorge, gracias.*hoy mismo\.$/);
    expect(avisoDueno(l, false, "en")).toMatch(/URGENT · New lead \(Email\)\nGeorge Ramos · george\.demo@example\.com/);
    expect(respuestaAutomatica(extraerLead({ canal: "instagram", texto: "info?" }, AHORA, "2"), "X", "es")).toMatch(/teléfono o un correo/);
  });

  it("CSV con cabeceras de CRM, comas escapadas y fórmulas protegidas", () => {
    const csv = aCSV([l, { ...l, id: "2", nombre: "=cmd", mensajes: ['dijo "hola", vale'] }]);
    const filas = csv.replace("\uFEFF", "").trim().split("\r\n");
    expect(filas[0]).toBe(COLUMNAS_CSV.join(","));
    expect(filas[1].startsWith("George,Ramos,george.demo@example.com,,New,Email,Problem or complaint,High,")).toBe(true);
    expect(filas[2]).toContain(`'=cmd`);
    expect(filas[2]).toContain(`"dijo ""hola"", vale"`);
  });
});

describe("casos encontrados probando a mano", () => {
  it("firma seguida del teléfono", () => {
    expect(extraerNombre("Buenas tardes,\nnecesito presupuesto.\n\nUn saludo,\nMarta Gil\nTel. 928 123 456")).toBe("Marta Gil");
    expect(extraerNombre("Hi,\nquote please\n\nBest regards,\nPeter Example\nMob: +44 7700 900999")).toBe("Peter Example");
  });
  it("el aviso no repite el contacto ni deja comillas vacías", () => {
    const l = extraerLead({ canal: "web", texto: "", email: "marta.gil@example.com" }, AHORA, "1");
    const a = avisoDueno(l, false, "es");
    expect(a).toBe("Nuevo contacto (Formulario web)\nSin nombre · marta.gil@example.com\nPide información · Nuevo");
  });
});

describe("arreglos 20/12: CSV y duplicado", () => {
  it("los teléfonos salen sin apóstrofo y las fórmulas siguen protegidas", async () => {
    const { celdaSegura } = await import("./texto");
    expect(celdaSegura("+34612345678")).toBe("+34612345678");
    expect(celdaSegura("-10,00")).toBe("-10,00");
    expect(celdaSegura("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(celdaSegura("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(celdaSegura("-2+3+cmd")).toBe("'-2+3+cmd");
    const l = extraerLead({ canal: "web", texto: "hola", telefono: "611 22 33 44" }, AHORA, "1");
    expect(aCSV([l]).split("\r\n")[1]).toContain(",+34611223344,");
  });
});
