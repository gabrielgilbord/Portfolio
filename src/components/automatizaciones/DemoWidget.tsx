"use client";
import type { Lang } from "@/lib/content";
import Recepcionista from "./Recepcionista";
import Presupuestos from "./Presupuestos";
import Citas from "./Citas";
import Facturas from "./Facturas";
import Resenas from "./Resenas";
import Leads from "./Leads";
import Cobros from "./Cobros";
import ExcelFacturacion from "./ExcelFacturacion";

const WIDGETS: Record<string, (p: { lang: Lang }) => React.JSX.Element> = {
  "recepcionista-instaladores": Recepcionista,
  "seguimiento-presupuestos": Presupuestos,
  "citas-whatsapp": Citas,
  "facturas-a-hoja": Facturas,
  "resenas-automaticas": Resenas,
  "leads-a-crm": Leads,
  "cobro-facturas": Cobros,
  "excel-a-facturacion": ExcelFacturacion,
};

export default function DemoWidget({ slug, lang }: { slug: string; lang: Lang }) {
  const W = WIDGETS[slug];
  return W ? <W lang={lang} /> : null;
}
