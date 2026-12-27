"use client";

import { LogOut, Save, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { logout } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const small = "h-8 rounded-md px-3 text-xs";
export const large = "h-9 gap-2 rounded-md px-4";
export const cell = "px-3 py-2 align-middle";
export const head = "h-11 px-3 text-left align-middle font-semibold";
export const row = "border-b transition-colors last:border-0 hover:bg-muted/50";

const tabs = [
  { title: "Indikator", href: "/admin" },
  { title: "Inovasi", href: "/admin/inovasi" },
];

export function AdminHeader({ title, email, children }: { title: string; email: string; children?: ReactNode }) {
  const path = usePathname();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">{title}</h1>
          <p className="text-sm text-muted-foreground">Login sebagai {email}</p>
        </div>
        <div className="flex gap-2">
          {children}
          <form action={logout}>
            <Button type="submit" variant="outline" className={cn(large, "hover:bg-accent")}><LogOut /> Logout</Button>
          </form>
        </div>
      </div>
      <nav aria-label="Menu admin" className="flex gap-6 border-b">
        {tabs.map(({ title, href }) => {
          const active = href === "/admin" ? path === href : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px border-b-3 py-2.5 font-medium transition-colors",
                active ? "border-primary" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {title}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export function ActionMessage({ result }: { result: { ok: boolean; message: string } | null }) {
  return (
    <p role="status" className={cn("text-sm empty:hidden", result?.ok ? "text-success" : "text-destructive")}>
      {result?.message}
    </p>
  );
}

export function TableCard({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="overflow-x-auto">
        <table aria-label={label} className={cn("w-full text-sm", className)}>{children}</table>
      </div>
    </div>
  );
}

export function SaveCancel({ onSave, onCancel, pending, disabled }: {
  onSave: () => void;
  onCancel: () => void;
  pending: boolean;
  disabled?: boolean;
}) {
  return (
    <>
      <Button aria-label="Simpan" onClick={onSave} disabled={pending || disabled} className={small}><Save /></Button>
      <Button aria-label="Batal" variant="ghost" onClick={onCancel} disabled={pending} className={small}><X /></Button>
    </>
  );
}
