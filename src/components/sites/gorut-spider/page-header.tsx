import type { ReactNode } from "react";
import { Motion } from "./motion";

// The dark band that opens every page below the home page.
export function PageHeader({ before, children }: { before?: ReactNode; children: ReactNode }) {
  return (
    <Motion className="on-sea relative overflow-hidden bg-sea text-sea-foreground">
      <div aria-hidden="true" data-drift className="contours pointer-events-none absolute top-1/2 -right-24 aspect-[1893/523] w-[62rem] -translate-y-1/2 opacity-25" />
      <div className="container-page relative py-10 md:py-14">
        {before}
        {children}
      </div>
    </Motion>
  );
}
