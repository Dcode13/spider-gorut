"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { createIndicator, deleteIndicator, updateIndicator, type IndicatorInput } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminAction } from "@/hooks/use-admin-action";
import { cn } from "@/lib/utils";
import { ActionMessage, AdminHeader, cell, head, large, row, SaveCancel, small, TableCard } from "./admin-ui";

// Numbers stay text while typing, so a field can be empty or half finished.
type Draft = { isNew: boolean; id: string; name: string; weight: string };

export function IndicatorManager({ email, indicators }: { email: string; indicators: IndicatorInput[] }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const { result, setResult, pending, run } = useAdminAction();
  // Lower IDs are left to the source site, so npm run sync:data cannot mix up two indicators.
  const nextId = Math.max(1000, ...indicators.map((item) => item.id)) + 1;

  function save() {
    if (!draft) return;
    const input = {
      id: Number(draft.id),
      name: draft.name,
      weight: draft.weight.trim() ? Number(draft.weight) : NaN,
    };
    if (Number.isNaN(input.weight)) return setResult({ ok: false, message: "Isi bobot dengan angka." });
    run(() => (draft.isNew ? createIndicator(input) : updateIndicator(input)), () => setDraft(null));
  }

  function remove({ id, name }: IndicatorInput) {
    if (!confirm(`Hapus indikator #${id} (${name})? Semua nilai dan berkas bukti terkait juga akan terhapus permanen.`)) return;
    run(() => deleteIndicator(id), () => setDraft(null));
  }

  function open(next: Draft) {
    setResult(null);
    setDraft(next);
  }

  function editor(value: Draft) {
    const field = (key: "id" | "name" | "weight", label: string) => ({
      "aria-label": label,
      value: value[key],
      className: "h-8",
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => setDraft({ ...value, [key]: event.target.value }),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === "Enter" && !pending) save();
        if (event.key === "Escape" && !pending) setDraft(null);
      },
    });
    return (
      <tr key={value.isNew ? "new" : value.id} className={cn("border-b last:border-0", value.isNew && "bg-accent/60")}>
        <td className={cn(cell, "text-muted-foreground tabular-nums")}>
          {value.isNew ? <Input type="number" min={1} {...field("id", "ID indikator")} /> : value.id}
        </td>
        <td className={cell}>
          <Input autoFocus maxLength={200} placeholder="Nama indikator" {...field("name", "Nama indikator")} />
        </td>
        <td className={cell}><Input type="number" min={0} step={0.5} {...field("weight", "Bobot")} /></td>
        <td className={cn(cell, "space-x-1 text-right whitespace-nowrap")}>
          <SaveCancel onSave={save} onCancel={() => setDraft(null)} pending={pending} disabled={!value.name.trim()} />
        </td>
      </tr>
    );
  }

  return (
    <div className="space-y-6">
      <AdminHeader title="Kelola Indikator" email={email}>
        <Button
          className={large}
          disabled={pending}
          onClick={() => open({ isNew: true, id: String(nextId), name: "", weight: "1" })}
        >
          <Plus /> Tambah Indikator
        </Button>
      </AdminHeader>
      <ActionMessage result={result} />

      <TableCard label="Daftar indikator" className="min-w-lg">
        <thead className="border-b bg-muted">
          <tr>
            <th className={cn(head, "w-20")}>ID</th>
            <th className={head}>Nama Indikator</th>
            <th className={cn(head, "w-24")}>Bobot</th>
            <th className={cn(head, "w-40 text-right")}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {draft?.isNew && editor(draft)}
          {indicators.map((item) => draft && !draft.isNew && draft.id === String(item.id) ? editor(draft) : (
            <tr key={item.id} className={row}>
              <td className={cn(cell, "text-muted-foreground tabular-nums")}>{item.id}</td>
              <td className={cell}>{item.name}</td>
              <td className={cell}>{item.weight}</td>
              <td className={cn(cell, "space-x-1 text-right whitespace-nowrap")}>
                <Button
                  aria-label={`Ubah ${item.name}`}
                  variant="ghost"
                  disabled={pending}
                  className={cn(small, "hover:bg-accent")}
                  onClick={() => open({ isNew: false, id: String(item.id), name: item.name, weight: String(item.weight) })}
                >
                  <Pencil />
                </Button>
                <Button
                  aria-label={`Hapus ${item.name}`}
                  variant="ghost"
                  disabled={pending}
                  className={cn(small, "text-destructive hover:bg-accent hover:text-destructive")}
                  onClick={() => remove(item)}
                >
                  <Trash2 />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </TableCard>

      <div className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
        <strong>Catatan:</strong> Mengubah bobot atau menghapus indikator akan mempengaruhi perhitungan skor
        di seluruh dashboard. Halaman akan menggunakan data terbaru otomatis.
      </div>
    </div>
  );
}
