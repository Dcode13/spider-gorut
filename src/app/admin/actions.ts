"use server";

import { revalidatePath } from "next/cache";
import { adminClient, fail, noAccess, text, validId, type ActionResult } from "@/lib/admin";
import { evidencePath, removeUnusedFiles } from "@/lib/evidence";

export type IndicatorInput = { id: number; name: string; weight: number };

const notFound = "Indikator tidak ditemukan. Muat ulang halaman.";

function check(input: IndicatorInput) {
  const name = text(input?.name);
  if (!validId(input?.id)) return "ID harus berupa bilangan bulat positif.";
  if (!name || name.length > 200) return "Nama indikator wajib diisi, maksimal 200 karakter.";
  if (typeof input.weight !== "number" || !(input.weight >= 0 && input.weight <= 1000)) {
    return "Bobot harus berupa angka 0 sampai 1000.";
  }
  return { indikator_id: input.id, nama: name, bobot: input.weight };
}

export async function createIndicator(input: IndicatorInput): Promise<ActionResult> {
  const row = check(input);
  if (typeof row === "string") return fail(row);
  const client = await adminClient();
  if (!client) return noAccess;
  const { error } = await client.from("indikator").insert(row);
  if (error) return fail(error.code === "23505" ? `ID ${row.indikator_id} sudah dipakai.` : "Indikator gagal ditambahkan.");
  revalidatePath("/", "layout");
  return { ok: true, message: "Indikator ditambahkan" };
}

export async function updateIndicator(input: IndicatorInput): Promise<ActionResult> {
  const row = check(input);
  if (typeof row === "string") return fail(row);
  const client = await adminClient();
  if (!client) return noAccess;
  const { data, error } = await client.from("indikator")
    .update({ nama: row.nama, bobot: row.bobot }).eq("indikator_id", row.indikator_id).select("indikator_id");
  if (error) return fail("Indikator gagal diperbarui.");
  if (!data.length) return fail(notFound);
  revalidatePath("/", "layout");
  return { ok: true, message: "Indikator diperbarui" };
}

export async function deleteIndicator(id: number): Promise<ActionResult> {
  if (!validId(id)) return fail(notFound);
  const client = await adminClient();
  if (!client) return noAccess;
  const { data: assessments, error: readError } = await client.from("nilai_inovasi").select("bukti").eq("indikator_id", id);
  if (readError) return fail("Indikator gagal dihapus.");
  const { data, error } = await client.from("indikator").delete().eq("indikator_id", id).select("indikator_id");
  if (error) return fail("Indikator gagal dihapus.");
  if (!data.length) return fail(notFound);
  const files = assessments.flatMap(({ bukti }) => evidencePath(client, bukti) ?? []);
  const cleaned = await removeUnusedFiles(client, files);
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: cleaned ? "Indikator dihapus" : "Indikator dihapus, tetapi berkas buktinya masih ada di bucket bukti.",
  };
}
