import { Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import type { SpiderData } from "@/lib/spider";
import { Motion } from "./motion";
import { Relief } from "./relief";

export function Hero({ data: { ranking, updatedAt } }: { data: SpiderData }) {
  const date = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long", timeZone: "Asia/Makassar",
  }).format(new Date(updatedAt));

  return (
    <div className="on-sea relative h-[39rem] md:h-[clamp(42rem,calc(100svh-6rem),54rem)] bg-sea text-sea-foreground">
      <Relief />
      <Motion className="container-page pointer-events-none relative pt-10 md:pt-14">
        <h1 data-title className="motion-hold max-w-[15ch] text-4xl leading-[1.04] sm:text-5xl lg:text-6xl">
          {ranking.length} inovasi daerah Gorontalo Utara
        </h1>
        <p data-rise className="motion-hold mt-4 max-w-md text-base text-sea-foreground md:text-lg">
          Pantau skor, kelengkapan bukti, dan peringkat inovasi setiap perangkat daerah.
        </p>
        <Form action="/ranking" role="search" data-rise className="motion-hold pointer-events-auto mt-6 flex max-w-lg rounded-lg bg-background p-1.5 text-foreground shadow-raised">
          <label className="flex min-w-0 flex-1 items-center gap-2 pl-2.5">
            <Search aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
            <span className="sr-only">Cari inovasi</span>
            <input name="q" type="search" placeholder="Nama inovasi atau OPD" className="h-11 w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground" />
          </label>
          <button type="submit" className="h-11 rounded-md bg-gold px-5 font-semibold text-gold-foreground transition-colors hover:bg-gold/85">
            Cari
          </button>
        </Form>
        <p data-rise className="motion-hold pointer-events-auto mt-4 text-sm">
          <Link href="/ranking" className="font-semibold underline decoration-gold decoration-2 underline-offset-4">Lihat semua peringkat</Link>
          <time dateTime={updatedAt} className="ml-4 text-sea-muted">Data {date}</time>
        </p>
      </Motion>
    </div>
  );
}
