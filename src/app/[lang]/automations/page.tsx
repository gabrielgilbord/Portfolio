import type { Metadata } from "next";
import Indice, { metadataIndice } from "@/components/automatizaciones/paginas/Indice";

// Esta carpeta solo existe en un idioma: /en/automations/
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: "en" }];
}

export function generateMetadata(): Metadata {
  return metadataIndice("en");
}

export default function Page() {
  return <Indice lang="en" />;
}
