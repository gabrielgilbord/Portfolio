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

describe("recepcionista en inglés", () => {
  const hablar = (...f: string[]) => f.reduce(responder, inicio("en"));

  it("saludo, preguntas y cierre en inglés", () => {
    const e = hablar("Hi, a pipe has burst under the kitchen sink and water is pouring out", "Peter Smith", "07700 900123", "Maspalomas", "yes");
    expect(e.historial[0].texto).toMatch(/^Example Plumbing, good morning/);
    expect(e.historial[2].texto).toMatch(/^Until the technician arrives, turn off the main water valve/);
    expect(e.historial[2].texto).toMatch(/Got it, I'll mark it as urgent\. Could I have your name/);
    expect(e.paso).toBe("fin");
    expect(e.datos).toMatchObject({ nombre: "Peter Smith", telefono: "07700 900123", zona: "Maspalomas", prioridad: "urgente", oficio: "fontaneria" });
    expect(e.historial.at(-1)?.texto).toMatch(/^Perfect, Peter\. I'm passing this to the technician now as urgent and they'll call you on 07700 900123\. Thanks for calling Example Plumbing\.$/);
    expect(e.lang).toBe("en");
  });

  it("todo de golpe, con número internacional y presupuesto", () => {
    const e = hablar("Hello, my name is Anna Jones, I'm in Puerto Rico, my number is +44 7700 900456 and I'd like a quote to replace the water heater");
    expect(e.paso).toBe("confirmar");
    expect(e.datos).toMatchObject({ nombre: "Anna Jones", zona: "Puerto Rico", telefono: "+44 7700 900456", prioridad: "presupuesto" });
    expect(e.historial.at(-1)?.texto).toMatch(/^Let me read that back: Anna Jones, phone \+44 7700 900456, in Puerto Rico\..*Priority: quote\. Is that all correct\?$/);
  });

  it("«I'm locked out» no es un nombre, y pregunta la urgencia en inglés", () => {
    let e = hablar("I'm locked out of my flat");
    expect(e.datos.nombre).toBeUndefined();
    expect(e.datos).toMatchObject({ oficio: "cerrajeria", prioridad: "urgente" });
    e = hablar("The toilet is running constantly", "Tom", "+34 655 12 34 56", "in Telde");
    expect(e.paso).toBe("urgencia");
    expect(e.historial.at(-1)?.texto).toMatch(/Is it urgent for today/);
    e = responder(e, "no rush, this week is fine");
    expect(e.datos.prioridad).toBe("esta-semana");
    expect(e.datos.telefono).toBe("655 12 34 56");
  });

  it("corrige datos y avisos de seguridad en inglés", () => {
    let e = hablar("I can smell gas in the kitchen", "Mary", "07700 900789", "Arucas", "yes");
    expect(e.historial[2].texto).toMatch(/If you can smell gas.*112/);
    e = hablar("Sparks coming from a socket", "Mary", "07700 900789", "Arucas");
    expect(e.datos.oficio).toBe("electricidad");
    e = responder(e, "no, my number is 07700 900111");
    expect(e.datos.telefono).toBe("07700 900111");
    expect(e.historial.at(-1)?.texto).toMatch(/^Corrected\. Let me read that back/);
    e = hablar("Leaking tap", "asdf");
    expect(e.historial.at(-1)?.texto).toBe("Sorry, I didn't understand. Could I have your name, please?");
    e = responder(hablar("Leaking tap", "Bob"), "sorry, my name is Robert Brown");
    expect(e.datos.nombre).toBe("Robert Brown");
    expect(e.historial.at(-1)?.texto).toMatch(/^Sorry, Robert, let me fix that\. What number/);
  });

  it("resumen para el dueño en inglés", () => {
    const e = hablar("Water pouring from the ceiling", "Jane", "07700 900222", "Telde", "yes");
    const r = resumenDueno(crearAviso(e.datos, e.seguridad)!, "en");
    expect(r).toMatch(/^🔴 URGENT · New job AV-/);
    expect(r).toContain("Area: Telde");
    expect(r).toContain("Safety advice was given.");
  });
});

describe("saludos en inglés", () => {
  it("«hey there, …» no se cuela en el problema", () => {
    const e = responder(inicio("en"), "hey there, my boiler stopped working");
    expect(e.datos.problema).toBe("My boiler stopped working");
    expect(responder(inicio("en"), "Good morning! The sink is blocked").datos.problema).toBe("The sink is blocked");
  });
});

describe("arreglos 20/12: el cliente no sigue el orden de las preguntas", () => {
  it("empieza presentándose: guarda el nombre y pregunta el problema", () => {
    let e = conversar("Hola, me llamo Pedro Suárez");
    expect(e.datos).toMatchObject({ nombre: "Pedro Suárez" });
    expect(e.datos.problema).toBeUndefined();
    expect(e.paso).toBe("problema");
    expect(e.historial.at(-1)?.texto).toMatch(/^Gracias, Pedro\. Cuénteme qué le pasa/);
    e = responder(e, "Se me ha roto el grifo de la cocina");
    expect(e.datos.problema).toBe("Se me ha roto el grifo de la cocina");
    expect(e.paso).toBe("telefono");
  });

  it("se presenta y cuenta el problema en el mismo mensaje", () => {
    const e = conversar("Hola, me llamo Pedro Suárez, se me ha roto el grifo de la cocina");
    expect(e.datos).toMatchObject({ nombre: "Pedro Suárez", problema: "Se me ha roto el grifo de la cocina" });
    expect(e.paso).toBe("telefono");
  });

  it("da la dirección cuando se le pide el teléfono: se apunta y se repite la pregunta", () => {
    let e = conversar("Gotea el grifo", "Marta", "Calle Mayor 3, Telde");
    expect(e.datos.zona).toBe("Calle Mayor 3, Telde");
    expect(e.paso).toBe("telefono");
    expect(e.historial.at(-1)?.texto).toMatch(/^Apuntado\. ¿En qué teléfono/);
    e = responder(e, "655443322");
    expect(e.paso).toBe("urgencia"); // la zona ya la tenía
  });

  it("«Sí, es urgente» cuando pregunta la zona no es una zona", () => {
    const e = conversar("Gotea el grifo", "Marta", "655443322", "Sí, es urgente");
    expect(e.datos.zona).toBeUndefined();
    expect(e.datos.prioridad).toBe("urgente");
    expect(e.paso).toBe("zona");
    expect(e.historial.at(-1)?.texto).toMatch(/¿En qué zona o dirección/);
  });

  it("lo mismo en inglés", () => {
    let e = ["Hi, my name is Peter Smith"].reduce(responder, inicio("en"));
    expect(e.datos).toMatchObject({ nombre: "Peter Smith" });
    expect(e.paso).toBe("problema");
    expect(e.historial.at(-1)?.texto).toMatch(/^Thanks, Peter\. Tell me what's happening/);
    e = ["The kitchen tap is leaking", "12 High Street, Maspalomas"].reduce(responder, e);
    expect(e.datos.zona).toBe("12 High Street, Maspalomas");
    expect(e.paso).toBe("telefono");
    e = ["07700 900123", "yes it's urgent"].reduce(responder, ["Leaking tap", "Ann", "07700 900123"].reduce(responder, inicio("en")));
    expect(e.datos.zona).toBeUndefined();
    expect(e.datos.prioridad).toBe("urgente");
  });

  it("«se me sale el agua del calentador» da el aviso de seguridad", () => {
    expect(avisoSeguridad("se me sale el agua del calentador")).toMatch(/llave de paso/);
    expect(conversar("se me sale el agua del calentador").historial.at(-1)?.texto).toMatch(/^Mientras llega el técnico, cierre la llave de paso/);
  });
});

describe("arreglos 20/12: confirmación y saludos", () => {
  it("una respuesta que no es sí ni no en la confirmación no borra nada", () => {
    let e = conversar("quería un presupuesto para cambiar la bañera", "Luis", "es en Vecindario y mi móvil 600 11 22 33");
    expect(e.paso).toBe("confirmar");
    e = responder(e, "presupuesto");
    expect(e.paso).toBe("confirmar");
    expect(e.historial.at(-1)?.texto).toMatch(/Dígame sí o no/);
    e = responder(e, "no");
    expect(e.paso).toBe("corregir");
    e = responder(e, "correcto");
    expect(e.paso).toBe("fin");
    expect(e.datos.problema).toBe("Quería un presupuesto para cambiar la bañera");
  });
  it("un saludo solo recibe otro saludo", () => {
    expect(conversar("Hola").historial.at(-1)?.texto).toBe("¡Hola! Cuénteme qué le pasa, aunque sea por encima.");
    expect(["hi"].reduce(responder, inicio("en")).historial.at(-1)?.texto).toBe("Hello! Tell me what's happening, even roughly.");
  });
  it("muletillas fuera del problema", () => {
    expect(conversar("Mira, el termo pierde agua por abajo").datos.problema).toBe("El termo pierde agua por abajo");
  });
});
