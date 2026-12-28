"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./innovation-intro.module.css";

const spokes = 16;
const radii = [10, 15, 20.5, 26.5, 34, 42.5, 52, 63, 76];
const featuredRadius = radii[4];
// Keep the four leading names above and below the logo on narrow screens.
const highlights = [11, 13, 5, 3, 15, 1, 7, 9];

// The paths and the HTML labels share a percentage grid, even in portrait.
function point(spoke: number, radius: number) {
  const angle = (spoke * 2 * Math.PI) / spokes;
  const x = 50 + Math.cos(angle) * radius;
  const y = 50 + Math.sin(angle) * radius;
  return [Number(x.toFixed(3)), Number(y.toFixed(3))];
}

const rays = Array.from({ length: spokes }, (_, i) => i);

function Web() {
  return (
    <svg aria-hidden="true" className={styles.web} viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>
        <radialGradient id="silk" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="65">
          <stop stopColor="#fff4b4" />
          <stop offset=".26" stopColor="#ffd276" />
          <stop offset=".52" stopColor="#70e6ff" />
          <stop offset="1" stopColor="#298cce" stopOpacity=".25" />
        </radialGradient>
      </defs>
      {rays.map((i) => (
        <path key={i} pathLength="1" d={`M50 50 L${point(i, 76)}`} />
      ))}
      {radii.map((radius, index) => (
        <path
          key={radius}
          pathLength="1"
          style={{ animationDelay: `${80 + index * 75}ms` }}
          d={`M${point(0, radius)} ` + rays.map((i) =>
            `Q${point(i + 0.5, radius * 0.88)} ${point(i + 1, radius)}`
          ).join(" ")}
        />
      ))}
      <g className={styles.trails}>
        {rays.map((i) => (
          <path key={i} pathLength="1" d={`M${point(i, 56)} L50 50`} />
        ))}
      </g>
    </svg>
  );
}

function Spider() {
  return (
    <svg aria-hidden="true" viewBox="-54 -46 108 92" className={styles.spider} fill="url(#spider-gold)">
      <defs>
        <linearGradient id="spider-gold" gradientUnits="userSpaceOnUse" x1="-15" y1="-40" x2="15" y2="40">
          <stop stopColor="#ffb327" />
          <stop offset=".38" stopColor="#fff3b5" />
          <stop offset=".65" stopColor="#ffca43" />
          <stop offset="1" stopColor="#f49416" />
        </linearGradient>
      </defs>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M6 -6 22 -18 30 -44 27 -15 9 -1Z M10 -1 35 -9 51 -28 38 -5 10 4Z
                   M10 4 38 7 51 30 35 11 9 9Z M8 9 26 22 29 44 21 24 5 12Z" />
        </g>
      ))}
      <path fillRule="evenodd" d="M0 -31 Q17 -21 8 -8 L4 -4 H-4 L-8 -8 Q-17 -21 0 -31Z
                                   M0 -24 -4 -17 0 -11 4 -17Z" />
      <path d="M-5 -2 H5 L9 5 5 13 0 16 -5 13 -9 5Z M-4 15 -1 17 -4 21Z M4 15 1 17 4 21Z" />
    </svg>
  );
}

// Fill the remaining intersections in a staggered order around the web.
const intersections = radii.slice(1, 6).flatMap((radius) =>
  rays.filter((i) => radius !== featuredRadius || !highlights.includes(i))
    .map((i) => point(i, radius))
);

function nodePosition(index: number) {
  if (index < highlights.length) return point(highlights[index], featuredRadius);
  const slot = index - highlights.length;
  if (slot < intersections.length) return intersections[(slot * 17) % intersections.length];

  // Extra innovations sit along the spokes between intersections.
  return point(slot % spokes, 15 + ((slot * 0.618034) % 1) * 27);
}

function InnovationNetwork({ names }: { names: string[] }) {
  return (
    <div aria-hidden="true" className={styles.network}>
      <Web />
      {names.map((name, index) => {
        const featured = index < highlights.length;
        const [x, y] = nodePosition(index);
        return (
          <span
            key={index}
            className={featured ? styles.featured : styles.dot}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              animationDelay: `${featured ? 420 + index * 75 : 240 + (index * 47) % 750}ms`,
            }}
          >
            {featured && <span className={y < 50 ? styles.above : styles.below}>{name}</span>}
          </span>
        );
      })}
    </div>
  );
}

// A full page load starts a new visit. Client-side navigation keeps this flag.
let played = false;

export function InnovationIntro({ names }: { names: string[] }) {
  const [visible, setVisible] = useState(() => !played);
  const intro = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) return;
    played = true;
    const element = intro.current!;
    const events = new AbortController();
    const { signal } = events;
    const dismiss = () => { if (!signal.aborted) setVisible(false); };

    // CSS starts at first paint. It may already be finished by hydration.
    Promise.allSettled(element.getAnimations().map((animation) => animation.finished)).then(dismiss);
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") dismiss();
    }, { signal });
    document.addEventListener("focusin", (event) => {
      if (!element.contains(event.target as Node)) dismiss();
    }, { signal });
    element.addEventListener("wheel", (event) => event.preventDefault(), { signal });
    return () => events.abort();
  }, [visible]);

  if (!visible) return null;
  return (
    <div ref={intro} className={`on-sea ${styles.intro}`}>
      <InnovationNetwork names={names} />
      <div className={styles.emblem}>
        <Spider />
      </div>
      <div className={styles.brand}>
        <strong>SPIDER <span>GORUT</span></strong>
        <span>Jejaring Inovasi Daerah</span>
      </div>
      <p role="status" className={styles.status}>Menghubungkan {names.length} inovasi</p>
      <div className={styles.top}>
        <div className="flex items-center gap-2.5">
          <Image src="/sites/gorut-spider/lambang.webp" alt="" width={255} height={320} unoptimized className="h-10 w-auto sm:h-12" />
          <div className="text-xs leading-snug text-sea-muted sm:text-sm">
            Pemerintah Kabupaten
            <span className="block text-sm font-semibold text-white sm:text-base">Gorontalo Utara</span>
          </div>
        </div>
        <button type="button" onClick={() => setVisible(false)}>
          Lewati <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
