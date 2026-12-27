import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Uses the Supabase CLI login on this computer. No admin key is stored in the project.
async function query(project, sql, flag) {
  const folder = await mkdtemp(join(tmpdir(), "spider-sync-"));
  try {
    const file = join(folder, "query.sql");
    await writeFile(file, sql);
    const { stdout } = await run("npx", ["--yes", "supabase@3", "db", "query",
      "--remote=" + project, flag, "--output", "json", "--file", file],
    { timeout: 60000, maxBuffer: 32 * 1024 * 1024 });
    const result = JSON.parse(stdout);
    return Array.isArray(result) ? result : result.rows;
  } catch (error) {
    throw new Error("Database Supabase tidak dapat diakses. Jalankan `npx supabase@3 login`, lalu coba lagi.\n" +
      (error.stderr || error.message));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

// Same shape as the tables. Files in the project's own bucket are stored by path.
function toTables(data, bucketUrl) {
  return {
    indikator: new Map(data.indicators.map((i) => [String(i.id), [i.name, i.weight]])),
    inovasi: new Map(data.innovations.map((i) => [String(i.id), [i.name, i.opd, i.year]])),
    nilai_inovasi: new Map(data.assessments.map((a) => [a.innovationId + "/" + a.indicatorId, [
      a.value, a.evidence.startsWith(bucketUrl) ? a.evidence.slice(bucketUrl.length) : a.evidence, a.note,
    ]])),
  };
}

/**
 * Writes only the rows that changed at the source since the previous snapshot.
 * Rows that were also edited in Supabase are kept and reported. Nothing is deleted.
 */
export async function updateDatabase({ project, bucketUrl, previous, next }) {
  const [{ data }] = await query(project, `select json_build_object(
    'indikator', (select coalesce(json_agg(json_build_array(indikator_id::text, json_build_array(nama, bobot))), '[]') from public.indikator),
    'inovasi', (select coalesce(json_agg(json_build_array(inovasi_id::text, json_build_array(nama, opd, tahun))), '[]') from public.inovasi),
    'nilai_inovasi', (select coalesce(json_agg(json_build_array(inovasi_id || '/' || indikator_id, json_build_array(nilai, bukti, catatan))), '[]') from public.nilai_inovasi)
  ) as data`, "--read-only");

  const before = toTables(previous, bucketUrl);
  const source = toTables(next, bucketUrl);
  const changes = { indikator: [], inovasi: [], nilai_inovasi: [] };
  const kept = [];
  const removed = [];

  for (const table of Object.keys(changes)) {
    const current = new Map(data[table]);
    // The snapshot leaves out empty assessments, so a missing one equals an empty one.
    const empty = table === "nilai_inovasi" ? [0, "", ""] : undefined;
    for (const id of new Set([...before[table].keys(), ...source[table].keys()])) {
      const [was, now, stored] = [before, source].map((t) => t[table].get(id) ?? empty)
        .concat([current.get(id) ?? empty]);
      if (same(was, now) || same(now, stored)) continue;
      if (table === "nilai_inovasi") {
        // Keep the scores of an innovation or indicator that was removed at the source.
        const [innovation, indicator] = id.split("/");
        if (!source.inovasi.has(innovation) || !source.indikator.has(indicator)) continue;
      }
      if (!now) removed.push(table + " " + id);
      else if (!same(was, stored)) kept.push(table + " " + id);
      else changes[table].push([...id.split("/").map(Number), ...now]);
    }
    if (table === "nilai_inovasi") continue;
    // Assessments can only be written if both parents exist.
    const known = new Set([...current.keys(), ...changes[table].map(([id]) => String(id))]);
    data[table] = known;
  }
  changes.nilai_inovasi = changes.nilai_inovasi.filter(([innovation, indicator]) => {
    const valid = data.inovasi.has(String(innovation)) && data.indikator.has(String(indicator));
    if (!valid) kept.push(`nilai_inovasi ${innovation}/${indicator}`);
    return valid;
  });

  const written = Object.values(changes).flat().length;
  if (written) {
    const json = "'" + JSON.stringify(changes).replaceAll("'", "''") + "'::jsonb";
    // One statement, so either every change is saved or none.
    await query(project, `with input as (select ${json} as j),
a as (
  insert into public.indikator (indikator_id, nama, bobot)
  select (r->>0)::int, r->>1, (r->>2)::numeric from input, jsonb_array_elements(j->'indikator') r
  on conflict (indikator_id) do update set nama = excluded.nama, bobot = excluded.bobot
  returning 1),
b as (
  insert into public.inovasi (inovasi_id, nama, opd, tahun)
  select (r->>0)::int, r->>1, r->>2, (r->>3)::int from input, jsonb_array_elements(j->'inovasi') r
  on conflict (inovasi_id) do update set nama = excluded.nama, opd = excluded.opd, tahun = excluded.tahun
  returning 1),
c as (
  insert into public.nilai_inovasi (inovasi_id, indikator_id, nilai, bukti, catatan)
  select (r->>0)::int, (r->>1)::int, (r->>2)::numeric, r->>3, r->>4
  from input, jsonb_array_elements(j->'nilai_inovasi') r
  on conflict (inovasi_id, indikator_id) do update
    set nilai = excluded.nilai, bukti = excluded.bukti, catatan = excluded.catatan
  returning 1)
select (select count(*) from a) + (select count(*) from b) + (select count(*) from c) as written`, "--yes");
  }
  return { written, kept, removed };
}
