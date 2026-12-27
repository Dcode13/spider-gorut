import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const maxBytes = 50 * 1024 * 1024;

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error("berkas asal tidak dapat diunduh, status " + response.status);
  if (Number(response.headers.get("content-length")) > maxBytes) throw new Error("lebih besar dari 50 MB");
  return Buffer.from(await response.arrayBuffer());
}

// Uploads with the Supabase CLI login, then reads the public copy back to compare it.
async function copyPdf({ project, from, to, path }) {
  if (!/^[\w-]+\/[\w-]+\.pdf$/i.test(path)) throw new Error("nama berkas tidak dikenali sebagai PDF bukti");
  const content = await download(from);
  if (content.length > maxBytes) throw new Error("lebih besar dari 50 MB");
  if (content.subarray(0, 5).toString("latin1") !== "%PDF-") throw new Error("isi berkas bukan PDF");

  const folder = await mkdtemp(join(tmpdir(), "spider-bukti-"));
  try {
    const file = join(folder, "bukti.pdf");
    await writeFile(file, content);
    await run("npx", ["--yes", "supabase@3", "storage", "cp", file, "ss:///bukti/" + path,
      "--remote=" + project, "--content-type", "application/pdf", "--experimental", "--yes"],
    { timeout: 120000 });
  } catch (error) {
    const detail = String(error.stderr || error.message).trim().split("\n").pop();
    throw new Error("gagal diunggah. " + detail);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
  // The query string avoids a cached "not found" answer.
  const copy = await download(to + "?periksa=" + Date.now());
  if (!content.equals(copy)) throw new Error("salinan di bucket berbeda dari aslinya");
}

/**
 * Points evidence at the new project's bucket and copies PDFs that are not there yet.
 * Existing files are never overwritten. If a file cannot be copied, its source
 * address is kept so the link still works, and the next run tries again.
 * A file that was copied before but is gone now was deleted by an admin, so it stays deleted.
 */
export async function moveEvidence({ assessments, previous, sourceUrl, bucketUrl, project }) {
  const copiedBefore = new Set(previous.map((item) => item.evidence));
  const copied = [];
  const failed = [];
  const queue = assessments.filter((item) => item.evidence.startsWith(sourceUrl));

  async function worker() {
    for (let item = queue.shift(); item; item = queue.shift()) {
      const path = item.evidence.slice(sourceUrl.length);
      const url = bucketUrl + path;
      const { ok, status } = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(15000) });
      // Storage answers 400 or 404 when a public object does not exist.
      if (!ok && status !== 400 && status !== 404) {
        throw new Error("Bucket bukti tidak dapat diperiksa. Status " + status);
      }
      if (!ok && !copiedBefore.has(url)) {
        try {
          if (!project) throw new Error("SUPABASE_URL tidak mengarah ke proyek SPIDER GORUT");
          await copyPdf({ project, from: item.evidence, to: url, path });
          copied.push(path);
        } catch (error) {
          failed.push(`${path} (${error.message})`);
          continue;
        }
      }
      item.evidence = url;
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return { copied: copied.sort(), failed: failed.sort() };
}
