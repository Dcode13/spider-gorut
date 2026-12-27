import { StatusSummary, TopRanking, WeakIndicators } from "@/components/sites/gorut-spider/dashboard";
import { DataNotice } from "@/components/sites/gorut-spider/data-notice";
import { Hero } from "@/components/sites/gorut-spider/hero";
import { InnovationIntro } from "@/components/sites/gorut-spider/innovation-intro";
import { Motion } from "@/components/sites/gorut-spider/motion";
import { RankingTable } from "@/components/sites/gorut-spider/ranking-table";
import { getSpiderData, withoutIndicators } from "@/lib/spider";

export default async function Home() {
  const data = await getSpiderData();
  if ("message" in data) return <DataNotice message={data.message} />;

  return (
    <>
      <InnovationIntro names={data.ranking.map(({ name }) => name)} />
      <Hero data={data} />
      <StatusSummary data={data} />
      <TopRanking data={data} />
      <WeakIndicators data={data} />
      <Motion className="border-t py-16 md:py-24">
        <div className="container-page">
          <h2 data-title className="mb-8 text-3xl leading-tight md:text-4xl">Daftar inovasi</h2>
          <RankingTable ranking={withoutIndicators(data.ranking)} limit={10} />
        </div>
      </Motion>
    </>
  );
}
