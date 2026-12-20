import { describe, expect, it } from "vitest";
import { diasEntre, fechaLarga, sumarDias } from "./fechas";
import { planRecordatorios, proximo, siguienteHabil, normalizarReglas, REGLAS_POR_DEFECTO, type Presupuesto } from "./presupuestos";
import { detectarDia, detectarHora, detectarIntencion, huecosLibres, nuevaConversacion, proyectarMes, responderCita, LIMITE_GRATIS_SERVICIO, type EstadoCitas } from "./citas";
import { ajustarFranja, clasificar, planResenas, REGLAS_RESENAS } from "./resenas";
import { aCSV, aNumero, comprobar, FACTURAS_EJEMPLO, LINEAS_EJEMPLO, redondear, validarFactura } from "./facturas";

/* ---------------------------------------------------------------- fechas */
describe("fechas", () => {
  it("suma días cruzando meses y años", () => {
    expect(sumarDias("2026-12-30", 3)).toBe("2027-01-02");
    expect(diasEntre("2026-12-19", "2027-01-02")).toBe(14);
    expect(fechaLarga("2026-12-24")).toBe("jueves 24 de diciembre");
  });
});

/* ---------------------------------------------------------------- presupuestos */
describe("seguimiento de presupuestos", () => {
  const base: Presupuesto = { id: "P1", cliente: "Rosa Medina", concepto: "Cambio de termo", importe: 420, enviado: "2026-12-14", estado: "enviado", canal: "whatsapp" };

  it("mueve los envíos de fin de semana y festivos al siguiente día hábil", () => {
    expect(siguienteHabil("2026-12-19", REGLAS_POR_DEFECTO)).toBe("2026-12-21"); // sábado → lunes
    expect(siguienteHabil("2026-12-25", { soloLaborables: true, festivos: ["2026-12-25"] })).toBe("2026-12-28");
    expect(siguienteHabil("2026-12-19", { soloLaborables: false, festivos: [] })).toBe("2026-12-19");
  });

  it("programa los recordatorios según las reglas y para tras el máximo", () => {
    const plan = planRecordatorios(base, REGLAS_POR_DEFECTO, "2026-12-15");
    expect(plan.recordatorios.map((r) => r.dia)).toEqual(["2026-12-17", "2026-12-22", "2026-12-28"]);
    expect(plan.recordatorios.map((r) => r.situacion)).toEqual(["programado", "programado", "programado"]);
    expect(plan.fin.motivo).toBe("pendiente");
    expect(plan.recordatorios[2].asunto).toMatch(/sin compromiso/);
  });

  it("marca enviados, hoy y programados respecto al día actual", () => {
    const plan = planRecordatorios(base, REGLAS_POR_DEFECTO, "2026-12-22");
    expect(plan.recordatorios.map((r) => r.situacion)).toEqual(["enviado", "hoy", "programado"]);
    expect(proximo(plan)?.intento).toBe(2);
    const fin = planRecordatorios(base, REGLAS_POR_DEFECTO, "2027-01-10");
    expect(fin.fin.motivo).toBe("maximo");
    expect(proximo(fin)).toBeUndefined();
  });

  it("no envía nada si el presupuesto está aceptado o rechazado", () => {
    expect(planRecordatorios({ ...base, estado: "aceptado" }, REGLAS_POR_DEFECTO, "2026-12-15").recordatorios).toHaveLength(0);
    expect(planRecordatorios({ ...base, estado: "rechazado" }, REGLAS_POR_DEFECTO, "2026-12-15").fin.motivo).toBe("rechazado");
  });

  it("respeta un máximo de 1 o 0 intentos", () => {
    const uno = planRecordatorios(base, { ...REGLAS_POR_DEFECTO, maximo: 1 }, "2026-12-15");
    expect(uno.recordatorios).toHaveLength(1);
    expect(planRecordatorios(base, { ...REGLAS_POR_DEFECTO, maximo: 0 }, "2026-12-15").recordatorios).toHaveLength(0);
  });

  it("acota reglas absurdas", () => {
    expect(normalizarReglas({ primero: -4, intervalo: 900, maximo: 99 })).toMatchObject({ primero: 1, intervalo: 30, maximo: 6 });
  });

  it("los textos son amables y no insistentes", () => {
    const textos = planRecordatorios(base, REGLAS_POR_DEFECTO, "2026-12-15").recordatorios.map((r) => r.texto);
    expect(textos[0]).toMatch(/Hola, Rosa/);
    expect(textos.join(" ")).not.toMatch(/últim[ao] oportunidad|urgente|oferta/i);
    expect(textos[1]).toMatch(/no te escribo más/);
  });
});

