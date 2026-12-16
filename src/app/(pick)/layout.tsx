import type { Metadata, Viewport } from "next";
import "../globals.css";
import { SITE } from "@/lib/content";

export const viewport: Viewport = { themeColor: "#E8E8E5", width: "device-width", initialScale: 1 };
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Gabriel Gil · White-label developer for agencies",
  description: "Design and marketing agencies send me the part they can't build in-house. Desarrollador en marca blanca para agencias.",
  icons: { icon: "/favicon.svg" },
  alternates: { canonical: "/", languages: { en: "/en/", es: "/es/", "x-default": "/" } },
  openGraph: { type: "website", siteName: "Gabriel Gil", images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
};

export default function PickLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var l=localStorage.getItem("gg-lang");if(l==="en"||l==="es"){document.documentElement.dataset.redirect=l;location.replace("/"+l+"/")}}catch(e){}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
