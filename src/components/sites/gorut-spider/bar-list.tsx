import Link from "next/link";
import { cn } from "@/lib/utils";
import { tones, type Tone } from "./tones";

type Row = { id: number; name: string; value: number; tone?: Tone; href?: string; note?: string };

export function BarList({ label, rows, max, unit }: { label: string; rows: Row[]; max: number; unit: string }) {
  return (
    <ol aria-label={label} className="space-y-4">
      {rows.map(({ id, name, value, tone, href, note }) => (
        <li key={id} className="group relative">
          <div className="flex items-baseline justify-between gap-4">
            <span className="min-w-0">
              {href ? (
                <Link href={href} prefetch={false} className="font-semibold underline-offset-4 after:absolute after:inset-0 group-hover:underline">
                  {name}
                </Link>
              ) : <span className="font-semibold">{name}</span>}
              {note && <span className="ml-3 hidden text-sm text-muted-foreground md:inline">{note}</span>}
            </span>
            <span className="shrink-0 font-bold tabular-nums">
              {value}<span className="sr-only"> {unit}</span>
            </span>
          </div>
          <div aria-hidden="true" className="mt-1.5 h-3 bg-foreground/8">
            <div data-grow="x" className={cn("h-full origin-left", tone ? tones[tone].fill : "bg-primary")} style={{ width: `${(value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
