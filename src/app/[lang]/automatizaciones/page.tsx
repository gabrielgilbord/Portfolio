import type { Metadata } from "next";
import Indice, { metadataIndice } from "@/components/automatizaciones/paginas/Indice";

// Esta carpeta solo existe en un idioma: /es/automatizaciones/
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: "es" }];
}

export function generateMetadata(): Metadata {
  return metadataIndice("es");
}

export default function Page() {
  return <Indice lang="es" />;
}
