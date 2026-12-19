import { describe, expect, it } from "vitest";
import {
  avisoSeguridad,
  crearAviso,
  detectarOficio,
  detectarPrioridad,
  extraerNombre,
  extraerTelefono,
  extraerZona,
  inicio,
  responder,
  resumenDueno,
  validarDatosAviso,
  type Estado,
} from "./recepcionista";

const conversar = (...frases: string[]): Estado => frases.reduce(responder, inicio());

describe("extracción", () => {
  it("reconoce teléfonos españoles con prefijo, espacios y guiones", () => {
    expect(extraerTelefono("mi móvil es el 612 34 56 78")).toBe("612 34 56 78");
    expect(extraerTelefono("+34 928-123-456")).toBe("928 12 34 56");
    expect(extraerTelefono("0034612345678")).toBe("612 34 56 78");
    expect(extraerTelefono("el 12345")).toBeUndefined();
    expect(extraerTelefono("512345678")).toBeUndefined();
  });

  it("saca el nombre de frases habituales", () => {
    expect(extraerNombre("Hola, me llamo ana pérez y vivo en Telde")).toBe("Ana Pérez");
    expect(extraerNombre("soy Carmen de Arucas")).toBe("Carmen");
    expect(extraerNombre("Juan Santana", true)).toBe("Juan Santana");
    expect(extraerNombre("soy el vecino del tercero")).toBeUndefined();
    expect(extraerNombre("612345678", true)).toBeUndefined();
  });

  it("reconoce zonas de Gran Canaria y alias", () => {
    expect(extraerZona("es en Vecindario")).toBe("Vecindario");
    expect(extraerZona("en las palmas, por Triana")).toBe("Triana");
    expect(extraerZona("San Mateo")).toBe("Vega de San Mateo");
    expect(extraerZona("calle Inventada 3", true)).toBe("Calle Inventada 3");
    expect(extraerZona("calle Inventada 3")).toBeUndefined();
  });

  it("clasifica oficio y prioridad", () => {
    expect(detectarOficio("el aire acondicionado gotea")).toBe("climatizacion");
    expect(detectarOficio("se me ha roto la llave de paso")).toBe("fontaneria");
    expect(detectarOficio("salta el diferencial")).toBe("electricidad");
    expect(detectarOficio("me he quedado fuera de casa")).toBe("cerrajeria");
    expect(detectarPrioridad("se me está inundando la cocina")).toBe("urgente");
    expect(detectarPrioridad("quería un presupuesto para cambiar el termo")).toBe("presupuesto");
    expect(detectarPrioridad("no es urgente, gotea un poco")).toBe("esta-semana");
    expect(detectarPrioridad("gotea un grifo")).toBeUndefined();
  });

  it("da indicaciones de seguridad con gas, humo o agua", () => {
    expect(avisoSeguridad("huele a gas en la cocina")).toMatch(/112/);
    expect(avisoSeguridad("sale humo del enchufe")).toMatch(/interruptor general/);
    expect(avisoSeguridad("se ha reventado una tubería")).toMatch(/llave de paso/);
    expect(avisoSeguridad("gotea el grifo")).toBeNull();
  });
});

