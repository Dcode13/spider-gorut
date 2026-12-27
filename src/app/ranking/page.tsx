import type { Metadata } from "next";
import { DataNotice } from "@/components/sites/gorut-spider/data-notice";
import { PageHeader } from "@/components/sites/gorut-spider/page-header";
import { RankingTable } from "@/components/sites/gorut-spider/ranking-table";
import { statuses } from "@/components/sites/gorut-spider/tones";
import { getSpiderData, withoutIndicators } from "@/lib/spider";

export const metadata: Metadata = { title: "Ranking Inovasi — SPIDER GORUT" };

type Props = { searchParams: Promise<{ q?: string | string[]; status?: string | string[] }> };

export default async function RankingPage({ searchParams }: Props) {
  const { q, status } = await searchParams;
  const data = await getSpiderData();
  if ("message" in data) return <DataNotice message={data.message} />;
  const query = typeof q === "string" ? q : "";
  const tone = statuses.find((group) => group.tone === status)?.tone ?? "";

  return (
    <>
      <PageHeader>
        <h1 data-title className="motion-hold text-4xl md:text-5xl">Ranking Inovasi</h1>
        <p data-rise className="motion-hold mt-3 max-w-xl text-sea-muted md:text-lg">
          Peringkat {data.ranking.length} inovasi, dihitung otomatis dari total skor.
        </p>
      </PageHeader>
      <div className="container-page py-10 md:py-14">
        {/* A new search from another page starts the table over. */}
        <RankingTable key={`${query}/${tone}`} ranking={withoutIndicators(data.ranking)} query={query} status={tone} keepInUrl />
      </div>
    </>
  );
}
