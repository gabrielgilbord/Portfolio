import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { controlCIF, letraDNI, normalizarDoc, validarDoc } from "./nif";
import { leerCSV, leerXLSX, indiceColumna } from "./hoja";
import { csvClientes, csvFacturas, parsearFecha, parsearImporte, parsearTipo, procesar, proponerMapeo, serieYNumero, deducirImpuesto, textoProblema } from "./migracion";

const pub = (f: string) => `public/automatizaciones/excel/${f}`;

describe("NIF, NIE y CIF (algoritmo oficial)", () => {
  it("DNI y NIE", () => {
    expect(letraDNI(12345678)).toBe("Z");
    expect(validarDoc("12345678Z")).toMatchObject({ valido: true, tipo: "DNI" });
    expect(validarDoc("12 345 678-z")).toMatchObject({ valido: true, normalizado: "12345678Z" });
    expect(validarDoc("12345678A")).toMatchObject({ valido: false, motivo: "control" });
    expect(validarDoc("X1234567L")).toMatchObject({ valido: true, tipo: "NIE" });
    expect(validarDoc("Y1234567X")).toMatchObject({ valido: true, tipo: "NIE" });
    expect(validarDoc("Z7654321H")).toMatchObject({ valido: true, tipo: "NIE" });
    expect(validarDoc("X1234567T")).toMatchObject({ valido: false, motivo: "control" });
  });
  it("CIF con cifra o letra de control según la entidad", () => {
    expect(controlCIF("1234567")).toBe(4);
    expect(validarDoc("B12345674")).toMatchObject({ valido: true, tipo: "CIF" });
    expect(validarDoc("B12345675")).toMatchObject({ valido: false, motivo: "control" });
    expect(validarDoc("B1234567D")).toMatchObject({ valido: false }); // B lleva cifra
    expect(validarDoc("P1234567D")).toMatchObject({ valido: true }); // P lleva letra
    expect(validarDoc("P12345674")).toMatchObject({ valido: false });
    expect(validarDoc("G1234567D")).toMatchObject({ valido: true }); // G acepta las dos
    expect(validarDoc("G12345674")).toMatchObject({ valido: true });
  });
  it("formatos inválidos y prefijo ES", () => {
    expect(validarDoc("B-35 000")).toMatchObject({ valido: false, motivo: "formato" });
    expect(normalizarDoc("ES B12345674")).toBe("B12345674");
    expect(validarDoc("I1234567A").motivo).toBe("formato");
  });
});

describe("lectura de hojas", () => {
  it("CSV con «;», «,» y comillas", () => {
    expect(leerCSV('a;b\r\n"1;2";3\n\n')).toEqual({ cabeceras: ["a", "b"], filas: [["1;2", "3"]] });
    expect(leerCSV('\uFEFFx,y\n"di ""hola""",2')).toEqual({ cabeceras: ["x", "y"], filas: [['di "hola"', "2"]] });
  });
  it("XLSX de ejemplo (celdas compartidas, números y fechas de Excel)", () => {
    const t = leerXLSX(new Uint8Array(readFileSync(pub("facturas-ordenado.xlsx"))));
    expect(t.cabeceras).toEqual(["Número", "Fecha", "Cliente", "NIF", "Concepto", "Base imponible", "Impuesto", "Tipo %", "Cuota", "Total"]);
    expect(t.filas[0][0]).toBe("F2026-0001");
    expect(parsearFecha(t.filas[0][1])).toMatch(/^2026-01-\d\d$/);
    expect(indiceColumna("AB12")).toBe(27);
  });
});

describe("normalización", () => {
  it("importes con coma, punto, miles y símbolo", () => {
    expect(parsearImporte("1.250,00")).toBe(1250);
    expect(parsearImporte("1,250.00")).toBe(1250);
    expect(parsearImporte("980.5")).toBe(980.5);
    expect(parsearImporte("25,2")).toBe(25.2);
    expect(parsearImporte("12,60 €")).toBe(12.6);
    expect(parsearImporte("1.234")).toBe(1234);
    expect(parsearImporte("(10,00)")).toBe(-10);
    expect(parsearImporte("abc")).toBeNull();
  });
  it("fechas en varios formatos", () => {
    expect(parsearFecha("15/01/2026")).toBe("2026-01-15");
    expect(parsearFecha("15-1-26")).toBe("2026-01-15");
    expect(parsearFecha("3 feb 2026")).toBe("2026-02-03");
    expect(parsearFecha("3 de febrero de 2026")).toBe("2026-02-03");
    expect(parsearFecha("Feb 15, 2026")).toBe("2026-02-15");
    expect(parsearFecha("02/13/2026")).toBe("2026-02-13"); // estilo EE. UU.
    expect(parsearFecha("15.03.2026")).toBe("2026-03-15");
    expect(parsearFecha("46037")).toBe("2026-01-15"); // número de serie de Excel
    expect(parsearFecha("31/02/2026")).toBeNull();
  });
  it("tipos e impuesto", () => {
    expect(parsearTipo("7%")).toBe(7);
    expect(parsearTipo("0,21")).toBe(21);
    expect(deducirImpuesto(7)).toBe("IGIC");
    expect(deducirImpuesto(21)).toBe("IVA");
    expect(deducirImpuesto(5)).toBeNull();
    expect(serieYNumero("F2026-0012")).toEqual({ serie: "F2026-", num: 12, ancho: 4 });
  });
});

