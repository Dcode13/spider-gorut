import type { Metadata } from "next";
import { DataNotice } from "@/components/sites/gorut-spider/data-notice";
import { IndicatorManager } from "@/components/sites/gorut-spider/indicator-manager";
import { adminClient } from "@/lib/admin";
import { getAccount } from "@/lib/auth";

export const metadata: Metadata = { title: "Kelola Indikator — SPIDER GORUT" };

export default async function AdminPage() {
  const client = await adminClient();
  if (!client) return null;
  const { data } = await client.from("indikator").select("indikator_id,nama,bobot").order("indikator_id");
  if (!data) return <DataNotice message="Daftar indikator tidak dapat dimuat. Coba muat ulang halaman." />;

  return (
    <IndicatorManager
      email={(await getAccount())?.email ?? ""}
      indicators={data.map((i) => ({ id: i.indikator_id, name: i.nama, weight: Number(i.bobot) }))}
    />
  );
}
