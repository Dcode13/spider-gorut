import type { Metadata } from "next";
import { WeakIndicators } from "@/components/sites/gorut-spider/dashboard";
import { DataNotice } from "@/components/sites/gorut-spider/data-notice";
import { CompletenessMatrix, ScoreColumns } from "@/components/sites/gorut-spider/insight-charts";
import { Motion } from "@/components/sites/gorut-spider/motion";
import { PageHeader } from "@/components/sites/gorut-spider/page-header";
import { getSpiderData, withoutIndicators } from "@/lib/spider";

export const metadata: Metadata = {
  title: "Insight & Visualisasi — SPIDER GORUT",
};

const heading = "text-2xl leading-tight md:text-3xl";

export default async function InsightPage() {
  const data = await getSpiderData();
  if ("message" in data) return <DataNotice message={data.message} />;
  const { ranking, maxScore } = data;

  return (
    <>
      <PageHeader>
        <h1 data-title className="motion-hold text-4xl md:text-5xl">Insight &amp; Visualisasi</h1>
        <p data-rise className="motion-hold mt-3 max-w-xl text-sea-muted md:text-lg">
          Sebaran skor, kelengkapan data, dan indikator yang paling lemah.
        </p>
      </PageHeader>
      <Motion className="container-page py-14 md:py-20">
        <h2 data-title className={heading}>Skor seluruh inovasi</h2>
        <p className="mt-3 mb-8 max-w-2xl text-muted-foreground">
          Satu batang mewakili satu inovasi, dari peringkat tertinggi ke terendah. Garis menandai batas status.
        </p>
        <ScoreColumns items={withoutIndicators(ranking)} maxScore={maxScore} />
      </Motion>
      <WeakIndicators data={data} all />
      <Motion className="container-page py-14 md:py-20">
        <h2 data-title className={heading}>Peta kelengkapan indikator</h2>
        <p className="mt-3 mb-8 max-w-2xl text-muted-foreground">
          Tiap kolom adalah satu inovasi dan tiap baris satu indikator. Bagian pucat menunjukkan data yang belum diisi.
        </p>
        <CompletenessMatrix
          indicators={ranking[0].indicators.map((indicator) => indicator.name)}
          rows={ranking.map(({ id, name, indicators }) => ({ id, name, values: indicators.map((i) => i.value) }))}
        />
      </Motion>
    </>
  );
}
