import Link from "next/link";
import type { SpiderData } from "@/lib/spider";
import { cn } from "@/lib/utils";
import { BarList } from "./bar-list";
import { Motion } from "./motion";
import { statuses, tones } from "./tones";

const heading = "text-3xl leading-tight md:text-4xl";
const action = "font-semibold text-primary underline decoration-2 underline-offset-4 hover:text-primary-deep";

export function StatusSummary({ data: { ranking, criticalCount } }: { data: SpiderData }) {
  const groups = statuses.map((group) => ({
    ...group,
    count: ranking.filter((item) => item.tone === group.tone).length,
  }));
  const units = new Set(ranking.map((item) => item.opd)).size;
  const years = [...new Set(ranking.map((item) => item.year))].sort();

  return (
    <Motion className="container-page pt-8 pb-16 md:pt-10 md:pb-24" aria-label="Ringkasan inovasi">
      <div className="grid gap-x-16 gap-y-4 lg:grid-cols-[1.25fr_1fr] lg:items-end">
        <h2 data-title className={heading}>
          {groups[0].count} dari {ranking.length} inovasi sudah berstatus Sangat Inovatif
        </h2>
        <p className="text-muted-foreground md:text-lg">
          Data mencakup {units} perangkat daerah dengan tahun pengajuan {years.join(", ")}.{" "}
          {criticalCount === null
            ? "Jumlah status kritis belum tersedia."
            : criticalCount ? `${criticalCount} inovasi berstatus kritis.` : "Tidak ada inovasi berstatus kritis."}
        </p>
      </div>
      <div data-sweep aria-hidden="true" className="mt-10 flex h-14 gap-1 overflow-hidden rounded-lg md:h-20">
        {groups.map(({ tone, count }) => count > 0 && (
          <div key={tone} className={cn("min-w-2 basis-0", tones[tone].fill)} style={{ flexGrow: count }} />
        ))}
      </div>
      <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-3">
        {groups.map(({ status, tone, range, count }) => (
          <div key={status} className="flex items-baseline gap-4 sm:block">
            <dd data-count={count} className="min-w-16 text-5xl font-bold tracking-tight tabular-nums [font-stretch:112%]">{count}</dd>
            <dt className="sm:mt-1">
              <Link href={`/ranking?status=${tone}`} className="inline-flex items-center gap-2 font-semibold underline-offset-4 hover:underline">
                <span aria-hidden="true" className={cn("size-3 rounded-[2px]", tones[tone].fill)} />
                {status}
              </Link>
              <span className="block text-sm text-muted-foreground">{range}</span>
            </dt>
          </div>
        ))}
      </dl>
    </Motion>
  );
}

export function TopRanking({ data: { ranking, maxScore } }: { data: SpiderData }) {
  return (
    <Motion className="bg-muted py-16 md:py-24">
      <div className="container-page grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.9fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <h2 data-title className={heading}>Sepuluh inovasi teratas</h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            Diurutkan menurut total skor. Skor tertinggi yang bisa dicapai adalah {maxScore}.
          </p>
          <p className="mt-5"><Link href="/insight" className={action}>Buka insight dan visualisasi</Link></p>
        </div>
        <BarList
          label="Sepuluh inovasi dengan skor tertinggi"
          max={maxScore}
          unit="poin"
          rows={ranking.slice(0, 10).map((item) => ({
            id: item.id, name: item.name, value: item.total, tone: item.tone, href: `/innovation/${item.id}`, note: item.opd,
          }))}
        />
      </div>
    </Motion>
  );
}

export function WeakIndicators({ data: { weakest, ranking, maxScore }, all = false }: { data: SpiderData; all?: boolean }) {
  return (
    <Motion className={cn("py-16 md:py-24", all && "bg-muted")}>
      <div className="container-page grid gap-x-16 gap-y-8 lg:grid-cols-[1.9fr_1fr]">
        <div className="lg:sticky lg:top-32 lg:order-2 lg:self-start">
          <h2 data-title className={heading}>Indikator yang paling sering kosong</h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            Angka menunjukkan berapa dari {ranking.length} inovasi yang belum memiliki nilai pada indikator tersebut.
          </p>
          <p className="mt-4 max-w-md text-muted-foreground">
            Tiap indikator dinilai 0 sampai 3, lalu dikalikan bobotnya. Jumlah dari {weakest.length} indikator
            menjadi total skor, paling tinggi {maxScore}.
          </p>
        </div>
        <BarList
          label="Jumlah inovasi tanpa nilai per indikator"
          max={ranking.length}
          unit="inovasi"
          rows={weakest.slice(0, all ? undefined : 6).map((item) => ({
            id: item.id, name: item.name, value: item.missing,
          }))}
        />
      </div>
    </Motion>
  );
}
