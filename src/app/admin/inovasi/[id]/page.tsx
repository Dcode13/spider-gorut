import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AssessmentManager } from "@/components/sites/gorut-spider/assessment-manager";
import { DataNotice } from "@/components/sites/gorut-spider/data-notice";
import { adminClient, validId } from "@/lib/admin";
import { getAccount } from "@/lib/auth";
import { evidenceLink, evidencePath } from "@/lib/evidence";

export const metadata: Metadata = { title: "Nilai dan Bukti — SPIDER GORUT" };

export default async function AdminAssessmentsPage({ params }: { params: Promise<{ id: string }> }) {
  const client = await adminClient();
  if (!client) return null;
  const id = Number((await params).id);
  if (!validId(id)) notFound();

  const [innovation, indicators, assessments] = await Promise.all([
    client.from("inovasi").select("nama,opd,tahun").eq("inovasi_id", id).maybeSingle(),
    client.from("indikator").select("indikator_id,nama,bobot").order("indikator_id"),
    client.from("nilai_inovasi").select("indikator_id,nilai,bukti,catatan").eq("inovasi_id", id),
  ]);
  if (innovation.error || !indicators.data || !assessments.data) {
    return <DataNotice message="Nilai inovasi tidak dapat dimuat. Coba muat ulang halaman." />;
  }
  if (!innovation.data) notFound();
  const saved = new Map(assessments.data.map((a) => [a.indikator_id, a]));

  return (
    <AssessmentManager
      email={(await getAccount())?.email ?? ""}
      innovation={{ id, name: innovation.data.nama, opd: innovation.data.opd, year: innovation.data.tahun }}
      assessments={indicators.data.map(({ indikator_id, nama, bobot }) => {
        const item = saved.get(indikator_id);
        const evidence = item?.bukti ?? "";
        return {
          indicatorId: indikator_id,
          name: nama,
          weight: Number(bobot),
          value: Number(item?.nilai ?? 0),
          note: item?.catatan ?? "",
          evidence,
          link: evidenceLink(client, evidence),
          isFile: evidencePath(client, evidence) !== null,
        };
      })}
    />
  );
}
