import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import type { Innovation } from "@/lib/spider";
import { cn, formatPercent } from "@/lib/utils";
import { Motion } from "./motion";
import { PageHeader } from "./page-header";
import { StatusLabel } from "./status-label";
import { tones } from "./tones";

type Indicator = Innovation["indicators"][number];

function ScoreHeader({ item, maxScore }: { item: Innovation; maxScore: number }) {
  return (
    <PageHeader
      before={(
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-sea-muted underline-offset-4 hover:text-sea-foreground hover:underline">
          <ArrowLeft className="size-4" />
          Kembali ke Dashboard
        </Link>
      )}
    >
      <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
        <div className="min-w-0">
          <h1 data-title className="motion-hold max-w-[22ch] text-4xl leading-[1.05] md:text-6xl">{item.name}</h1>
          <p data-rise className="motion-hold mt-4 max-w-2xl text-sea-muted md:text-lg">{item.opd}</p>
        </div>
        <p className="flex items-baseline gap-3 md:block md:text-right">
          <span data-count={item.total} className="text-7xl leading-none font-extrabold tracking-tight tabular-nums [font-stretch:115%] md:text-8xl">{item.total}</span>
          <span className="text-sea-muted md:mt-2 md:block">dari {maxScore} poin, {formatPercent(item.percentage)}</span>
        </p>
      </div>
    </PageHeader>
  );
}

function Summary({ item, count }: { item: Innovation; count: number }) {
  const needsSupport = item.tone === "destructive";
  const facts = [
    { title: "Peringkat", value: `${item.rank} dari ${count}` },
    { title: "Status", value: <StatusLabel tone={item.tone}>{item.status}</StatusLabel> },
    { title: "Prioritas", value: item.priority },
    { title: "Tahun pengajuan", value: item.year },
  ];
  return (
    <Motion className="container-page grid gap-x-16 gap-y-10 py-12 md:py-16 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
          {facts.map(({ title, value }) => (
            <div key={title}>
              <dt className="text-sm text-muted-foreground">{title}</dt>
              <dd className="mt-1 font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10 flex items-baseline justify-between gap-4">
          <h2 className="text-lg">Kelengkapan data {item.progress}%</h2>
          <span className="text-sm text-muted-foreground">{item.warning}</span>
        </div>
        <div aria-hidden="true" className="mt-3 h-4 bg-foreground/8">
          <div data-grow="x" className={cn("h-full origin-left", tones[item.tone].fill)} style={{ width: item.progress + "%" }} />
        </div>
      </div>
      <section className={cn("self-start rounded-lg p-6", tones[item.tone].surface)}>
        <h2 className="text-xl">{needsSupport ? "Perlu Peningkatan" : "Layak Direplikasi"}</h2>
        <p className="mt-2 leading-relaxed">
          {needsSupport
            ? "Indikator masih banyak yang lemah. Perlu pendampingan, kelengkapan dokumen, dan evaluasi mendalam."
            : "Inovasi ini menunjukkan kinerja baik dan berpotensi direplikasi ke OPD lain sebagai praktik terbaik."}
        </p>
        <p className="mt-3 text-sm text-muted-foreground">Kesimpulan ini dibuat otomatis dari skor.</p>
      </section>
    </Motion>
  );
}

function Evidence({ value }: { value: string }) {
  if (!value) return <span className="text-muted-foreground">Belum ada</span>;
  if (!/^https?:\/\//i.test(value)) return <span className="break-words">{value}</span>;
  return (
    <a
      href={value}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap text-primary underline underline-offset-4"
    >
      Lihat bukti
      <ExternalLink className="size-3.5" />
    </a>
  );
}

function IndicatorRow({ indicator }: { indicator: Indicator }) {
  const { value } = indicator;
  const tone = value >= 3 ? "success" : value > 0 ? "warning" : "destructive";
  // The detail view measures each parameter on a four-point scale.
  const progress = (value / 4) * 100;

  return (
    <tr className="border-b align-top transition-colors last:border-0 hover:bg-muted">
      <td className="py-3.5 pr-2 pl-5 text-muted-foreground tabular-nums">{indicator.id}</td>
      <td className="px-4 py-3.5 font-semibold">{indicator.name}</td>
      <td className="px-4 py-3.5 text-right text-muted-foreground tabular-nums">{indicator.weight}</td>
      <td className="px-4 py-3.5 text-right font-semibold tabular-nums">{value}</td>
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="h-2 min-w-20 flex-1 bg-foreground/8">
            <div className={cn("h-full", tones[tone].fill)} style={{ width: progress + "%" }} />
          </div>
          <span className="w-9 text-right text-muted-foreground tabular-nums">{progress}%</span>
        </div>
      </td>
      <td className="px-4 py-3.5 text-right text-base font-bold tabular-nums">{indicator.score}</td>
      <td className="max-w-xs px-4 py-3.5"><Evidence value={indicator.evidence} /></td>
      <td className="max-w-xs py-3.5 pr-5 pl-4 text-muted-foreground">
        {indicator.note || (value === 0 ? "—" : "")}
      </td>
    </tr>
  );
}

function IndicatorTable({ indicators }: { indicators: Innovation["indicators"] }) {
  return (
    <section className="container-page pb-20">
      <h2 id="indicators" className="text-2xl md:text-3xl">Detail Indikator</h2>
      <p className="mt-2 text-muted-foreground">Skor adalah nilai dikalikan bobot.</p>
      <div className="mt-6 overflow-x-auto border-y" tabIndex={0} role="region" aria-labelledby="indicators">
        <table aria-labelledby="indicators" className="w-full text-sm">
          <thead className="border-b bg-muted text-left">
            <tr className="[&>th]:py-3 [&>th]:font-semibold">
              <th className="w-12 pr-2 pl-5">#</th>
              <th className="min-w-48 px-4">Indikator</th>
              <th className="px-4 text-right">Bobot</th>
              <th className="px-4 text-right">Nilai</th>
              <th className="w-48 px-4">Capaian</th>
              <th className="px-4 text-right">Skor</th>
              <th className="px-4">Bukti</th>
              <th className="pr-5 pl-4">Catatan</th>
            </tr>
          </thead>
          <tbody>
            {indicators.map((indicator) => <IndicatorRow key={indicator.id} indicator={indicator} />)}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function InnovationDetail({ item, count, maxScore }: { item: Innovation; count: number; maxScore: number }) {
  return (
    <>
      <ScoreHeader item={item} maxScore={maxScore} />
      <Summary item={item} count={count} />
      <IndicatorTable indicators={item.indicators} />
    </>
  );
}
