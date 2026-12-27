import Image from "next/image";
import Link from "next/link";

const links = [
  { title: "Dashboard", href: "/" },
  { title: "Ranking inovasi", href: "/ranking" },
  { title: "Insight dan visualisasi", href: "/insight" },
];

const credit = "underline underline-offset-2 hover:text-sea-foreground";

export function Footer({ period }: { period: string }) {
  return (
    <footer className="on-sea relative overflow-hidden bg-sea text-sea-foreground">
      <div aria-hidden="true" className="contours pointer-events-none absolute top-6 -right-40 aspect-[1893/523] w-[70rem] opacity-20" />
      <div className="container-page relative py-14">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <div className="flex gap-5">
            <Image src="/sites/gorut-spider/lambang.webp" alt="Lambang Kabupaten Gorontalo Utara" width={255} height={320} unoptimized className="h-24 w-auto" />
            <div>
              <p className="text-xl font-bold [font-stretch:112%]">SPIDER GORUT</p>
              <p className="mt-1 max-w-xs text-sea-muted">Sistem Inovasi Daerah, Pemerintah Kabupaten Gorontalo Utara</p>
            </div>
          </div>
          <nav aria-label="Navigasi kaki halaman">
            <ul className="space-y-2">
              {links.map(({ title, href }) => (
                <li key={href}><Link href={href} className="underline-offset-4 hover:underline">{title}</Link></li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="text-sm text-sea-muted">Periode penilaian</p>
            <p className="mt-1 text-xl font-bold tabular-nums">{period}</p>
          </div>
        </div>
        <p className="mt-12 max-w-3xl text-[13px] leading-relaxed text-sea-muted">
          Peta memakai data elevasi{" "}
          <a className={credit} href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>{" "}
          dan batas wilayah BPS melalui{" "}
          <a className={credit} href="https://www.geoboundaries.org/">geoBoundaries</a> (CC BY 3.0 IGO). Lokasi tempat dari{" "}
          <a className={credit} href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>. Ketinggian pada relief diperbesar agar terlihat.
        </p>
      </div>
    </footer>
  );
}
