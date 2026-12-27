import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

const bucket = "bukti";

function publicUrl(client: SupabaseClient, path: string) {
  return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

// Records can hold a path in the bucket, a full URL or a note. Only files in
// this project's bucket have a path.
export function evidencePath(client: SupabaseClient, value: string) {
  const base = publicUrl(client, "");
  if (value.startsWith(base)) return value.slice(base.length);
  if (!value || /^https?:\/\//i.test(value) || !/^[\w-]+\/.+/.test(value)) return null;
  return value.replace(/^bukti\//, "");
}

export function evidenceLink(client: SupabaseClient, value: string) {
  const path = evidencePath(client, value);
  return path ? publicUrl(client, path) : value;
}

export async function createUpload(client: SupabaseClient, path: string) {
  const { data } = await client.storage.from(bucket).createSignedUploadUrl(path);
  return data?.signedUrl ?? null;
}

// Reads only the start of the public file.
export async function isStoredPdf(client: SupabaseClient, path: string) {
  const response = await fetch(publicUrl(client, path) + "?periksa=" + Date.now(), {
    headers: { Range: "bytes=0-4" },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const chunk = response.ok ? await response.body?.getReader().read() : null;
  return new TextDecoder("latin1").decode(chunk?.value).startsWith("%PDF-");
}

// Deletes files that no assessment refers to any more. Returns false if some remain.
export async function removeUnusedFiles(client: SupabaseClient, paths: string[]) {
  const unused: string[] = [];
  for (const path of new Set(paths)) {
    const { count, error } = await client.from("nilai_inovasi")
      .select("inovasi_id", { count: "exact", head: true })
      .in("bukti", [path, `${bucket}/${path}`, publicUrl(client, path)]);
    if (error || count === null) return false;
    if (!count) unused.push(path);
  }
  if (!unused.length) return true;
  const { data, error } = await client.storage.from(bucket).remove(unused);
  return !error && data.length === unused.length;
}
