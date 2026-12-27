"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Innovation } from "@/lib/spider";
import { cn, formatPercent } from "@/lib/utils";
import { StatusLabel } from "./status-label";
import { statuses, tones, type Tone } from "./tones";

export type RankingItem = Omit<Innovation, "indicators">;

const wide = "hidden md:table-cell";

function RankingRow({ item }: { item: RankingItem }) {
  const href = `/innovation/${item.id}`;
  return (
    <tr className="group border-b transition-colors last:border-0 hover:bg-muted">
      <td className="py-3.5 pr-2 pl-3 text-muted-foreground tabular-nums md:pl-5">{item.rank}</td>
      <td className="px-2 py-3.5 md:px-4">
        <Link href={href} prefetch={false} className="font-semibold underline-offset-4 hover:underline">{item.name}</Link>
      </td>
      <td className="px-2 py-3.5 text-right text-base font-bold tabular-nums md:px-4">{item.total}</td>
      <td className={cn(wide, "px-4 py-3.5 text-right text-muted-foreground tabular-nums")}>{formatPercent(item.percentage)}</td>
      <td className="px-2 py-3.5 md:px-4"><StatusLabel tone={item.tone}>{item.status}</StatusLabel></td>
      <td className={cn(wide, "px-4 py-3.5")}>
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="h-2 min-w-20 flex-1 bg-foreground/8">
            <div className={cn("h-full", tones[item.tone].fill)} style={{ width: item.progress + "%" }} />
          </div>
          <span className="w-10 text-right text-muted-foreground tabular-nums">{item.progress}%</span>
        </div>
      </td>
      <td className={cn(wide, "px-4 py-3.5 whitespace-nowrap")}>{item.warning}</td>
      <td className="hidden px-4 py-3.5 whitespace-nowrap lg:table-cell">{item.priority}</td>
      <td className="py-3.5 pr-2 md:pr-4">
        <Link href={href} prefetch={false} aria-label={`Detail ${item.name}`} className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors group-hover:text-foreground">
          <ChevronRight className="size-5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </td>
    </tr>
  );
}

export function RankingTable({ ranking, limit, query = "", status = "", keepInUrl = false }: {
  ranking: RankingItem[];
  /** Rows shown before the reader asks for all of them. */
  limit?: number;
  query?: string;
  status?: Tone | "";
  keepInUrl?: boolean;
}) {
  const [search, setSearch] = useState(query);
  const [tone, setTone] = useState<Tone | "">(status);
  const [open, setOpen] = useState(!limit);
  const body = useRef<HTMLTableSectionElement>(null);
  const first = useRef(true);

  const term = search.trim().toLowerCase();
  const matches = ranking.filter((item) =>
    (!tone || item.tone === tone) && `${item.name} ${item.opd}`.toLowerCase().includes(term));
  const filtered = Boolean(term || tone);
  const rows = open || filtered ? matches : matches.slice(0, limit);

  function update(nextSearch: string, nextTone: Tone | "") {
    setSearch(nextSearch);
    setTone(nextTone);
    if (!keepInUrl) return;
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("q", nextSearch.trim());
    if (nextTone) params.set("status", nextTone);
    history.replaceState(null, "", params.size ? `?${params}` : location.pathname);
  }

  // Rows settle in again whenever a filter changes what is listed.
  useGSAP(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(gsap.utils.toArray(body.current!.children).slice(0, 24),
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.35, ease: "power2.out", stagger: 0.018, overwrite: true, clearProps: "transform,opacity" });
  }, { dependencies: [tone, open] });

  const options: { tone: Tone | ""; text: string; count: number }[] = [
    { tone: "", text: "Semua", count: ranking.length },
    ...statuses.map((group) => ({
      tone: group.tone, text: group.status, count: ranking.filter((item) => item.tone === group.tone).length,
    })),
  ];

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <label className="flex h-12 w-full items-center gap-2.5 rounded-lg border border-input bg-background px-3.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 lg:max-w-sm">
          <Search aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          <span className="sr-only">Cari inovasi atau OPD</span>
          <input
            type="search"
            value={search}
            onChange={(event) => update(event.target.value, tone)}
            placeholder="Cari nama inovasi atau OPD"
            className="h-full w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground"
          />
        </label>
        <div role="group" aria-label="Saring menurut status" className="flex flex-wrap gap-2">
          {options.map((option) => (
            <button
              key={option.text}
              type="button"
              aria-pressed={tone === option.tone}
              onClick={() => update(search, option.tone)}
              className={cn(
                "h-10 rounded-lg border px-3.5 text-sm font-medium transition-colors",
                tone === option.tone
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-background hover:bg-accent",
              )}
            >
              {option.text} <span className="tabular-nums opacity-80">({option.count})</span>
            </button>
          ))}
        </div>
      </div>
      <p role="status" className="mt-4 text-sm text-muted-foreground">
        {matches.length ? `Menampilkan ${rows.length} dari ${ranking.length} inovasi` : "Tidak ada inovasi yang cocok."}
      </p>

      {rows.length > 0 && (
        <div className="mt-3 overflow-x-auto border-y">
          <table aria-label="Peringkat inovasi daerah" className="w-full text-sm">
            <thead className="border-b bg-muted text-left">
              <tr className="[&>th]:py-3 [&>th]:font-semibold">
                <th className="w-10 pr-2 pl-3 md:w-14 md:pl-5"><span aria-hidden="true">#</span><span className="sr-only">Peringkat</span></th>
                <th className="px-2 md:px-4">Inovasi</th>
                <th className="px-2 text-right md:px-4">Total</th>
                <th className={cn(wide, "px-4 text-right")}>Nilai</th>
                <th className="px-2 md:px-4">Status</th>
                <th className={cn(wide, "w-52 px-4")}>Kelengkapan</th>
                <th className={cn(wide, "px-4")}>Catatan</th>
                <th className="hidden px-4 lg:table-cell">Prioritas</th>
                <th className="w-10" aria-label="Detail" />
              </tr>
            </thead>
            <tbody ref={body}>{rows.map((item) => <RankingRow key={item.id} item={item} />)}</tbody>
          </table>
        </div>
      )}
      {!open && !filtered && matches.length > rows.length && (
        <button type="button" onClick={() => setOpen(true)} className="mt-6 h-12 rounded-lg bg-primary px-6 font-semibold text-primary-foreground transition-colors hover:bg-primary-deep">
          Tampilkan semua {ranking.length} inovasi
        </button>
      )}
    </div>
  );
}
