import "server-only";
import { getAccount, getAuthClient } from "./auth";

export type ActionResult = { ok: boolean; message: string };

export const fail = (message: string): ActionResult => ({ ok: false, message });
export const noAccess = fail("Sesi berakhir atau akun ini bukan admin. Muat ulang halaman, lalu login lagi.");

// Row policies in the database enforce the same rule for every write.
export async function adminClient() {
  const account = await getAccount();
  return account?.isAdmin ? getAuthClient() : null;
}

export type AdminClient = NonNullable<Awaited<ReturnType<typeof adminClient>>>;

export function validId(id: unknown): id is number {
  return Number.isInteger(id) && Number(id) > 0 && Number(id) <= 2147483647;
}

export function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
