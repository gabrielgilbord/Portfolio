import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { demoPorSlug, demos, slugDe } from "@/lib/automatizaciones/contenido";
import PaginaDemo, { metadataDemo } from "@/components/automatizaciones/paginas/PaginaDemo";

// /es/automatizaciones/<slug en es>/
export const dynamicParams = false;
export function generateStaticParams() {
  return demos.map((d) => ({ lang: "es", slug: slugDe(d, "es") }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = demoPorSlug((await params).slug, "es");
  return d ? metadataDemo(d, "es") : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const d = demoPorSlug((await params).slug, "es");
  if (!d) notFound();
  return <PaginaDemo d={d} lang="es" />;
}