/* ---------------------------------------------------------------- citas */
describe("citas por WhatsApp", () => {
  const HOY = "2026-12-21"; // lunes
  const hablar = (e: EstadoCitas, ...f: string[]) => f.reduce((acc, t) => responderCita(acc, t), e);

  it("interpreta días y horas", () => {
    expect(detectarDia("¿tenéis hueco el jueves?", HOY)).toBe("2026-12-24");
    expect(detectarDia("mañana por la tarde", HOY)).toBe("2026-12-22");
    expect(detectarDia("el viernes por la mañana", HOY)).toBe("2026-12-25");
    expect(detectarDia("por la mañana", HOY)).toBeUndefined();
    expect(detectarDia("el 2", HOY)).toBe("2027-01-02");
    expect(detectarDia("hoy", HOY)).toBe(HOY);
    expect(detectarHora("a las 10")).toBe(600);
    expect(detectarHora("a las 5 y media")).toBe(1050);
    expect(detectarHora("10:15")).toBe(615);
    expect(detectarIntencion("quiero cancelar")).toBe("cancelar");
    expect(detectarIntencion("¿me puedes cambiar la cita?")).toBe("cambiar");
  });

  it("calcula huecos sin solapes y respeta el horario", () => {
    const agenda = [{ id: "a", dia: HOY, inicio: 600, minutos: 60, servicio: "facial", mia: false }];
    const libres = huecosLibres(agenda, HOY, "manicura", HOY);
    expect(libres[0]).toBe(540);
    expect(libres).not.toContain(570); // 9:30 + 45 min choca con 10:00
    expect(libres).toContain(660);
    expect(libres.every((t) => (t >= 540 && t + 45 <= 840) || (t >= 960 && t + 45 <= 1200))).toBe(true);
    expect(huecosLibres([], "2026-12-27", "manicura", HOY)).toEqual([]); // domingo cerrado
    expect(huecosLibres([], HOY, "manicura", HOY, 17 * 60)).not.toContain(1020); // ya pasada
  });

  it("reserva, cambia y cancela una cita", () => {
    let e: EstadoCitas = { ...nuevaConversacion(HOY), agenda: [] };
    e = hablar(e, "¿tenéis hueco el jueves para manicura?");
    expect(e.historial.at(-1)?.huecos?.length).toBeGreaterThan(0);
    e = hablar(e, "a las 10");
    expect(e.miCita).toBe("mia-2026-12-24-600");
    expect(e.historial.at(-1)?.texto).toMatch(/Reservado/);

    e = hablar(e, "¿puedo cambiarla al lunes 28?", "a las 17:00"); // el viernes 25 es festivo
    const mia = e.agenda.find((c) => c.id === e.miCita)!;
    expect(mia).toMatchObject({ dia: "2026-12-28", inicio: 1020 });

    e = hablar(e, "al final no puedo ir, cancela");
    expect(e.miCita).toBeNull();
    expect(e.agenda.some((c) => c.mia)).toBe(false);
  });

  it("pregunta el servicio si no lo dicen y propone alternativas si la hora no cabe", () => {
    let e: EstadoCitas = { ...nuevaConversacion(HOY), agenda: [{ id: "x", dia: "2026-12-22", inicio: 600, minutos: 60, servicio: "facial", mia: false }] };
    e = hablar(e, "hola, ¿hay hueco mañana?");
    expect(e.historial.at(-1)?.texto).toMatch(/qué servicio/);
    e = hablar(e, "depilación", "a las 10:15");
    expect(e.historial.at(-1)?.texto).toMatch(/no me cabe/);
    e = hablar(e, "la primera");
    expect(e.miCita).not.toBeNull();
  });

  it("cuenta los mensajes de servicio y proyecta el mes frente al límite gratuito", () => {
    const e = hablar(nuevaConversacion(HOY), "hola", "hueco el martes para facial");
    expect(e.mensajesServicio).toBe(2);
    expect(proyectarMes(150, 6)).toEqual({ mensajes: 900, gratis: 900, dePago: 0, porcentaje: 90 });
    expect(proyectarMes(300, 6)).toMatchObject({ mensajes: 1800, gratis: LIMITE_GRATIS_SERVICIO, dePago: 800, porcentaje: 100 });
  });

  it("la agenda ficticia es estable para el mismo día", () => {
    expect(nuevaConversacion(HOY).agenda).toEqual(nuevaConversacion(HOY).agenda);
  });
});

