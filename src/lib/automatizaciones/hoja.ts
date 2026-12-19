/**
 * Lectura de hojas en el navegador sin servidor: CSV (detecta el separador) y XLSX (primera hoja).
 * El XLSX es un ZIP con XML: se descomprime con fflate y se leen las celdas con expresiones regulares.
 */
import { unzipSync, strFromU8 } from "fflate";

export type Tabla = { cabeceras: string[]; filas: string[][] };

/** ¿Son bytes de texto? Descarta imágenes, PDF y otros binarios antes de leerlos como CSV. */
export function pareceTexto(b: Uint8Array): boolean {
  const muestra = b.subarray(0, 4096);
  const firmas = [[0x89, 0x50, 0x4e, 0x47], [0xff, 0xd8, 0xff], [0x25, 0x50, 0x44, 0x46], [0x47, 0x49, 0x46], [0xd0, 0xcf, 0x11, 0xe0]];
  if (firmas.some((f) => f.every((x, i) => muestra[i] === x))) return false;
  let raros = 0;
  for (const c of muestra) if (c === 0 || (c < 9) || (c > 13 && c < 32)) raros++;
  return raros <= muestra.length * 0.01;
}

/** Lee un CSV con comillas. Detecta «;», «,» o tabulador mirando la primera línea. */
export function leerCSV(texto: string): Tabla {
  const t = texto.replace(/^\uFEFF/, "");
  const primera = t.split(/\r?\n/, 1)[0] ?? "";
  const sep = [";", "\t", ","].map((c) => [c, primera.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = "";
  let comillas = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (comillas) {
      if (ch === '"' && t[i + 1] === '"') {
        celda += '"';
        i++;
      } else if (ch === '"') comillas = false;
      else celda += ch;
    } else if (ch === '"') comillas = true;
    else if (ch === sep) {
      fila.push(celda);
      celda = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      fila.push(celda);
      filas.push(fila);
      fila = [];
      celda = "";
    } else celda += ch;
  }
  if (celda || fila.length) {
    fila.push(celda);
    filas.push(fila);
  }
  const limpias = filas.filter((f) => f.some((c) => c.trim()));
  return { cabeceras: (limpias[0] ?? []).map((c) => c.trim()), filas: limpias.slice(1).map((f) => f.map((c) => c.trim())) };
}

const desescapar = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, "&");

const textos = (xml: string) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => desescapar(m[1])).join("");

/** Columna «AB» → índice 27. */
export function indiceColumna(ref: string): number {
  let n = 0;
  for (const c of ref.replace(/\d+/g, "")) n = n * 26 + (c.charCodeAt(0) - 64);
  return n - 1;
}

/** Lee la primera hoja de un XLSX. Las fechas que Excel guarda como número se devuelven como número de serie. */
export function leerXLSX(datos: Uint8Array): Tabla {
  const zip = unzipSync(datos, { filter: (f) => f.name.startsWith("xl/") && f.name.endsWith(".xml") && f.originalSize < 20_000_000 });
  const sst = zip["xl/sharedStrings.xml"] ? [...strFromU8(zip["xl/sharedStrings.xml"]).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textos(m[1])) : [];
  const nombreHoja = Object.keys(zip).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort()[0];
  if (!nombreHoja) return { cabeceras: [], filas: [] };
  const xml = strFromU8(zip[nombreHoja]);
  const filas: string[][] = [];
  for (const r of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const fila: string[] = [];
    for (const c of r[1].matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1];
      const ref = attrs.match(/r="([A-Z]+\d+)"/)?.[1];
      const tipo = attrs.match(/t="(\w+)"/)?.[1];
      const cuerpo = c[2] ?? "";
      const v = cuerpo.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? "";
      let valor = tipo === "s" ? (sst[Number(v)] ?? "") : tipo === "inlineStr" ? textos(cuerpo) : desescapar(v);
      if (tipo === "b") valor = v === "1" ? "TRUE" : "FALSE";
      const i = ref ? indiceColumna(ref) : fila.length;
      while (fila.length < i) fila.push("");
      fila[i] = valor.trim();
    }
    filas.push(fila);
  }
  const limpias = filas.filter((f) => f.some((c) => c));
  return { cabeceras: limpias[0] ?? [], filas: limpias.slice(1) };
}
