import { LogOut, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { logout } from "@/app/auth/actions";
import { DataNotice } from "@/components/sites/gorut-spider/data-notice";
import { Button } from "@/components/ui/button";
import { getAccount } from "@/lib/auth";

// Explains missing access. Pages and actions check the role again before using data.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const account = await getAccount();
  if (!account) redirect("/auth");
  if (account.isAdmin === null) {
    return <DataNotice message="Peran akun tidak dapat diperiksa. Coba muat ulang halaman." />;
  }
  if (account.isAdmin) return <div className="container-page py-10">{children}</div>;

  return (
    <div className="mx-auto my-16 max-w-md px-4 text-center">
      <ShieldAlert className="mx-auto mb-3 size-10 text-warning" />
      <h1 className="mb-2 text-2xl">Akses Ditolak</h1>
      <p className="mb-4 text-sm text-muted-foreground">
        Akun ini ({account.email}) belum memiliki peran <strong>admin</strong>. Hubungi admin
        sistem untuk diberikan akses.
      </p>
      <div className="flex justify-center gap-2">
        <Button variant="outline" nativeButton={false} render={<Link href="/" />}
          className="h-9 rounded-md px-4 hover:bg-accent">
          Ke Dashboard
        </Button>
        <form action={logout}>
          <Button type="submit" className="h-9 rounded-md bg-destructive px-4 text-destructive-foreground hover:bg-destructive/90">
            <LogOut /> Logout
          </Button>
        </form>
      </div>
    </div>
  );
}
