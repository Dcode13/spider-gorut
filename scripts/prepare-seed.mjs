import { readFile, writeFile } from "node:fs/promises";

const data = JSON.parse(await readFile(new URL("../src/data/spider.json", import.meta.url), "utf8"));

function insert(table, columns, records) {
  const literal = (value) => {
    if (Number.isFinite(value)) return String(value);
    if (typeof value !== "string") throw new TypeError("Nilai tidak valid di " + table);
    return "'" + value.replaceAll("'", "''") + "'";
  };
  if (!records.length) return "";
  const values = records.map((row) => "  (" + row.map(literal).join(", ") + ")");
  return `insert into public.${table} (${columns}) values\n${values.join(",\n")}\non conflict do nothing;`;
}

const sql = [
  "-- Data awal opsional. Gunakan untuk proyek SPIDER GORUT yang masih kosong.\n" +
  "-- URL bukti mengikuti src/data/spider.json. Berkas dan akun tidak disalin.",
  "set standard_conforming_strings = on;",
  insert("indikator", "indikator_id, nama, bobot",
    data.indicators.map((i) => [i.id, i.name, i.weight])),
  insert("inovasi", "inovasi_id, nama, opd, tahun",
    data.innovations.map((i) => [i.id, i.name, i.opd, i.year])),
  insert("nilai_inovasi", "inovasi_id, indikator_id, nilai, bukti, catatan",
    data.assessments.map((i) => [i.innovationId, i.indicatorId, i.value, i.evidence, i.note])),
];
await writeFile(new URL("../supabase/seed.sql", import.meta.url), sql.join("\n\n") + "\n");
