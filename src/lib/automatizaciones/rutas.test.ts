import { describe, expect, it } from "vitest";
import { demos, rutaDemo, rutaIndice, rutaTraducida, SLUG_EN } from "./contenido";

describe("rutas por idioma", () => {
  it("cada demo tiene slug en inglés único", () => {
    const en = demos.map((d) => SLUG_EN[d.slug]);
    expect(en.every(Boolean)).toBe(true);
    expect(new Set(en).size).toBe(demos.length);
  });
  it("rutas y traducción entre idiomas", () => {
    expect(rutaIndice("en")).toBe("/en/automations/");
    const leads = demos.find((d) => d.slug === "leads-a-crm")!;
    expect(rutaDemo(leads, "en")).toBe("/en/automations/leads-to-crm/");
    expect(rutaTraducida("/es/automatizaciones/leads-a-crm/", "en")).toBe("/en/automations/leads-to-crm/");
    expect(rutaTraducida("/en/automations/leads-to-crm/", "es")).toBe("/es/automatizaciones/leads-a-crm/");
    expect(rutaTraducida("/en/automations", "es")).toBe("/es/automatizaciones/");
    expect(rutaTraducida("/es/work/planit/", "en")).toBeNull();
    for (const d of demos) expect(rutaTraducida(rutaDemo(d, "es"), "en")).toBe(rutaDemo(d, "en"));
  });
});
