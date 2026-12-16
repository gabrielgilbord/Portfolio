"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap, reduced } from "@/lib/gsap";

export default function Wipe() {
  const el = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!el.current || reduced()) return;
    gsap.fromTo(el.current, { yPercent: 0 }, { yPercent: -100, duration: 0.9, ease: "expo.inOut" });
  }, [path]);
  useEffect(() => {
    const node = el.current;
    if (!node || reduced()) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
      const href = a.getAttribute("href") || "";
      if (!href.startsWith("/") || href.includes("#")) return;
      if (href.replace(/\/$/, "") === window.location.pathname.replace(/\/$/, "")) return;
      gsap.fromTo(node, { yPercent: 100 }, { yPercent: 0, duration: 0.45, ease: "expo.in" });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return <div className="wipe" ref={el} aria-hidden="true" />;
}
