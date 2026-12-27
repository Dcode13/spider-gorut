"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, useState } from "react";
import type { ReliefScene, View } from "./relief-scene";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const wide: View = { x: 0.5, y: 0.345, across: 6.4, tilt: 50, turn: -11 };
const tall: View = { x: 0.605, y: 0.42, across: 2.6, tilt: 52, turn: 0 };

const places = [
  { name: "Tolinggula", x: 0.3693, y: 0.4144 },
  { name: "Pelabuhan Anggrek", x: 0.5948, y: 0.5262 },
  { name: "Kwandang", x: 0.6217, y: 0.5806 },
  { name: "Atinggola", x: 0.7152, y: 0.4927 },
];

function hasWebGL() {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

/** The regency's real terrain and sea, drawn from elevation data. */
export function Relief() {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useGSAP((_, contextSafe) => {
    const box = host.current!;
    const element = canvas.current!;
    const labels = gsap.utils.toArray<HTMLElement>("[data-place]", box);

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = { rise: still ? 1 : 0, scroll: 0, panX: 0, panY: 0, zoom: still ? 1 : 1.16 };
    let relief: ReliefScene | undefined;
    const closed = new AbortController();
    let visible = true;
    let ratio = Math.min(devicePixelRatio, 1.75);
    let frames = 0;
    let slow = 0;
    const widths: number[] = [];

    function draw(time: number) {
      if (!relief) return;
      const portrait = box.clientWidth / box.clientHeight < 1.05;
      const base = portrait ? tall : wide;
      // On short screens the coast moves down to clear the text.
      const lower = portrait ? 0 : Math.max(0, 780 - box.clientHeight) * 0.0005;
      relief.render({
        x: base.x + state.panX * 0.012 + state.scroll * 0.06,
        y: base.y - lower + state.panY * 0.008 + state.scroll * 0.03,
        across: base.across * state.zoom * (1 - state.scroll * 0.22),
        tilt: base.tilt - state.scroll * 14,
        turn: base.turn + state.panX * 1.6 - state.scroll * 9,
      }, time, state.rise);
      labels.forEach((label, index) => {
        const { x, y } = relief!.project(places[index].x, places[index].y);
        label.style.transform = `translate(${x * box.clientWidth}px, ${y * box.clientHeight}px)`;
        // A name cut off by the edge of the screen is worse than none.
        const reach = (widths[index] ??= label.lastElementChild!.clientWidth) / 2 + 4;
        const inside = x * box.clientWidth > reach && x * box.clientWidth < box.clientWidth - reach;
        label.style.display = inside ? "" : "none";
      });
    }

    function tick(time: number, delta: number) {
      if (!visible || !relief) return;
      draw(time);
      // Older office computers get a smaller picture first, then a still one.
      if (frames++ < 20 || document.hidden) return;
      slow = delta > 45 ? slow + 1 : Math.max(0, slow - 1);
      if (slow < 25) return;
      slow = 0;
      if (ratio > 1) {
        ratio = 1;
        resize();
      } else {
        gsap.ticker.remove(tick);
      }
    }

    function resize() {
      relief?.resize(box.clientWidth, box.clientHeight, ratio);
      draw(gsap.ticker.time);
    }

    const start = contextSafe!(() => {
      if (still) {
        gsap.set([element, labels], { autoAlpha: 1 });
        return;
      }
      gsap.timeline()
        .to(element, { autoAlpha: 1, duration: 0.8, ease: "none" })
        .to(state, { zoom: 1, duration: 2.6, ease: "power3.out" }, 0)
        .to(state, { rise: 1, duration: 2.2, ease: "power2.inOut" }, 0.15)
        .to(labels, { autoAlpha: 1, duration: 0.5, stagger: 0.1 }, 1.7);
      gsap.to(state, {
        scroll: 1, ease: "none",
        scrollTrigger: { trigger: box, start: "top top+=80", end: "bottom top", scrub: 0.8 },
      });
      gsap.ticker.add(tick);
    });

    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    const size = new ResizeObserver(resize);
    const panX = gsap.quickTo(state, "panX", { duration: 1.4, ease: "power3" });
    const panY = gsap.quickTo(state, "panY", { duration: 1.4, ease: "power3" });
    function follow(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      panX((event.clientX / innerWidth) * 2 - 1);
      panY((event.clientY / innerHeight) * 2 - 1);
    }
    function lost(event: Event) {
      event.preventDefault();
      gsap.ticker.remove(tick);
      gsap.set([element, labels], { autoAlpha: 0 });
      setFailed(true);
    }

    (hasWebGL() ? import("./relief-scene") : Promise.reject(new Error("WebGL")))
      .then(({ createRelief }) => createRelief(element, innerWidth < 700 ? 260 : 460, closed.signal))
      .then((made) => {
        if (closed.signal.aborted) return made.dispose();
        relief = made;
        watch.observe(box);
        size.observe(box);
        element.addEventListener("webglcontextlost", lost);
        if (!still) addEventListener("pointermove", follow, { passive: true });
        resize();
        start();
      })
      .catch(() => { if (!closed.signal.aborted) setFailed(true); });

    return () => {
      closed.abort();
      gsap.ticker.remove(tick);
      removeEventListener("pointermove", follow);
      element.removeEventListener("webglcontextlost", lost);
      watch.disconnect();
      size.disconnect();
      relief?.dispose();
    };
  }, { scope: host });

  return (
    <div ref={host} role="img" aria-label="Peta relief Kabupaten Gorontalo Utara di pesisir Laut Sulawesi" className="absolute inset-0 overflow-hidden">
      {failed && (
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet="/sites/gorut-spider/relief-tegak.webp" />
          <img src="/sites/gorut-spider/relief.webp" alt="" className="absolute inset-0 size-full object-cover object-bottom" />
        </picture>
      )}
      <canvas ref={canvas} className="absolute inset-0 size-full bg-sea opacity-0" />
      {places.map(({ name }) => (
        <span key={name} data-place className="invisible absolute top-0 left-0 opacity-0">
          <span className="absolute bottom-0 left-0 h-7 w-px bg-white" />
          <span className="absolute bottom-7 left-0 -translate-x-1/2 rounded-sm bg-white px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap text-foreground shadow-raised">
            {name}
          </span>
        </span>
      ))}
    </div>
  );
}