/* ---------------------------------------------------------------- reseñas */
describe("petición de reseñas", () => {
  const t = { cliente: "Nayra Suárez", trabajo: "Cambio de bajante", terminado: new Date(2026, 11, 21, 12, 30) };

  it("clasifica respuestas, también con negaciones", () => {
    expect(clasificar("todo perfecto, muchas gracias")).toBe("positiva");
    expect(clasificar("ningún problema, quedó genial")).toBe("positiva");
    expect(clasificar("pues sigue goteando por debajo")).toBe("negativa");
    expect(clasificar("muy bien, aunque me dejaron el suelo sucio")).toBe("negativa");
    expect(clasificar("ok")).toBe("neutra");
    expect(clasificar("buenas tardes")).toBe("neutra");
  });

  it("no envía de noche: pasa a la apertura", () => {
    expect(ajustarFranja(new Date(2026, 11, 21, 22, 10), [9, 21]).getHours()).toBe(9);
    expect(ajustarFranja(new Date(2026, 11, 21, 22, 10), [9, 21]).getDate()).toBe(22);
    expect(ajustarFranja(new Date(2026, 11, 21, 7, 0), [9, 21]).getDate()).toBe(21);
  });

  it("sin respuesta: mensaje a las 2 h y un único recordatorio", () => {
    const ev = planResenas(t);
    expect(ev.map((x) => x.tipo)).toEqual(["mensaje", "recordatorio", "fin"]);
    expect(ev[0].cuando.getHours()).toBe(14);
    expect(ev[0].texto).toMatch(/reseña/);
    expect(ev[0].texto).toMatch(/no ha quedado bien/);
    expect((ev[1].cuando.getTime() - ev[0].cuando.getTime()) / 3_600_000).toBe(REGLAS_RESENAS.recordatorio);
  });

  it("si el cliente se queja, avisa al dueño y no manda el recordatorio", () => {
    const ev = planResenas(t, REGLAS_RESENAS, { texto: "Sigue goteando la tubería", trasHoras: 3 });
    expect(ev.map((x) => x.tipo)).toEqual(["mensaje", "aviso-dueno", "mensaje", "fin"]);
    expect(ev[1].para).toBe("dueno");
    expect(ev.some((x) => x.tipo === "recordatorio")).toBe(false);
  });

  it("si responde contento, agradece y no insiste", () => {
    const ev = planResenas(t, REGLAS_RESENAS, { texto: "genial, gracias", trasHoras: 1 });
    expect(ev.map((x) => x.tipo)).toEqual(["mensaje", "gracias", "fin"]);
  });

  it("una respuesta posterior al recordatorio no cambia la secuencia", () => {
    expect(planResenas(t, REGLAS_RESENAS, { texto: "fatal", trasHoras: 100 }).map((x) => x.tipo)).toEqual(["mensaje", "recordatorio", "fin"]);
  });
});

