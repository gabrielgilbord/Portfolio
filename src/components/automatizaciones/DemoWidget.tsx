"use client";
import Recepcionista from "./Recepcionista";
import Presupuestos from "./Presupuestos";
import Citas from "./Citas";
import Facturas from "./Facturas";
import Resenas from "./Resenas";

const WIDGETS: Record<string, () => React.JSX.Element> = {
  "recepcionista-instaladores": Recepcionista,
  "seguimiento-presupuestos": Presupuestos,
  "citas-whatsapp": Citas,
  "facturas-a-hoja": Facturas,
  "resenas-automaticas": Resenas,
};

export default function DemoWidget({ slug }: { slug: string }) {
  const W = WIDGETS[slug];
  return W ? <W /> : null;
}
