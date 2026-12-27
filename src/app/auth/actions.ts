"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAuthClient } from "@/lib/auth";

export type LoginState = { email: string; message: string };

const messages: Record<string, string> = {
  invalid_credentials: "Email atau password salah.",
  email_not_confirmed: "Email akun ini belum dikonfirmasi.",
  user_banned: "Akun ini dinonaktifkan.",
  over_request_rate_limit: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
};

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { email, message: "Isi email dan password." };

  const client = await getAuthClient();
  if (!client) return { email, message: "Login memerlukan koneksi Supabase. Periksa berkas .env." };
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    return { email, message: messages[error.code ?? ""] ?? "Login gagal. Coba lagi." };
  }
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function logout() {
  const client = await getAuthClient();
  // Other devices that use the same account stay logged in.
  await client?.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/auth");
}
