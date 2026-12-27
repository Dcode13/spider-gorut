import { DataNotice } from "@/components/sites/gorut-spider/data-notice";
import { getSpiderData } from "@/lib/spider";
import type { Metadata } from "next";
import Link from "next/link";
import { InnovationDetail } from "@/components/sites/gorut-spider/detail";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Detail Inovasi #${id} — SPIDER GORUT` };
}

export default async function InnovationPage({ params }: Props) {
  const { id } = await params;
  const data = await getSpiderData();
  if ("message" in data) return <DataNotice message={data.message} />;
  const { ranking } = data;
  const item = ranking.find((entry) => String(entry.id) === id);

  if (!item) {
    return (
      <div className="container-page py-24">
        <h1 className="text-3xl">Inovasi tidak ditemukan</h1>
        <p className="mt-3 text-muted-foreground">Alamat ini tidak cocok dengan inovasi mana pun.</p>
        <Link href="/" className="mt-6 inline-block font-semibold text-primary underline underline-offset-4">
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return <InnovationDetail item={item} count={ranking.length} maxScore={data.maxScore} />;
}