describe("mapeo y validación", () => {
  it("propone el mapeo con cabeceras desordenadas en los dos idiomas", () => {
    const es = leerCSV(readFileSync(pub("facturas-desordenado.csv"), "utf8"));
    expect(proponerMapeo(es.cabeceras)).toEqual({ numero: 0, fecha: 1, cliente: 2, nif: 3, concepto: 4, base: 5, tipo: 6, cuota: 7, total: 8 });
    const en = leerCSV(readFileSync(pub("invoices-messy.csv"), "utf8"));
    expect(proponerMapeo(en.cabeceras)).toEqual({ numero: 0, fecha: 1, cliente: 2, nif: 3, concepto: 4, base: 5, tipo: 6, cuota: 7, total: 8 });
  });

  it("el archivo ordenado sale limpio", () => {
    const t = leerXLSX(new Uint8Array(readFileSync(pub("invoices-clean.xlsx"))));
    const r = procesar(t, proponerMapeo(t.cabeceras));
    expect(r.resumen).toMatchObject({ correctas: 24, conAvisos: 0, conErrores: 0, duplicadas: 0 });
    expect(r.clientes).toHaveLength(6);
  });

  it("el archivo desordenado: duplicados fuera y cada error detectado", () => {
    const t = leerCSV(readFileSync(pub("facturas-desordenado.csv"), "utf8"));
    const r = procesar(t, proponerMapeo(t.cabeceras));
    const cod = (n: string) => r.facturas.filter((f) => f.numero === n).flatMap((f) => f.problemas.map((p) => p.codigo));
    expect(r.resumen.duplicadas).toBe(2);
    expect(cod("F2026-0005")).toContain("nif-control");
    expect(cod("F2026-0007")).toContain("total");
    expect(cod("F2026-0010")).toContain("salto");
    expect(cod("F2026-0013")).toContain("fecha");
    expect(cod("F2026-0015")).toContain("nif-formato");
    expect(cod("F2026-0020")).toContain("numero-repetido");
    expect(r.facturas.find((f) => f.numero === "F2026-0011")?.cuota).not.toBeNull(); // calculada
    expect(r.facturas.find((f) => f.numero === "F2026-0002")?.impuesto).toBe("IVA");
    expect(r.facturas.find((f) => f.numero === "F2026-0001")?.nif).toBe("12345678Z");
    expect(r.facturas.some((f) => f.problemas.some((p) => p.codigo === "nif-varios-nombres"))).toBe(true);
    expect(r.resumen.correctas + r.resumen.conAvisos + r.resumen.conErrores).toBe(r.facturas.length);
    expect(r.resumen.conErrores).toBeGreaterThanOrEqual(5);
    expect(textoProblema({ nivel: "error", campo: "nif", codigo: "nif-control", extra: "12345678A" }, "en")).toMatch(/check character/);
  });

  it("CSV limpios de clientes y facturas en el formato de cada idioma", () => {
    const t = leerXLSX(new Uint8Array(readFileSync(pub("facturas-ordenado.xlsx"))));
    const r = procesar(t, proponerMapeo(t.cabeceras));
    const es = csvFacturas(r, "es").replace("\uFEFF", "").split("\r\n");
    expect(es[0]).toBe("Número;Fecha;Cliente;NIF;Concepto;Base imponible;Impuesto;Tipo %;Cuota;Total;Revisión");
    expect(es[1]).toMatch(/^F2026-0001;2026-01-\d\d;.+;OK$/);
    expect(csvFacturas(r, "en").split("\r\n")[1]).toMatch(/^F2026-0001,2026-01-\d\d,/);
    expect(csvClientes(r, "es").split("\r\n")).toHaveLength(8); // cabecera + 6 + línea final
  });
});

describe("avisos de clientes sin ruido", () => {
  it("un NIF inválido no genera avisos de «otro NIF» en el resto de facturas", () => {
    const t = leerCSV(readFileSync(pub("facturas-desordenado.csv"), "utf8"));
    const r = procesar(t, proponerMapeo(t.cabeceras));
    expect(r.facturas.flatMap((f) => f.problemas).filter((p) => p.codigo === "nombre-varios-nif")).toHaveLength(0);
    expect(r.resumen.conAvisos).toBeLessThanOrEqual(6);
  });
});

describe("archivos que no son hojas", () => {
  it("descarta imágenes y PDF", async () => {
    const { pareceTexto } = await import("./hoja");
    expect(pareceTexto(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 1, 2]))).toBe(false);
    expect(pareceTexto(new TextEncoder().encode("%PDF-1.7 …"))).toBe(false);
    expect(pareceTexto(new TextEncoder().encode("a;b\n1;2\n"))).toBe(true);
    expect(pareceTexto(new TextEncoder().encode("Número;Cliente\nF-1;Peña\n"))).toBe(true);
  });
});

describe("decimales en los avisos", () => {
  it("coma en español, punto en inglés", () => {
    const p = { nivel: "error" as const, campo: "total" as const, codigo: "total" as const, extra: "180.00 + 12.60 = 192.60 ≠ 202.60" };
    expect(textoProblema(p, "es")).toBe("El total no cuadra con base + impuesto (180,00 + 12,60 = 192,60 ≠ 202,60)");
    expect(textoProblema(p, "en")).toContain("180.00 + 12.60");
  });
});
