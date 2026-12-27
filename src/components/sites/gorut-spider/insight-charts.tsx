"use client";

import Link from "next/link";
import { useState, type PointerEvent } from "react";
import { cn, formatPercent } from "@/lib/utils";
import { StatusLabel } from "./status-label";
import { tones, type Tone } from "./tones";

type Column = { id: number; rank: number; name: string; total: number; percentage: number; status: string; tone: Tone };

/** Every innovation as one column, with the two status thresholds. */
export function ScoreColumns({ items, maxScore }: { items: Column[]; maxScore: number }) {
  const [active, setActive] = useState(0);
  const item = items[active];

  function pick(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * items.length);
    setActive(Math.min(items.length - 1, Math.max(0, index)));
  }

  return (
    <div>
      <p data-readout className="flex min-h-14 flex-wrap items-baseline gap-x-5 gap-y-1">
        <Link href={`/innovation/${item.id}`} prefetch={false} className="text-xl font-bold underline decoration-2 underline-offset-4">{item.name}</Link>
        <span className="tabular-nums">Peringkat {item.rank}</span>
        <span className="tabular-nums">{item.total} dari {maxScore} poin ({formatPercent(item.percentage)})</span>
        <StatusLabel tone={item.tone}>{item.status}</StatusLabel>
      </p>
      <div className="relative mt-4 pr-24 sm:pr-36">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Pilih inovasi pada grafik skor"
          aria-valuemin={1}
          aria-valuemax={items.length}
          aria-valuenow={active + 1}
          aria-valuetext={`${item.name}, ${item.total} poin, ${item.status}`}
          onPointerMove={pick}
          onPointerDown={pick}
          onKeyDown={(event) => {
            const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -items.length, End: items.length }[event.key];
            if (!step) return;
            event.preventDefault();
            setActive(Math.min(items.length - 1, Math.max(0, active + step)));
          }}
          className="flex h-72 touch-pan-y cursor-crosshair items-end border-b-2 border-foreground md:h-96"
        >
          {items.map((column, index) => (
            <div key={column.id} className={cn("flex h-full flex-1 items-end px-px transition-colors", index === active && "bg-foreground/10")}>
              <div data-grow="y" className={cn("min-h-0.5 w-full origin-bottom", tones[column.tone].fill)} style={{ height: `${(column.total / maxScore) * 100}%` }} />
            </div>
          ))}
        </div>
        {[{ at: 75, text: "Sangat Inovatif" }, { at: 50, text: "Inovatif" }].map(({ at, text }) => (
          <div key={at} aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-foreground/45" style={{ bottom: `${at}%` }}>
            <span className="absolute top-1 right-0 w-22 text-right text-xs leading-tight sm:w-34 sm:text-sm">{text}, {at}% ke atas</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const cellFills = ["fill-foreground/8", "fill-primary/35", "fill-primary/65", "fill-primary"];

/** Values of every indicator for every innovation. */
export function CompletenessMatrix({ indicators, rows }: {
  indicators: string[];
  rows: { id: number; name: string; values: number[] }[];
}) {
  const [cell, setCell] = useState<{ x: number; y: number } | null>(null);

  function pick(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.floor(((event.clientX - box.left) / box.width) * rows.length);
    const y = Math.floor(((event.clientY - box.top) / box.height) * indicators.length);
    setCell(rows[x] && indicators[y] ? { x, y } : null);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <p role="status" className="min-h-6 font-medium">
          {cell
            ? `${rows[cell.x].name}, ${indicators[cell.y]}: nilai ${rows[cell.x].values[cell.y]}`
            : "Tunjuk atau ketuk satu kotak untuk melihat nilainya."}
        </p>
        <ul className="flex gap-4 text-sm" aria-label="Keterangan warna">
          {cellFills.map((fill, value) => (
            <li key={fill} className="flex items-center gap-1.5">
              <svg aria-hidden="true" viewBox="0 0 1 1" className="size-4"><rect width="1" height="1" className={fill} /></svg>
              {value === 0 ? "Kosong" : `Nilai ${value}`}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-5 flex">
        <ol aria-hidden="true" className="hidden w-60 shrink-0 flex-col pr-4 text-right text-[13px] md:flex">
          {indicators.map((name, index) => (
            <li key={name} className={cn("flex flex-1 items-center justify-end truncate", cell?.y === index && "font-bold")}>{name}</li>
          ))}
        </ol>
        <svg
          role="img"
          aria-label={`Matriks nilai ${rows.length} inovasi pada ${indicators.length} indikator`}
          viewBox={`0 0 ${rows.length} ${indicators.length}`}
          preserveAspectRatio="none"
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={(event) => event.pointerType === "mouse" && setCell(null)}
          data-sweep
          className="h-[26rem] min-w-0 flex-1 touch-pan-y md:h-[34rem]"
        >
          {cellFills.map((fill, value) => (
            <path key={fill} className={fill} d={rows.flatMap((row, x) => row.values.map((v, y) =>
              Math.min(3, Math.round(v)) === value ? `M${x + 0.06} ${y + 0.06}h.88v.88h-.88z` : "")).join("")} />
          ))}
          {cell && (
            <rect x={cell.x} y={cell.y} width="1" height="1" className="fill-none stroke-foreground stroke-2" vectorEffect="non-scaling-stroke" />
          )}
        </svg>
      </div>
      <p className="mt-2 flex justify-between text-sm text-muted-foreground md:pl-60">
        <span>Peringkat 1</span><span>Peringkat {rows.length}</span>
      </p>
    </div>
  );
}
