import { describe, expect, it } from "vitest";
import { estadoFactura, facturasEjemplo, planCobro, resumen, textoCobro, REGLAS_COBRO, type FacturaCobro } from "./cobros";
import { diaSemana } from "./fechas";

const F: FacturaCobro = { id: "2026-001", cliente: "Carmen", concepto: "Diseño", importe: 480, emitida: "2026-11-20", vence: "2026-12-20", pagada: null };
// 20/12/2026 es domingo: −3 = jueves 17, 0 = domingo 20 → lunes 21, +7 = domingo 27 → lunes 28, +15 = lunes 4 ene

describe("calendario de cobro", () => {
  it("−3, 0, +7 y +15 días, pasando fines de semana al lunes", () => {
    const p = planCobro(F, "2026-12-01", "es", "X");
    expect(p.recordatorios.map((r) => r.dia)).toEqual(["2026-12-17", "2026-12-21", "2026-12-28", "2027-01-04"]);
    expect(p.recordatorios.map((r) => r.movido)).toEqual([false, true, true, false]);
    expect(p.recordatorios.every((r) => ![0, 6].includes(diaSemana(r.dia)))).toBe(true);
  });

  it("respeta festivos además del fin de semana", () => {
    const p = planCobro({ ...F, vence: "2026-12-25" }, "2026-12-01", "es", "X", { ...REGLAS_COBRO, festivos: ["2026-12-25"] });
    expect(p.recordatorios[1].dia).toBe("2026-12-28"); // viernes festivo → lunes
  });

  it("marca enviados, hoy y programados", () => {
    const p = planCobro(F, "2026-12-21", "en", "X");
    expect(p.recordatorios.map((r) => r.situacion)).toEqual(["enviado", "hoy", "programado", "programado"]);
    expect(p.estado).toBe("vencida");
    expect(p.diasVencida).toBe(1);
  });

  it("al pagar se detiene el flujo", () => {
    const p = planCobro({ ...F, pagada: "2026-12-22" }, "2026-12-30", "es", "X");
    expect(p.estado).toBe("pagada");
    expect(p.recordatorios.map((r) => r.dia)).toEqual(["2026-12-17", "2026-12-21"]);
    expect(p.fin).toMatch(/Pagada/);
    // un pago con fecha futura todavía no cuenta
    expect(planCobro({ ...F, pagada: "2027-01-10" }, "2026-12-30", "es", "X").estado).toBe("vencida");
  });

  it("no programa recordatorios anteriores a la emisión", () => {
    const p = planCobro({ ...F, emitida: "2026-12-19" }, "2026-12-19", "es", "X");
    expect(p.recordatorios[0].dia).toBe("2026-12-21");
  });

  it("tras el último aviso propone una llamada", () => {
    expect(planCobro(F, "2027-02-01", "es", "X").fin).toMatch(/llamada/);
  });
});

describe("estado y resumen", () => {
  it("al día, vence hoy, vencida y pagada", () => {
    expect(estadoFactura(F, "2026-12-19").estado).toBe("al-dia");
    expect(estadoFactura(F, "2026-12-20").estado).toBe("vence-hoy");
    expect(estadoFactura(F, "2026-12-27")).toEqual({ estado: "vencida", diasVencida: 7 });
  });

  it("totales pendiente, vencido y cobrado", () => {
    const fs = facturasEjemplo("2026-12-21", "es");
    const r = resumen(fs, "2026-12-21");
    expect(r).toEqual({ pendiente: 480 + 360, vencido: 150 + 1210, cobrado: 890 });
    expect(r.pendiente + r.vencido + r.cobrado).toBe(fs.reduce((s, f) => s + f.importe, 0));
  });
});

describe("tono", () => {
  const PROHIBIDAS = /abogad|judicial|demand|juzgado|recargo|inter[eé]s(es)? de demora|embargo|moroso|lawyer|court|legal action|penalt|late fee|interest|debt collect|sue\b/i;
  it("sube de firmeza sin amenazar, en los dos idiomas", () => {
    for (const lang of ["es", "en"] as const) {
      const textos = [0, 1, 2, 3].map((p) => textoCobro(F, p, lang, "Estudio Ejemplo"));
      for (const t of textos) expect(`${t.asunto} ${t.texto}`).not.toMatch(PROHIBIDAS);
      expect(textos[0].texto).toMatch(lang === "es" ? /recordatorio amable/ : /heads-up/);
      expect(textos[3].texto).toMatch(lang === "es" ? /dos plazos/ : /two payments/);
    }
  });
});

describe("arreglos 20/12: festivos en los cobros", () => {
  it("nunca programa un recordatorio el día de Navidad ni en Reyes", () => {
    // vence el 25/12 (viernes festivo): el aviso del día pasa al lunes 28
    const p = planCobro({ ...F, vence: "2026-12-25" }, "2026-12-01", "es", "X");
    expect(p.recordatorios.map((r) => r.dia)).toEqual(["2026-12-22", "2026-12-28", "2027-01-04", "2027-01-11"]);
    // +7 días desde el 30/12 = 6 de enero (festivo) → jueves 7
    expect(planCobro({ ...F, vence: "2026-12-30" }, "2026-12-01", "es", "X").recordatorios[2].dia).toBe("2027-01-07");
    for (const v of ["2026-12-18", "2026-12-20", "2026-12-25", "2026-12-28"])
      expect(planCobro({ ...F, vence: v }, "2026-12-01", "es", "X").recordatorios.some((r) => r.dia === "2026-12-25")).toBe(false);
  });
});
