import "server-only";
import { createClient } from "@supabase/supabase-js";
import { evidenceLink } from "./evidence";

type Indicator = { indikator_id: number; nama: string; bobot: number };
type Entry = { inovasi_id: number; nama: string; opd: string; tahun: number };
type Assessment = {
  inovasi_id: number;
  indikator_id: number;
  nilai: number;
  bukti: string;
  catatan: string;
};

type Page<T> = {
  data: T[] | null;
  error: { code: string } | null;
  count: number | null;
};

export function supabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.SUPABASE_ANON_KEY?.trim();
  if (!url && !key) return null;
  return { url, key };
}

// Every range is inclusive. Use the returned count even if the project's row
// limit is lower than the requested page size.
async function readPages<T>(query: (from: number, to: number) => PromiseLike<Page<T>>) {
  const rows: T[] = [];
  while (true) {
    const { data, count, error } = await query(rows.length, rows.length + 499);
    if (error || !data || count === null) {
      throw new Error(error?.code || "INVALID_RESPONSE");
    }
    rows.push(...data);
    if (rows.length === count) return rows;
    if (!data.length || rows.length > count) throw new Error("INCOMPLETE_RESPONSE");
  }
}

export async function readSupabase(url: string, key: string) {
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => fetch(input, {
        ...init,
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }),
    },
  });

  const [indicators, innovations, assessments] = await Promise.all([
    readPages<Indicator>((from, to) => db.from("indikator")
      .select("indikator_id,nama,bobot", { count: "exact" })
      .order("indikator_id").range(from, to)),
    readPages<Entry>((from, to) => db.from("inovasi")
      .select("inovasi_id,nama,opd,tahun", { count: "exact" })
      .order("inovasi_id").range(from, to)),
    readPages<Assessment>((from, to) => db.from("nilai_inovasi")
      .select("inovasi_id,indikator_id,nilai,bukti,catatan", { count: "exact" })
      .order("inovasi_id").order("indikator_id").range(from, to)),
  ]);

  return {
    indicators: indicators.map((i) => ({ id: i.indikator_id, name: i.nama, weight: Number(i.bobot) })),
    innovations: innovations.map((i) => ({ id: i.inovasi_id, name: i.nama, opd: i.opd, year: i.tahun })),
    assessments: assessments.map((a) => ({
      innovationId: a.inovasi_id,
      indicatorId: a.indikator_id,
      value: Number(a.nilai),
      evidence: evidenceLink(db, a.bukti),
      note: a.catatan,
    })),
    updatedAt: new Date().toISOString(),
    // The supplied schema has no separate flag for this dashboard metric.
    criticalCount: null,
  };
}
