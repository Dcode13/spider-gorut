import { NextResponse, type NextRequest } from "next/server";
import { createAuthClient } from "@/lib/auth";

// Keeps the login session fresh. Access is checked in the pages, actions and database.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!request.cookies.getAll().some(({ name }) => name.startsWith("sb-"))) return response;

  const client = createAuthClient({
    getAll: () => request.cookies.getAll(),
    setAll: (values, headers) => {
      values.forEach(({ name, value }) => request.cookies.set(name, value));
      response = NextResponse.next({ request });
      values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
    },
  }, request.headers);

  try {
    await client?.auth.getClaims();
  } catch {
    // Public pages must stay available when the login service is not.
    console.error("Gagal memperbarui sesi login.");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg).*)"],
};
