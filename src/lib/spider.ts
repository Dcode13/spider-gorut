import "server-only";
import { connection } from "next/server";
import snapshot from "@/data/spider.json";
import { readSupabase, supabaseConfig } from "./supabase";

const categories = [
  { min: 75, status: "Sangat Inovatif", tone: "success", priority: "Prioritas 3" },
  { min: 50, status: "Inovatif", tone: "warning", priority: "Prioritas 2" },
  { min: 0, status: "Kurang Inovatif", tone: "destructive", priority: "Prioritas 1" },
] as const;

type RawData = Pick<typeof snapshot, "indicators" | "innovations" | "assessments" | "updatedAt"> & {
  criticalCount: number | null;
};

function summarizeData(data: RawData) {
  // The published ranking uses three points per unit of weight (111 in this period).
  const maxScore = 3 * data.indicators.reduce((sum, item) => sum + item.weight, 0);
  const assessments = new Map(
    data.assessments.map((item) => [`${item.innovationId}/${item.indicatorId}`, item]),
  );

  function summarize(innovation: (typeof data.innovations)[number]) {
    const indicators = data.indicators.map((indicator) => {
      const assessment = assessments.get(`${innovation.id}/${indicator.id}`);
      const value = assessment?.value ?? 0;
      return {
        ...indicator,
        value,
        score: value * indicator.weight,
        evidence: assessment?.evidence ?? "",
        note: assessment?.note ?? "",
      };
    });
    const total = indicators.reduce((sum, item) => sum + item.score, 0);
    const percentage = maxScore > 0 ? Math.round((total / maxScore) * 1000) / 10 : 0;
    const missing = indicators.filter((item) => !item.value).length;
    const { status, tone, priority } =
      categories.find((category) => percentage >= category.min) ?? categories[2];

    return {
      ...innovation,
      indicators,
      total,
      percentage,
      status,
      tone,
      priority,
      progress: Math.round((1 - missing / indicators.length) * 100),
      warning: missing ? `${missing} indikator belum terisi` : "Lengkap",
    };
  }

  const ranking = data.innovations
    .map(summarize)
    .sort((a, b) => b.total - a.total)
    .map((item, index) => ({ ...item, rank: index + 1 }));

  const weakest = data.indicators
    .map(({ id, name }, index) => ({
      id,
      name,
      missing: ranking.filter((item) => !item.indicators[index].value).length,
    }))
    .sort((a, b) => b.missing - a.missing);

  return { ranking, weakest, maxScore, updatedAt: data.updatedAt, criticalCount: data.criticalCount };
}

export type SpiderData = ReturnType<typeof summarizeData>;
export type Innovation = SpiderData["ranking"][number];

export function dashboardPeriod() {
  return supabaseConfig() ? process.env.SPIDER_PERIOD?.trim() || "—" : snapshot.period;
}

export async function getSpiderData(): Promise<SpiderData | { message: string }> {
  await connection();
  const config = supabaseConfig();
  if (!config) return summarizeData(snapshot);
  if (!config.url || !config.key || config.key.startsWith("sb_secret_")) {
    return { message: "Konfigurasi Supabase belum lengkap. Periksa Project URL dan publishable key." };
  }

  try {
    const data = await readSupabase(config.url, config.key);
    if (!data.indicators.length || !data.innovations.length) {
      return { message: "Supabase terhubung. Data indikator dan inovasi belum lengkap." };
    }
    return summarizeData(data);
  } catch (error) {
    // Keep request details and configuration values out of browser responses.
    const code = error instanceof Error ? error.message : "";
    console.error("Gagal membaca Supabase.", /^[A-Z0-9_]{4,32}$/.test(code) ? code : "Periksa koneksi.");
    return { message: "Data Supabase tidak dapat dimuat. Periksa koneksi, migrasi tabel, dan izin baca." };
  }
}

// Lists do not need the evidence of every indicator in the browser.
export function withoutIndicators(ranking: Innovation[]) {
  return ranking.map(({ id, rank, name, opd, year, total, percentage, status, tone, priority, progress, warning }) =>
    ({ id, rank, name, opd, year, total, percentage, status, tone, priority, progress, warning }));
}
