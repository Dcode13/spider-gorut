"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const destinations = [
  { title: "Dashboard", href: "/" },
  { title: "Ranking", href: "/ranking" },
  { title: "Insight", href: "/insight" },
];

type NavAccount = { isAdmin: boolean | null } | null;

export function Navigation({ account }: { account: NavAccount }) {
  const path = usePathname();
  const links = [...destinations, account
    ? { title: account.isAdmin ? "Admin" : "Akun", href: "/admin" }
    : { title: "Login", href: "/auth" }];

  return (
    // On phones only the row of links stays in view while scrolling.
    <header className="sticky -top-16 z-40 border-b bg-background md:top-0">
      <div className="container-page md:flex md:h-20 md:items-center md:justify-between">
        <Link href="/" className="flex h-16 items-center gap-3 md:h-auto">
          <Image src="/sites/gorut-spider/lambang.webp" alt="" width={255} height={320} priority unoptimized className="h-11 w-auto md:h-13" />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight [font-stretch:115%]">SPIDER GORUT</span>
            <span className="block text-[13px] text-muted-foreground">Pemerintah Kabupaten Gorontalo Utara</span>
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="-mx-2 flex md:mx-0 md:h-full md:gap-2">
          {links.map(({ title, href }) => {
            const active = path === href || (href === "/admin" && path.startsWith("/admin/"));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center px-2.5 text-[15px] font-medium transition-colors md:h-full md:px-4",
                  "after:absolute after:inset-x-2.5 after:bottom-0 after:h-1 after:origin-left after:bg-primary after:transition-transform after:duration-300 md:after:inset-x-4",
                  active
                    ? "text-foreground after:scale-x-100"
                    : "text-muted-foreground after:scale-x-0 hover:text-foreground hover:after:scale-x-100",
                )}
              >
                {title}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