/* ---------------------------------------------------------------- facturas */
describe("facturas a hoja", () => {
  it("las facturas de ejemplo cuadran con sus líneas e impuestos", () => {
    for (const f of FACTURAS_EJEMPLO) {
      const suma = redondear(LINEAS_EJEMPLO[f.archivo].reduce((s, l) => s + l.cantidad * l.precio, 0));
      expect(suma).toBe(f.base);
      expect(comprobar(f)).toEqual([]);
    }
  });

  it("detecta totales que no cuadran y campos vacíos", () => {
    const mal = { ...FACTURAS_EJEMPLO[0], total: 999, proveedor: "", fecha: "2/12/26" };
    const campos = comprobar(mal).map((a) => a.campo);
    expect(campos).toEqual(expect.arrayContaining(["total", "proveedor", "fecha"]));
  });

  it("lee números con coma o punto", () => {
    expect(aNumero("1.326,80 €")).toBe(1326.8);
    expect(aNumero("212.5")).toBe(212.5);
    expect(aNumero("abc")).toBe(0);
  });

  it("genera CSV para Excel en español y protege fórmulas", () => {
    const csv = aCSV([FACTURAS_EJEMPLO[0], { ...FACTURAS_EJEMPLO[1], proveedor: '=HYPERLINK("x")' }]);
    const lineas = csv.replace("\uFEFF", "").trim().split("\r\n");
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(lineas[0]).toBe("Fecha;Proveedor;NIF;Número;Base imponible;Impuesto;Tipo %;Cuota;Total");
    expect(lineas[1]).toBe("2026-12-02;Suministros Ficticios del Atlántico S.L.;B00000001;FA-2026/0412;503,40;IGIC;7;35,24;538,64");
    expect(lineas[2]).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it("valida la salida de un modelo de visión", () => {
    const { archivo, ...datos } = FACTURAS_EJEMPLO[2];
    expect(validarFactura(datos, archivo)).toEqual(FACTURAS_EJEMPLO[2]);
    expect(validarFactura({ ...datos, impuesto: "IRPF" }, archivo)).toBeNull();
    expect(validarFactura("hola", archivo)).toBeNull();
  });
});

/* ---------------------------------------------------------------- versión en inglés */
describe("demos 2 y 5 en inglés", () => {
  it("recordatorios de presupuesto en inglés", () => {
    const p: Presupuesto = { id: "P1", cliente: "Rose M.", concepto: "Water heater replacement", importe: 420, enviado: "2026-12-14", estado: "enviado", canal: "correo" };
    const plan = planRecordatorios(p, REGLAS_POR_DEFECTO, "2026-12-15", "Example Plumbing", "en");
    expect(plan.recordatorios[0].texto).toMatch(/^Hi Rose, it's Example Plumbing\. .*water heater replacement \(€420\) we sent on Monday 14 December/);
    expect(plan.recordatorios[2].asunto).toMatch(/no obligation/);
    expect(plan.fin.texto).toMatch(/Stops as soon as/);
    expect(planRecordatorios({ ...p, estado: "aceptado" }, REGLAS_POR_DEFECTO, "2026-12-15", "X", "en").fin.texto).toMatch(/Accepted/);
  });

  it("reseñas en inglés y clasificación de respuestas en inglés", () => {
    const t = { cliente: "Nadia S.", trabajo: "Kitchen tap replacement", terminado: new Date(2026, 11, 21, 12, 30) };
    expect(clasificar("All perfect, thank you!")).toBe("positiva");
    expect(clasificar("It's still leaking under the sink")).toBe("negativa");
    expect(clasificar("no problems at all, great job")).toBe("positiva");
    const ev = planResenas(t, REGLAS_RESENAS, { texto: "still leaking", trasHoras: 2 }, "Example Plumbing", "en");
    expect(ev[0].texto).toMatch(/^Hi Nadia, it's Example Plumbing: thanks for trusting us with kitchen tap replacement/);
    expect(ev[1].texto).toMatch(/isn't happy/);
    expect(planResenas(t, REGLAS_RESENAS, undefined, "X", "en")[1].texto).toMatch(/one-time reminder/);
  });
});

describe("casos encontrados probando a mano", () => {
  it("reseñas: negaciones y retrasos son quejas", () => {
    expect(clasificar("No estoy nada contento")).toBe("negativa");
    expect(clasificar("Bien pero llegaron tarde")).toBe("negativa");
    expect(clasificar("no quedó bien el sellado")).toBe("negativa");
    expect(clasificar("I'm not very happy with it")).toBe("negativa");
    expect(clasificar("No hay problema, todo bien")).toBe("positiva");
    expect(clasificar("todo ok, el fontanero muy majo")).toBe("positiva");
  });
  it("presupuestos: singular con un intento", () => {
    const p: Presupuesto = { id: "P", cliente: "Rosa", concepto: "X", importe: 1, enviado: "2026-12-01", estado: "enviado", canal: "correo" };
    expect(planRecordatorios(p, { ...REGLAS_POR_DEFECTO, maximo: 1 }, "2027-01-01").fin.texto).toBe("Tras 1 intento se deja de insistir.");
  });
  it("citas: precio y hora ocupada al cambiar", () => {
    const HOY = "2026-12-21";
    let e: EstadoCitas = { ...nuevaConversacion(HOY), agenda: [{ id: "x", dia: "2026-12-28", inicio: 600, minutos: 60, servicio: "facial", mia: false }] };
    e = responderCita(e, "¿hay hueco el jueves para manicura a las 10?");
    expect(e.miCita).not.toBeNull();
    e = responderCita(e, "¿cuánto cuesta una manicura?");
    expect(e.historial.at(-1)?.texto).toMatch(/precios te los confirma una persona/);
    e = responderCita(e, "cámbiala al lunes 28 a las 10");
    expect(e.historial.at(-1)?.texto).toMatch(/a las 10:00 no me cabe/);
    e = responderCita(e, "la primera");
    expect(e.agenda.find((c) => c.id === e.miCita)?.dia).toBe("2026-12-28");
  });
});

describe("arreglos 20/12: festivos", () => {
  it("calcula Pascua y los festivos de España y Canarias", async () => {
    const { pascua, festivos, esFestivo } = await import("./fechas");
    expect(pascua(2026)).toBe("2026-04-05");
    expect(pascua(2027)).toBe("2027-03-28");
    expect(festivos(2026)).toEqual(expect.arrayContaining(["2026-01-06", "2026-04-02", "2026-04-03", "2026-05-30", "2026-12-08", "2026-12-25"]));
    expect(esFestivo("2026-12-25")).toBe(true);
    expect(esFestivo("2026-12-24")).toBe(false);
  });
  it("citas: no ofrece horas el 25 de diciembre", () => {
    expect(huecosLibres([], "2026-12-25", "manicura", "2026-12-21")).toEqual([]);
    expect(nuevaConversacion("2026-12-21").agenda.some((c) => c.dia === "2026-12-25")).toBe(false);
    const e = responderCita(nuevaConversacion("2026-12-21"), "¿tenéis hueco el viernes 25 para manicura?");
    expect(e.historial.at(-1)?.texto).toMatch(/estamos cerrados \(es festivo\)/);
    expect(e.historial.at(-1)?.huecos).toBeUndefined();
  });
  it("presupuestos: un recordatorio que cae en festivo pasa al siguiente día hábil", () => {
    expect(siguienteHabil("2026-12-25", { soloLaborables: true, festivos: [] })).toBe("2026-12-28");
    expect(siguienteHabil("2027-01-06", { soloLaborables: true, festivos: [] })).toBe("2027-01-07");
  });
});

describe("arreglos 20/12: reseñas y género", () => {
  const t = { cliente: "Nayra S.", trabajo: "Cambio de grifo", terminado: new Date(2026, 11, 21, 12, 30) };
  it("detecta quejas con palabras propias", () => {
    expect(clasificar("quedó regular, el grifo hace ruido")).toBe("negativa");
    expect(clasificar("It's a bit noisy now")).toBe("negativa");
    const ev = planResenas(t, REGLAS_RESENAS, { texto: "quedó regular, el grifo hace ruido", trasHoras: 2 });
    expect(ev.map((x) => x.tipo)).toEqual(["mensaje", "aviso-dueno", "mensaje", "fin"]);
  });
  it("una respuesta concreta que no es positiva también llega al dueño", () => {
    const ev = planResenas(t, REGLAS_RESENAS, { texto: "lo de la cocina lo hablamos mañana con calma", trasHoras: 2 });
    expect(ev.map((x) => x.tipo)).toEqual(["mensaje", "aviso-dueno", "mensaje", "fin"]);
    expect(ev[1].texto).toMatch(/conviene leerlo/);
    expect(planResenas(t, REGLAS_RESENAS, { texto: "ok", trasHoras: 2 }).map((x) => x.tipo)).toEqual(["mensaje", "gracias", "fin"]);
  });
  it("sin género en los textos", () => {
    const ev = planResenas(t, REGLAS_RESENAS, { texto: "fatal", trasHoras: 2 });
    expect(ev[1].texto).toMatch(/^⚠️ Queja de Nayra S\. sobre «Cambio de grifo»/);
    expect(ev[1].texto).not.toMatch(/content[oa]/);
    const p: Presupuesto = { id: "P", cliente: "Rosa M.", concepto: "Cambio de termo", importe: 1, enviado: "2026-12-14", estado: "enviado", canal: "correo" };
    const textos = planRecordatorios(p, REGLAS_POR_DEFECTO, "2026-12-15").recordatorios.map((r) => r.texto).join(" ");
    expect(textos).not.toMatch(/interesad[oa]|contento|content[ao]|seguro de|list[oa] para/);
    expect(textos).toMatch(/si te sigue interesando lo de cambio de termo/);
  });
});

describe("arreglos 20/12: citas y facturas en inglés", () => {
  const hoy = "2026-12-21"; // lunes
  const habla = (e: EstadoCitas, ...t: string[]) => t.reduce((x, m) => responderCita(x, m, 600), e);
  it("entiende días, horas e intenciones en inglés", () => {
    expect(detectarDia("tomorrow", hoy)).toBe("2026-12-22");
    expect(detectarDia("on Thursday", hoy)).toBe("2026-12-24");
    expect(detectarDia("the 29th", hoy)).toBe("2026-12-29");
    expect(detectarHora("at 5pm")).toBe(17 * 60);
    expect(detectarHora("10:30 am")).toBe(10 * 60 + 30);
    expect(detectarIntencion("Can you move it to Friday?")).toBe("cambiar");
    expect(detectarIntencion("Cancel my appointment")).toBe("cancelar");
    expect(detectarIntencion("Any slots on Thursday?")).toBe("reservar");
  });
  it("reserva, mueve y cancela una cita en inglés, y dice cerrado en festivo", () => {
    let e = nuevaConversacion(hoy, "en");
    expect(e.historial[0].texto).toContain("Example Beauty");
    e = habla(e, "Any slots on Tuesday for a manicure?");
    const r1 = e.historial.at(-1)!;
    expect(r1.texto).toMatch(/^For a manicure on Tuesday 22 December I have: /);
    e = habla(e, `at ${r1.huecos![0]}`);
    expect(e.historial.at(-1)!.texto).toMatch(/^Booked! Manicure on Tuesday 22 December at /);
    e = habla(e, "When is my appointment?");
    expect(e.historial.at(-1)!.texto).toMatch(/^You have a manicure on Tuesday 22 December/);
    e = habla(e, "Can you move it to Friday?");
    expect(e.historial.at(-1)!.texto).toBe("We're closed on Friday 25 December (public holiday). Would another day work?");
    e = habla(e, "Cancel my appointment");
    expect(e.historial.at(-1)!.texto).toMatch(/^Done: I've cancelled your manicure/);
    const todo = e.historial.filter((m) => m.de === "negocio").map((m) => m.texto).join(" ");
    expect(todo).not.toMatch(/[¿¡áéíóú]|\b(el|de|las|tienes|hueco)\b/i);
  });
  it("las comprobaciones y el CSV de facturas salen en inglés", () => {
    const mal = { ...FACTURAS_EJEMPLO[0], cuota: 1, proveedor: "" };
    const av = comprobar(mal, "en").map((a) => a.texto);
    expect(av).toContain("Supplier is missing");
    expect(av).toContain("Tax amount should be €35.24");
    expect(aCSV([FACTURAS_EJEMPLO[0]], "en").split("\r\n")[0]).toBe("\uFEFFDate;Supplier;Tax ID (NIF);Number;Net amount;Tax;Rate %;Tax amount;Total");
    expect(comprobar(mal)[0].texto).toBe("Falta el proveedor");
  });
});