describe("conversación de guion", () => {
  it("recoge todos los datos paso a paso y termina tras confirmar", () => {
    const e = conversar("Se me ha reventado una tubería en el baño", "Ana Pérez", "612 34 56 78", "Telde", "sí");
    expect(e.paso).toBe("fin");
    expect(e.datos).toMatchObject({ nombre: "Ana Pérez", telefono: "612 34 56 78", zona: "Telde", prioridad: "urgente", oficio: "fontaneria" });
    expect(e.seguridad).toMatch(/llave de paso/);
    expect(e.historial.at(-1)?.texto).toMatch(/612 34 56 78/);
  });

  it("aprovecha los datos que el cliente da de golpe", () => {
    const e = conversar("Hola, soy Luis, te llamo desde Arucas, el 699112233, quería un presupuesto para cambiar el termo");
    expect(e.paso).toBe("confirmar");
    expect(e.datos).toMatchObject({ nombre: "Luis", zona: "Arucas", telefono: "699 11 22 33", prioridad: "presupuesto" });
  });

  it("pregunta la urgencia si no se deduce", () => {
    let e = conversar("Gotea el grifo de la cocina", "Marta", "655443322", "Schamann");
    expect(e.paso).toBe("urgencia");
    e = responder(e, "puede esperar");
    expect(e.paso).toBe("confirmar");
    expect(e.datos.prioridad).toBe("esta-semana");
  });

  it("vuelve a pedir el teléfono si no es válido", () => {
    const e = conversar("Gotea el grifo", "Marta", "el 1234");
    expect(e.paso).toBe("telefono");
    expect(e.historial.at(-1)?.texto).toMatch(/nueve cifras/);
  });

  it("permite corregir un dato antes de cerrar", () => {
    let e = conversar("Gotea el grifo", "Marta", "655443322", "Schamann", "no es urgente");
    e = responder(e, "no, el teléfono es 611000111");
    expect(e.paso).toBe("confirmar");
    expect(e.datos.telefono).toBe("611 00 01 11");
    e = responder(e, "no");
    expect(e.paso).toBe("corregir");
    e = responder(e, "es en Tamaraceite");
    expect(e.datos.zona).toBe("Tamaraceite");
    e = responder(e, "vale");
    expect(e.paso).toBe("fin");
  });

  it("ignora mensajes vacíos y no responde tras terminar", () => {
    const e = conversar("Gotea el grifo", "Marta", "655443322", "Schamann", "no es urgente", "sí");
    expect(responder(e, "hola otra vez")).toBe(e);
    expect(responder(inicio(), "   ").historial).toHaveLength(1);
  });
});

describe("salida", () => {
  const e = conversar("Huele a gas en la cocina", "Pedro", "928 00 11 22", "Ingenio", "sí");
  const aviso = crearAviso(e.datos, e.seguridad, new Date("2026-12-19T10:05:00Z"))!;

  it("genera una ficha válida según el esquema", () => {
    expect(aviso.prioridad).toBe("urgente");
    const { id, creado, aviso_seguridad, ...datos } = aviso;
    expect(id).toMatch(/^AV-261219-\d{4}$/);
    expect(creado).toBe("2026-12-19T10:05:00.000Z");
    expect(aviso_seguridad).toMatch(/112/);
    expect(validarDatosAviso(datos)).toEqual({ ok: true, valor: datos });
  });

  it("el resumen para el dueño incluye lo esencial", () => {
    const r = resumenDueno(aviso);
    expect(r).toMatch(/URGENTE/);
    expect(r).toMatch(/Pedro · 928 00 11 22/);
    expect(r).toMatch(/Zona: Ingenio/);
  });

  it("no crea ficha con datos incompletos", () => {
    expect(crearAviso({ nombre: "X" }, null)).toBeNull();
  });

  it("el validador rechaza salidas mal formadas de un LLM", () => {
    const r = validarDatosAviso({ nombre: "A", telefono: "123", zona: "Telde", problema: "fuga", oficio: "pintura", prioridad: "ya", extra: 1 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.join(" ")).toMatch(/nombre.*telefono.*oficio.*prioridad.*no permitidos/);
  });
});

describe("errores del visitante (pruebas manuales)", () => {
  it("no acepta tecleo al azar como nombre", () => {
    const e = conversar("tengo el váter atascado", "asdf");
    expect(e.paso).toBe("nombre");
    expect(e.datos.nombre).toBeUndefined();
  });
  it("«me llamo…» en otro paso corrige el nombre y repite la pregunta", () => {
    let e = conversar("tengo el váter atascado", "Pedrito");
    e = responder(e, "perdona, me llamo Pedro Suárez");
    expect(e.datos.nombre).toBe("Pedro Suárez");
    expect(e.paso).toBe("telefono");
    expect(e.historial.at(-1)?.texto).toMatch(/Perdone, Pedro, lo corrijo\. ¿En qué teléfono/);
  });
});
describe("nombres legítimos que no deben rechazarse", () => {
  it("Nadal, Ng Lyn, Prudencio", () => {
    expect(extraerNombre("Nadal", true)).toBe("Nadal");
    expect(extraerNombre("Lyn Ng", true)).toBe("Lyn Ng");
    expect(extraerNombre("xkcd", true)).toBeUndefined();
    expect(extraerNombre("Prudencio", true)).toBe("Prudencio");
  });
});
