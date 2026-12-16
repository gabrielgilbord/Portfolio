import type { Metadata, Viewport } from "next";
import "../globals.css";
import Header from "@/components/Header";
import SmoothScroll from "@/components/SmoothScroll";
import Wipe from "@/components/Wipe";
import { LANGS, isLang, SITE, type Lang } from "@/lib/content";
import { notFound } from "next/navigation";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export const viewport: Viewport = { themeColor: "#E4E3DE", width: "device-width", initialScale: 1, viewportFit: "cover" };

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const es = lang === "es";
  return {
    metadataBase: new URL(SITE),
    title: { default: es ? "Gabriel Gil · Desarrollador en marca blanca para agencias" : "Gabriel Gil · White-label developer for agencies", template: "%s · Gabriel Gil" },
    description: es
      ? "Las agencias de diseño y marketing me pasan la parte que no pueden construir dentro: webs, plataformas, integraciones y despliegues, entregados con su marca."
      : "Design and marketing agencies send me the part they can't build in-house: sites, platforms, integrations and deploys, delivered under their brand.",
    icons: { icon: "/favicon.svg" },
    openGraph: { type: "website", siteName: "Gabriel Gil", locale: es ? "es_ES" : "en_GB", images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: ["/og.jpg"] },
  };
}

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang}>
      <body>
        <a href="#main" className="skip">{lang === "es" ? "Saltar al contenido" : "Skip to content"}</a>
        <Header lang={lang as Lang} />
        <SmoothScroll />
        <main id="main">{children}</main>
        <Wipe />
      </body>
    </html>
  );
}
