import { cn } from "@/lib/utils";
import { tones, type Tone } from "./tones";

export function StatusLabel({ tone, children }: { tone: Tone; children: string }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className={cn("size-2.5 rounded-[2px]", tones[tone].fill)} />
      {children}
    </span>
  );
}
