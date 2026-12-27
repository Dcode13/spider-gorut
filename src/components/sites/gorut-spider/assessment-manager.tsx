"use client";

import { ArrowLeft, ExternalLink, FileText, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { saveAssessment, startEvidenceUpload } from "@/app/admin/inovasi/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminAction } from "@/hooks/use-admin-action";
import { cn } from "@/lib/utils";
import { ActionMessage, AdminHeader, cell, head, row, SaveCancel, small, TableCard } from "./admin-ui";

type Item = {
  indicatorId: number;
  name: string;
  weight: number;
  value: number;
  note: string;
  evidence: string;
  link: string;
  isFile: boolean;
};
type Draft = { indicatorId: number; value: number; note: string; evidence: string; file: File | null };

const maxBytes = 50 * 1024 * 1024;

async function checkPdf(file: File) {
  if (file.size > maxBytes) return "Ukuran PDF maksimal 50 MB.";
  const start = new TextDecoder("latin1").decode(await file.slice(0, 5).arrayBuffer());
  return start === "%PDF-" ? null : "Berkas bukti harus berupa PDF.";
}

function EvidenceLink({ item }: { item: Item }) {
  if (!item.evidence) return <span className="text-xs text-muted-foreground">—</span>;
  if (!/^https?:\/\//i.test(item.link)) return <span className="text-xs break-words">{item.link}</span>;
  return (
    <a href={item.link} target="_blank" rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
      {item.isFile ? <FileText className="size-3" /> : <ExternalLink className="size-3" />}
      {item.isFile ? "Lihat PDF" : "Buka tautan"}
    </a>
  );
}

export function AssessmentManager({ email, innovation, assessments }: {
  email: string;
  innovation: { id: number; name: string; opd: string; year: number };
  assessments: Item[];
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const { result, setResult, pending, run } = useAdminAction();
  const total = assessments.reduce((sum, item) => sum + item.value * item.weight, 0);

  function open({ indicatorId, value, note, evidence }: Item) {
    setResult(null);
    setDraft({ indicatorId, value, note, evidence, file: null });
  }

  function save(item: Item) {
    if (!draft) return;
    const { file, ...values } = draft;
    const replaced = item.isFile && (file || values.evidence !== item.evidence);
    if (replaced && !confirm("PDF bukti yang lama akan dihapus permanen. Lanjutkan?")) return;

    run(async () => {
      let evidence = values.evidence;
      if (file) {
        const problem = await checkPdf(file);
        if (problem) return { ok: false, message: problem };
        const upload = await startEvidenceUpload(innovation.id, item.indicatorId);
        if (!upload.ok) return upload;
        const response = await fetch(upload.url, {
          method: "PUT",
          headers: { "Content-Type": "application/pdf" },
          body: file,
        }).catch(() => null);
        if (!response?.ok) return { ok: false, message: "PDF gagal diunggah. Periksa koneksi, lalu coba lagi." };
        evidence = upload.path;
      }
      return saveAssessment({ ...values, innovationId: innovation.id, evidence });
    }, () => setDraft(null));
  }

  function editor(value: Draft, item: Item) {
    const keepsFile = item.isFile && value.evidence === item.evidence;
    const scores = [...new Set([0, 1, 2, 3, item.value])].sort();
    return (
      <tr key={item.indicatorId} className="border-b bg-accent/60 last:border-0">
        <td className={cn(cell, "text-muted-foreground tabular-nums")}>{item.indicatorId}</td>
        <td className={cell}>{item.name}</td>
        <td className={cn(cell, "text-center")}>{item.weight}</td>
        <td className={cell}>
          <select
            autoFocus
            aria-label="Nilai"
            value={value.value}
            onChange={(event) => setDraft({ ...value, value: Number(event.target.value) })}
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
          >
            {scores.map((score) => <option key={score} value={score}>{score}</option>)}
          </select>
        </td>
        <td className={cn(cell, "space-y-2")}>
          {keepsFile ? (
            <div className="flex items-center gap-2">
              <EvidenceLink item={item} />
              <Button aria-label="Hapus bukti" title="Hapus bukti" variant="ghost" disabled={pending}
                className="h-6 px-2 text-destructive hover:bg-accent hover:text-destructive"
                onClick={() => setDraft({ ...value, evidence: "" })}>
                <Trash2 className="size-3" />
              </Button>
            </div>
          ) : (
            <Input aria-label="Tautan atau keterangan bukti" placeholder="Tautan atau keterangan" maxLength={2000}
              value={value.evidence} disabled={Boolean(value.file)} className="h-8"
              onChange={(event) => setDraft({ ...value, evidence: event.target.value })} />
          )}
          <input
            type="file"
            accept="application/pdf,.pdf"
            aria-label="Unggah PDF bukti"
            disabled={pending}
            onChange={(event) => setDraft({ ...value, file: event.target.files?.[0] ?? null })}
            className="block w-full text-xs text-muted-foreground file:mr-2 file:rounded-md file:border file:border-solid file:border-input file:bg-transparent file:px-2 file:py-1 file:text-xs file:text-foreground"
          />
        </td>
        <td className={cell}>
          <Input aria-label="Catatan" placeholder="Catatan" maxLength={2000} value={value.note} className="h-8"
            onChange={(event) => setDraft({ ...value, note: event.target.value })} />
        </td>
        <td className={cn(cell, "space-x-1 text-right whitespace-nowrap")}>
          <SaveCancel onSave={() => save(item)} onCancel={() => setDraft(null)} pending={pending} />
        </td>
      </tr>
    );
  }

  return (
    <div className="space-y-6">
      <AdminHeader title="Nilai dan Bukti" email={email} />
      <div>
        <Link href="/admin/inovasi" className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" /> Semua inovasi
        </Link>
        <h2 className="mt-3 text-xl font-bold">{innovation.name}</h2>
        <p className="text-sm text-muted-foreground">
          {innovation.opd} · {innovation.year} · Total skor <strong className="text-foreground">{total}</strong> ·{" "}
          <Link href={`/innovation/${innovation.id}`} className="text-primary hover:underline">Lihat halaman publik</Link>
        </p>
      </div>
      <ActionMessage result={result} />
      <TableCard label="Nilai dan bukti per indikator" className="min-w-4xl">
        <thead className="border-b bg-muted">
          <tr>
            <th className={cn(head, "w-12")}>ID</th>
            <th className={head}>Indikator</th>
            <th className={cn(head, "w-16 text-center")}>Bobot</th>
            <th className={cn(head, "w-20")}>Nilai</th>
            <th className={cn(head, "w-64")}>Bukti</th>
            <th className={cn(head, "w-52")}>Catatan</th>
            <th className={cn(head, "w-28 text-right")}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {assessments.map((item) => draft?.indicatorId === item.indicatorId ? editor(draft, item) : (
            <tr key={item.indicatorId} className={row}>
              <td className={cn(cell, "text-muted-foreground tabular-nums")}>{item.indicatorId}</td>
              <td className={cn(cell, "font-medium")}>{item.name}</td>
              <td className={cn(cell, "text-center text-muted-foreground")}>{item.weight}</td>
              <td className={cn(cell, "tabular-nums", !item.value && "text-destructive")}>{item.value}</td>
              <td className={cn(cell, "max-w-64")}><EvidenceLink item={item} /></td>
              <td className={cn(cell, "max-w-52 text-xs break-words text-muted-foreground")}>{item.note || "—"}</td>
              <td className={cn(cell, "text-right")}>
                <Button aria-label={`Ubah ${item.name}`} title="Ubah" variant="ghost" disabled={pending}
                  className={cn(small, "hover:bg-accent")} onClick={() => open(item)}>
                  <Pencil />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </TableCard>
      <div className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
        <strong>Catatan:</strong> Nilai 0 sampai 3 dikalikan bobot indikator. PDF bukti dapat dibuka siapa pun yang
        memiliki tautannya, jadi jangan unggah dokumen rahasia. Ukuran maksimal 50 MB.
      </div>
    </div>
  );
}
