"use client";
import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { gsap, SplitText, ScrollTrigger, reduced } from "@/lib/gsap";

type Props = { as?: ElementType; children: ReactNode; className?: string; id?: string; delay?: number; now?: boolean };

export default function Reveal({ as: Tag = "h2", children, className, id, delay = 0, now = false }: Props) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    let split: SplitText | null = null;
    let tw: gsap.core.Tween | null = null;
    const run = () => {
      split = new SplitText(el, { type: "lines", linesClass: "split-line", mask: "lines" });
      tw = gsap.from(split.lines, {
        yPercent: 105,
        duration: 1.05,
        ease: "expo.out",
        stagger: 0.09,
        delay,
        scrollTrigger: now ? undefined : { trigger: el, start: "top 88%", once: true },
      });
    };
    document.fonts?.ready ? document.fonts.ready.then(run) : run();
    return () => {
      tw?.scrollTrigger?.kill();
      tw?.kill();
      split?.revert();
      ScrollTrigger.refresh();
    };
  }, [delay, now]);
  return (
    <Tag ref={ref} className={className} id={id}>
      {children}
    </Tag>
  );
}
