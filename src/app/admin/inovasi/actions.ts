"use server";

import { revalidatePath } from "next/cache";
import { adminClient, fail, noAccess, text, validId, type ActionResult } from "@/lib/admin";
import { createUpload, evidencePath, isStoredPdf, removeUnusedFiles } from "@/lib/evidence";

export type InnovationInput = { name: string; opd: string; year: number };
export type AssessmentInput = {
  innovationId: number;
  indicatorId: number;
  value: number;
  evidence: string;
  note: string;
};

const notFound = fail("Inovasi tidak ditemukan. Muat ulang halaman.");
// IDs below this are left to the source site, so npm run sync:data cannot mix up two innovations.
const firstLocalId = 1001;

function checkInnovation(input: InnovationInput) {
  const nama = text(input?.name);
  const opd = text(input?.opd);
  if (!nama || nama.length > 200) return "Nama inovasi wajib diisi, maksimal 200 karakter.";
  if (!opd || opd.length > 200) return "OPD wajib diisi, maksimal 200 karakter.";
  if (!Number.isInteger(input.year) || input.year < 2000 || input.year > 2100) {
    return "Tahun harus antara 2000 dan 2100.";
  }
  return { nama, opd, tahun: input.year };
}

export async function createInnovation(input: InnovationInput): Promise<ActionResult> {
  const values = checkInnovation(input);
  if (typeof values === "string") return fail(values);
  const client = await adminClient();
  if (!client) return noAccess;
  const { data, error: readError } = await client.from("inovasi").select("inovasi_id")
    .gte("inovasi_id", firstLocalId).order("inovasi_id", { ascending: false }).limit(1);
  if (readError) return fail("Inovasi gagal ditambahkan.");
  const id = data.length ? data[0].inovasi_id + 1 : firstLocalId;
  const { error } = await client.from("inovasi").insert({ inovasi_id: id, ...values });
  if (error) return fail("Inovasi gagal ditambahkan. Coba lagi.");
  revalidatePath("/", "layout");
  return { ok: true, message: `Inovasi ditambahkan dengan ID ${id}` };
}

export async function updateInnovation(id: number, input: InnovationInput): Promise<ActionResult> {
  if (!validId(id)) return notFound;
  const values = checkInnovation(input);
  if (typeof values === "string") return fail(values);
  const client = await adminClient();
  if (!client) return noAccess;
  const { data, error } = await client.from("inovasi").update(values).eq("inovasi_id", id).select("inovasi_id");
  if (error) return fail("Inovasi gagal diperbarui.");
  if (!data.length) return notFound;
  revalidatePath("/", "layout");
  return { ok: true, message: "Inovasi diperbarui" };
}

export async function deleteInnovation(id: number): Promise<ActionResult> {
  if (!validId(id)) return notFound;
  const client = await adminClient();
  if (!client) return noAccess;
  const { data: assessments, error: readError } = await client.from("nilai_inovasi").select("bukti").eq("inovasi_id", id);
  if (readError) return fail("Inovasi gagal dihapus.");
  const { data, error } = await client.from("inovasi").delete().eq("inovasi_id", id).select("inovasi_id");
  if (error) return fail("Inovasi gagal dihapus.");
  if (!data.length) return notFound;
  const files = assessments.flatMap(({ bukti }) => evidencePath(client, bukti) ?? []);
  const cleaned = await removeUnusedFiles(client, files);
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: cleaned ? "Inovasi dihapus" : "Inovasi dihapus, tetapi berkas buktinya masih ada di bucket bukti.",
  };
}

// The browser sends the file straight to the bucket with this single-use address.
export async function startEvidenceUpload(innovationId: number, indicatorId: number): Promise<
  { ok: true; path: string; url: string } | { ok: false; message: string }
> {
  if (!validId(innovationId) || !validId(indicatorId)) return { ok: false, message: notFound.message };
  const client = await adminClient();
  if (!client) return { ok: false, message: noAccess.message };
  const path = `${innovationId}/${indicatorId}-${Date.now()}.pdf`;
  const url = await createUpload(client, path);
  return url ? { ok: true, path, url } : { ok: false, message: "Unggahan tidak dapat dimulai. Coba lagi." };
}

export async function saveAssessment(input: AssessmentInput): Promise<ActionResult> {
  const { innovationId, indicatorId, value } = input ?? {};
  if (!validId(innovationId) || !validId(indicatorId)) return notFound;
  const evidence = text(input.evidence);
  const note = text(input.note);
  if (typeof value !== "number" || !(value >= 0 && value <= 3)) return fail("Nilai harus antara 0 dan 3.");
  if (evidence.length > 2000 || note.length > 2000) return fail("Bukti dan catatan maksimal 2000 karakter.");

  const client = await adminClient();
  if (!client) return noAccess;
  const { data: old, error: readError } = await client.from("nilai_inovasi").select("bukti")
    .eq("inovasi_id", innovationId).eq("indikator_id", indicatorId).maybeSingle();
  if (readError) return fail("Nilai gagal disimpan.");

  const path = evidencePath(client, evidence);
  const isNewFile = path !== null && evidence !== old?.bukti;
  if (isNewFile) {
    if (!new RegExp(`^${innovationId}/${indicatorId}-\\d+\\.pdf$`).test(path)) {
      return fail("Bukti seperti ini dibaca sebagai lokasi berkas. Unggah PDF, isi tautan lengkap, atau ubah keterangannya.");
    }
    if (!await isStoredPdf(client, path)) {
      await removeUnusedFiles(client, [path]);
      return fail("Berkas bukti harus berupa PDF.");
    }
  }

  const { error } = await client.from("nilai_inovasi").upsert({
    inovasi_id: innovationId, indikator_id: indicatorId, nilai: value,
    bukti: isNewFile ? path : evidence, catatan: note,
  });
  if (error) {
    if (isNewFile) await removeUnusedFiles(client, [path]);
    return error.code === "23503" ? notFound : fail("Nilai gagal disimpan.");
  }

  const oldPath = old ? evidencePath(client, old.bukti) : null;
  const cleaned = !oldPath || oldPath === path || await removeUnusedFiles(client, [oldPath]);
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: cleaned ? "Nilai disimpan" : "Nilai disimpan, tetapi berkas bukti lama masih ada di bucket bukti.",
  };
}
