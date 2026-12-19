// Copia los flujos de n8n a public/ para que se puedan descargar desde la web.
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/automatizaciones/flujos", { recursive: true });
for (const f of ["leads-a-crm.n8n.json", "cobro-facturas.n8n.json", "README.md"]) cpSync(`automatizaciones/flujos/${f}`, `public/automatizaciones/flujos/${f}`);
