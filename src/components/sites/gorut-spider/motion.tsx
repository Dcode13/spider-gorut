"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useRef, type ReactNode } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

/* Animates marked elements inside it, so server components can stay on the server.
   data-title  heading lines rise into place
   data-rise   blocks follow with a short delay
   data-grow   bars grow from zero, "x" or "y"
   data-count  whole numbers count up to their value
   data-sweep  a picture is uncovered from left to right
   data-drift  a background moves a little slower than the page */
export function Motion({ children, className, as: Tag = "section", ...rest }: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div";
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const root = scope.current!;
    const all = (name: string) => gsap.utils.toArray<HTMLElement>(`[data-${name}]`, root);

    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      const enter = (trigger: Element) => ({ trigger, start: "top 86%", once: true });

      for (const title of all("title")) {
        gsap.set(title, { visibility: "visible" });
        SplitText.create(title, {
          type: "lines",
          mask: "lines",
          linesClass: "title-line",
          autoSplit: true,
          onSplit: ({ lines }) => gsap.from(lines, {
            yPercent: 105, duration: 0.9, ease: "power4.out", stagger: 0.09, scrollTrigger: enter(title),
          }),
        });
      }
      all("rise").forEach((item, index) => gsap.fromTo(item,
        { y: 22, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.7, ease: "power3.out", delay: Math.min(index, 4) * 0.07, scrollTrigger: enter(item) }));

      const bars = all("grow");
      if (bars.length) {
        const axis = bars[0].dataset.grow === "y" ? "scaleY" : "scaleX";
        gsap.fromTo(bars, { [axis]: 0 }, {
          [axis]: 1, duration: 1.1, ease: "expo.out", stagger: { amount: 0.55 }, scrollTrigger: enter(bars[0].parentElement!),
        });
      }
      for (const item of all("count")) {
        const value = { now: 0 };
        const end = Number(item.dataset.count);
        gsap.to(value, {
          now: end, duration: 1.3, ease: "power3.out", scrollTrigger: { trigger: item, start: "top 98%", once: true },
          // The real value stays on screen until the count is running.
          onUpdate: () => { if (value.now > 0) item.textContent = String(Math.round(value.now)); },
        });
      }
      for (const item of all("sweep")) {
        gsap.fromTo(item, { clipPath: "inset(0% 100% 0% 0%)" }, {
          clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "power2.inOut", scrollTrigger: enter(item),
        });
      }
      for (const item of all("drift")) {
        gsap.to(item, { y: 60, ease: "none", scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: true } });
      }
    });
  }, { scope });

  return <Tag ref={scope} className={className} {...rest}>{children}</Tag>;
}
