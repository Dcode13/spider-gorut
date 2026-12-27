import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { connection } from "next/server";
import { Footer } from "@/components/sites/gorut-spider/footer";
import { Navigation } from "@/components/sites/gorut-spider/navigation";
import { getAccount } from "@/lib/auth";
import { dashboardPeriod } from "@/lib/spider";
import "./globals.css";

const archivo = localFont({
  src: "./fonts/archivo.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

export const metadata: Metadata = {
  title: "SPIDER GORUT — Dashboard Inovasi Daerah",
  description: "Dashboard inovasi daerah Gorontalo Utara, ranking, status, prioritas, dan indikator terlemah.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const account = await getAccount();
  return (
    <html lang="id" className={archivo.variable}>
      <body className="flex min-h-screen flex-col">
        <a href="#konten" className="sr-only z-50 rounded-md bg-gold px-4 py-2 font-semibold text-gold-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
          Langsung ke isi
        </a>
        <Navigation account={account && { isAdmin: account.isAdmin }} />
        <main id="konten" className="flex-1">{children}</main>
        <Footer period={dashboardPeriod()} />
      </body>
    </html>
  );
}
