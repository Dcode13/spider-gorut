import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { supabaseConfig } from "./supabase";

export type Account = {
  id: string;
  email: string;
  // Null means the role could not be read, which is not the same as "no access".
  isAdmin: boolean | null;
};

// The session lives in cookies that browser scripts cannot read.
export function createAuthClient(cookieMethods: CookieMethodsServer, requestHeaders: Headers) {
  const config = supabaseConfig();
  if (!config?.url || !config.key || config.key.startsWith("sb_secret_")) return null;
  return createServerClient(config.url, config.key, {
    cookies: cookieMethods,
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: requestHeaders.get("x-forwarded-proto")?.startsWith("https") ?? false,
    },
    global: {
      fetch: (input, init) => fetch(input, {
        ...init,
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }),
    },
  });
}

export async function getAuthClient() {
  const store = await cookies();
  return createAuthClient({
    getAll: () => store.getAll(),
    setAll: (values) => {
      try {
        values.forEach(({ name, value, options }) => store.set(name, value, options));
      } catch {
        // Pages cannot set cookies. src/proxy.ts has already refreshed the session.
      }
    },
  }, await headers());
}

// Shared by the layout and the page within one request.
export const getAccount = cache(async (): Promise<Account | null> => {
  const client = await getAuthClient();
  if (!client) return null;
  try {
    const { data } = await client.auth.getClaims();
    if (!data) return null;
    const { sub: id, email } = data.claims;
    const { data: role, error } = await client.from("user_roles")
      .select("role").eq("user_id", id).eq("role", "admin").maybeSingle();
    return { id, email: email ?? "", isAdmin: error ? null : Boolean(role) };
  } catch {
    console.error("Gagal memeriksa sesi login.");
    return null;
  }
});
