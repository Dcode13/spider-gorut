import { readFile, writeFile, rename } from "node:fs/promises";
import { strict as assert } from "node:assert";
import { chromium } from "playwright";
import { updateDatabase } from "./sync-database.mjs";
import { moveEvidence } from "./sync-evidence.mjs";

// Values that are already set win, so .env.local takes precedence over .env.
for (const name of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(new URL("../" + name, import.meta.url));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const sourceHost = "dvoogjhtroqvzwxnnges.supabase.co";
const targetHost = "reefxwptyhoyamajtrhk.supabase.co";
const bucket = "/storage/v1/object/public/bukti/";

// Read only the three public result sets fetched by the dashboard itself.
// No account or session state is required for the source site.
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const results = { indikator: [], inovasi: [], nilai_inovasi: [] };
  page.on("response", (response) => {
    const { hostname, pathname } = new URL(response.url());
    const table = pathname.split("/").pop();
    if (hostname === sourceHost &&
        pathname === "/rest/v1/" + table && Object.hasOwn(results, table) &&
        response.request().method() === "GET" && response.ok()) {
      results[table].push(response.json());
    }
  });

  await page.goto("https://gorut-spider.lovable.app/", { waitUntil: "domcontentloaded" });
  await page.locator("main tbody tr").first().waitFor({ timeout: 45000 });
  const rows = await page.locator("main tbody tr").evaluateAll((rows) =>
    rows.map((row) => ({
      id: Number(row.querySelector("a").pathname.split("/").pop()),
      total: Number(row.cells[2].textContent),
      progress: parseInt(row.cells[5].textContent, 10),
    })),
  );

  const collect = async (table) => (await Promise.all(results[table])).flat();
  const indicators = (await collect("indikator")).map((item) => ({
    id: item.indikator_id, name: item.nama, weight: item.bobot,
  }));
  const innovations = (await collect("inovasi")).map((item) => ({
    id: item.inovasi_id, name: item.nama, opd: item.opd, year: item.tahun,
  }));
  const assessments = (await collect("nilai_inovasi"))
    .filter((item) => item.nilai || item.bukti || item.catatan)
    .map((item) => ({
      innovationId: item.inovasi_id, indicatorId: item.indikator_id,
      value: item.nilai || 0, evidence: item.bukti || "", note: item.catatan || "",
    }))
    .sort((a, b) => a.innovationId - b.innovationId || a.indicatorId - b.indicatorId);

  // Do not replace the working copy if the network or the public schema changes.
  assert.ok(indicators.length && innovations.length && assessments.length);
  assert.equal(innovations.length, rows.length);
  assert.equal(new Set(innovations.map((i) => i.id)).size, rows.length);
  const weights = new Map(indicators.map((i) => [i.id, i.weight]));
  assert.equal(weights.size, indicators.length);
  for (const { id, total, progress } of rows) {
    assert.ok(innovations.some((item) => item.id === id));
    const entries = assessments.filter((a) => a.innovationId === id);
    const score = entries.reduce((sum, a) => sum + a.value * weights.get(a.indicatorId), 0);
    assert.equal(score, total, "Skor berbeda untuk inovasi " + id);
    assert.equal(Math.round(100 * entries.filter((a) => a.value).length / indicators.length), progress);
  }

  const period = await page.locator("aside .animate-scan > div").nth(1).textContent();
  assert.match(period, /\d{4}/);
  // "Status Kritis" is an independent KPI. The public rows expose no criticality flag.
  const criticalCount = await page.getByText("Status Kritis", { exact: true })
    .evaluate((label) => parseInt(label.parentElement.nextElementSibling.textContent, 10));
  assert.ok(Number.isInteger(criticalCount) && criticalCount >= 0 && criticalCount <= rows.length);
  // Files and rows are only written when the app itself uses this project.
  const connected = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "") === "https://" + targetHost;
  const project = connected ? targetHost.split(".")[0] : null;
  const bucketUrl = "https://" + targetHost + bucket;
  const file = new URL("../src/data/spider.json", import.meta.url);
  const previous = JSON.parse(await readFile(file, "utf8"));
  const evidence = await moveEvidence({
    assessments, previous: previous.assessments, sourceUrl: "https://" + sourceHost + bucket, bucketUrl, project,
  });
  const snapshot = {
    updatedAt: new Date().toISOString(), period, criticalCount,
    indicators, innovations, assessments,
  };
  const temp = new URL("spider.json.tmp", file);
  // Update the database first. If that fails, the old snapshot stays and the next run retries.
  const database = project && await updateDatabase({
    project,
    bucketUrl,
    previous,
    next: snapshot,
  });
  await writeFile(temp, JSON.stringify(snapshot, null, 2) + "\n");
  await rename(temp, file);
  console.log(`Data diperbarui. ${innovations.length} inovasi, ${indicators.length} indikator.`);
  if (database) {
    console.log(`Database Supabase diperbarui. ${database.written} baris ditulis.`);
    if (database.kept.length) {
      console.warn("Berubah di situs asal, tetapi isi Supabase dipertahankan karena sudah berbeda:\n- " + database.kept.join("\n- "));
    }
    if (database.removed.length) {
      console.warn("Sudah tidak ada di situs asal, tetapi tidak dihapus dari Supabase:\n- " + database.removed.join("\n- "));
    }
  } else {
    console.log("Database Supabase dilewati karena SUPABASE_URL tidak mengarah ke proyek SPIDER GORUT.");
  }
  if (evidence.copied.length) {
    console.log("PDF baru disalin ke bucket bukti:\n- " + evidence.copied.join("\n- "));
  }
  if (evidence.failed.length) {
    console.warn("Bukti berikut belum disalin, jadi alamat lamanya dipertahankan:\n- " + evidence.failed.join("\n- "));
  }
} finally {
  await browser.close();
}
