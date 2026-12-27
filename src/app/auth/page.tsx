import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/sites/gorut-spider/login-form";
import { getAccount } from "@/lib/auth";

export const metadata: Metadata = { title: "Login Admin — SPIDER GORUT" };

export default async function AuthPage() {
  if (await getAccount()) redirect("/admin");

  return (
    <div className="grid min-h-[calc(100svh-5rem)] lg:grid-cols-[1.2fr_1fr]">
      <figure className="relative min-h-56 bg-sea">
        <Image src="/sites/gorut-spider/saronde.webp" alt="Pantai pasir putih dan laut biru kehijauan di Pulau Saronde" fill priority sizes="(min-width: 64rem) 55vw, 100vw" className="object-cover" />
        <figcaption className="absolute bottom-0 left-0 bg-background px-3 py-1.5 text-xs text-muted-foreground">
          Pulau Saronde, foto{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Pantai_Pulau_Saronde.jpg" className="underline underline-offset-2">Ridwan Djafar</a>,{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" className="underline underline-offset-2">CC BY-SA 4.0</a>
        </figcaption>
      </figure>
      <div className="flex items-center px-4 py-14 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-3xl">Login Admin</h1>
          <p className="mt-2 mb-8 text-muted-foreground">Masuk untuk mengelola indikator, inovasi, nilai, dan bukti.</p>
          <LoginForm />
          <p className="mt-8 text-sm text-muted-foreground">
            Belum punya akun? Hubungi admin untuk dibuatkan akun.
          </p>
          <Link href="/" className="mt-3 inline-block text-sm font-semibold text-primary underline underline-offset-4">
            Kembali ke dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
