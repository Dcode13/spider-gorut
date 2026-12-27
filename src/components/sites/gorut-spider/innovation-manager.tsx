"use client";

import { ClipboardList, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { createInnovation, deleteInnovation, updateInnovation } from "@/app/admin/inovasi/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminAction } from "@/hooks/use-admin-action";
import { cn } from "@/lib/utils";
import { ActionMessage, AdminHeader, cell, head, large, row, SaveCancel, small, TableCard } from "./admin-ui";

type Item = { id: number; name: string; opd: string; year: number; total: number; progress: number };
// A draft without an ID is a new innovation. The server picks its ID.
type Draft = { id: number | null; name: string; opd: string; year: string };

export function InnovationManager({ email, innovations }: { email: string; innovations: Item[] }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [search, setSearch] = useState("");
  const { result, setResult, pending, run } = useAdminAction();
  const term = search.trim().toLowerCase();
  const visible = innovations.filter((i) => `${i.id} ${i.name} ${i.opd}`.toLowerCase().includes(term));
  const units = [...new Set(innovations.map((i) => i.opd))].sort();

  function open(next: Draft) {
    setResult(null);
    setDraft(next);
  }

  function save() {
    if (!draft) return;
    const { id } = draft;
    const input = { name: draft.name, opd: draft.opd, year: Number(draft.year) };
    run(() => (id === null ? createInnovation(input) : updateInnovation(id, input)), () => setDraft(null));
  }

  function remove({ id, name }: Item) {
    if (!confirm(`Hapus inovasi #${id} (${name})? Semua nilai dan berkas buktinya juga akan terhapus permanen.`)) return;
    run(() => deleteInnovation(id), () => setDraft(null));
  }

  function editor(value: Draft) {
    const field = (key: "name" | "opd" | "year", label: string) => ({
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
      <tr key={value.id ?? "new"} className={cn("border-b last:border-0", value.id === null && "bg-accent/60")}>
        <td className={cn(cell, "text-muted-foreground tabular-nums")}>{value.id ?? "Baru"}</td>
        <td className={cell}><Input autoFocus maxLength={200} placeholder="Nama inovasi" {...field("name", "Nama inovasi")} /></td>
        <td className={cell}><Input list="opd" maxLength={200} placeholder="OPD pengusul" {...field("opd", "OPD")} /></td>
        <td className={cell}><Input type="number" min={2000} max={2100} {...field("year", "Tahun")} /></td>
        <td className={cell} colSpan={2} />
        <td className={cn(cell, "space-x-1 text-right whitespace-nowrap")}>
          <SaveCancel onSave={save} onCancel={() => setDraft(null)} pending={pending}
            disabled={!value.name.trim() || !value.opd.trim()} />
        </td>
      </tr>
    );
  }

  return (
    <div className="space-y-6">
      <AdminHeader title="Kelola Inovasi" email={email}>
        <Button
          className={large}
          disabled={pending}
          onClick={() => open({
            id: null, name: "", opd: "", year: String(innovations.at(-1)?.year ?? new Date().getFullYear()),
          })}
        >
          <Plus /> Tambah Inovasi
        </Button>
      </AdminHeader>
      <Input type="search" aria-label="Cari inovasi" placeholder="Cari nama, OPD, atau ID" value={search}
        onChange={(event) => setSearch(event.target.value)} className="max-w-sm" />
      <ActionMessage result={result} />
      <datalist id="opd">{units.map((unit) => <option key={unit} value={unit} />)}</datalist>

      <TableCard label="Daftar inovasi" className="min-w-3xl">
        <thead className="border-b bg-muted">
          <tr>
            <th className={cn(head, "w-16")}>ID</th>
            <th className={head}>Nama Inovasi</th>
            <th className={head}>OPD</th>
            <th className={cn(head, "w-24")}>Tahun</th>
            <th className={cn(head, "w-16 text-right")}>Skor</th>
            <th className={cn(head, "w-20 text-right")}>Terisi</th>
            <th className={cn(head, "w-44 text-right")}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {draft?.id === null && editor(draft)}
          {visible.map((item) => draft?.id === item.id ? editor(draft) : (
            <tr key={item.id} className={row}>
              <td className={cn(cell, "text-muted-foreground tabular-nums")}>{item.id}</td>
              <td className={cn(cell, "font-medium")}>{item.name}</td>
              <td className={cn(cell, "text-muted-foreground")}>{item.opd}</td>
              <td className={cell}>{item.year}</td>
              <td className={cn(cell, "text-right tabular-nums")}>{item.total}</td>
              <td className={cn(cell, "text-right tabular-nums")}>{item.progress}%</td>
              <td className={cn(cell, "space-x-1 text-right whitespace-nowrap")}>
                <Button aria-label={`Nilai dan bukti ${item.name}`} title="Nilai dan bukti" variant="ghost"
                  nativeButton={false} render={<Link href={`/admin/inovasi/${item.id}`} prefetch={false} />}
                  className={cn(small, "text-primary hover:bg-accent hover:text-primary")}>
                  <ClipboardList />
                </Button>
                <Button aria-label={`Ubah ${item.name}`} title="Ubah" variant="ghost" disabled={pending}
                  className={cn(small, "hover:bg-accent")}
                  onClick={() => open({ id: item.id, name: item.name, opd: item.opd, year: String(item.year) })}>
                  <Pencil />
                </Button>
                <Button aria-label={`Hapus ${item.name}`} title="Hapus" variant="ghost" disabled={pending}
                  className={cn(small, "text-destructive hover:bg-accent hover:text-destructive")}
                  onClick={() => remove(item)}>
                  <Trash2 />
                </Button>
              </td>
            </tr>
          ))}
          {!visible.length && (
            <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">Tidak ada inovasi yang cocok.</td></tr>
          )}
        </tbody>
      </TableCard>
    </div>
  );
}
