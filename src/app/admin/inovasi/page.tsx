import type { Metadata } from "next";
import { DataNotice } from "@/components/sites/gorut-spider/data-notice";
import { InnovationManager } from "@/components/sites/gorut-spider/innovation-manager";
import { adminClient } from "@/lib/admin";
import { getAccount } from "@/lib/auth";
import { getSpiderData } from "@/lib/spider";

export const metadata: Metadata = { title: "Kelola Inovasi — SPIDER GORUT" };

export default async function AdminInnovationsPage() {
  const client = await adminClient();
  if (!client) return null;
  const [{ data }, summary] = await Promise.all([
    client.from("inovasi").select("inovasi_id,nama,opd,tahun").order("inovasi_id"),
    getSpiderData(),
  ]);
  if (!data) return <DataNotice message="Daftar inovasi tidak dapat dimuat. Coba muat ulang halaman." />;
  const progress = new Map("message" in summary ? [] : summary.ranking.map((i) => [i.id, i]));

  return (
    <InnovationManager
      email={(await getAccount())?.email ?? ""}
      innovations={data.map((i) => ({
        id: i.inovasi_id,
        name: i.nama,
        opd: i.opd,
        year: i.tahun,
        total: progress.get(i.inovasi_id)?.total ?? 0,
        progress: progress.get(i.inovasi_id)?.progress ?? 0,
      }))}
    />
  );
}
