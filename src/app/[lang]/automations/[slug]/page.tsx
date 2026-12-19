import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { demoPorSlug, demos, slugDe } from "@/lib/automatizaciones/contenido";
import PaginaDemo, { metadataDemo } from "@/components/automatizaciones/paginas/PaginaDemo";

// /en/automations/<slug en en>/
export const dynamicParams = false;
export function generateStaticParams() {
  return demos.map((d) => ({ lang: "en", slug: slugDe(d, "en") }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = demoPorSlug((await params).slug, "en");
  return d ? metadataDemo(d, "en") : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const d = demoPorSlug((await params).slug, "en");
  if (!d) notFound();
  return <PaginaDemo d={d} lang="en" />;
}
