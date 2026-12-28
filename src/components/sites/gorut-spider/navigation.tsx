"use client";

import { ChartNoAxesColumn, ChevronRight, LayoutDashboard, LogIn, Menu, Trophy, UserRound, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const destinations = [
  { title: "Dashboard", href: "/", icon: LayoutDashboard },
  { title: "Ranking", href: "/ranking", icon: Trophy },
  { title: "Insight", href: "/insight", icon: ChartNoAxesColumn },
];

type NavAccount = { isAdmin: boolean | null } | null;

export function Navigation({ account }: { account: NavAccount }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const links = [...destinations, account
    ? { title: account.isAdmin ? "Admin" : "Akun", href: "/admin", icon: UserRound }
    : { title: "Login", href: "/auth", icon: LogIn }];

  useEffect(() => {
    if (!open) return;
    const events = new AbortController();
    const { signal } = events;
    const close = () => setOpen(false);
    const closeOutside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", closeOutside, { signal });
    document.addEventListener("focusin", closeOutside, { signal });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        close();
        toggle.current?.focus();
      }
    }, { signal });
    window.matchMedia("(min-width: 48rem)").addEventListener("change", close, { signal });
    window.addEventListener("popstate", close, { signal });
    return () => events.abort();
  }, [open]);

  return (
    <header ref={header} className="sticky top-0 z-40 border-b bg-background">
      <div className="container-page flex items-center justify-between gap-x-2 [@media(scripting:none)]:max-md:flex-wrap md:h-20">
        <Link href="/" onNavigate={() => setOpen(false)} className="flex h-16 items-center gap-2 sm:gap-3">
          <Image src="/sites/gorut-spider/lambang.webp" alt="" width={255} height={320} priority unoptimized className="h-11 w-auto md:h-13" />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight [font-stretch:115%]">SPIDER GORUT</span>
            <span className="block text-[clamp(10.5px,3.3vw,13px)] text-muted-foreground">Pemerintah Kabupaten Gorontalo Utara</span>
          </span>
        </Link>
        <button
          ref={toggle}
          type="button"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen(!open)}
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-primary transition-colors aria-expanded:bg-primary aria-expanded:text-white md:hidden [@media(scripting:none)]:hidden"
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <nav
          id="main-navigation"
          aria-label="Navigasi utama"
          className={cn(
            "md:flex md:h-full md:gap-2",
            open ? [
              "max-md:absolute max-md:inset-x-0 max-md:top-full max-md:max-h-[calc(100dvh-4rem)] max-md:overflow-y-auto",
              "max-md:rounded-b-2xl max-md:border-t max-md:bg-background max-md:px-4 max-md:py-3 max-md:shadow-raised",
              "motion-safe:max-md:animate-in motion-safe:max-md:fade-in motion-safe:max-md:slide-in-from-top-2",
            ] : "hidden max-md:w-full max-md:justify-between [@media(scripting:none)]:flex",
          )}
        >
          {links.map(({ title, href, icon: Icon }) => {
            const active = path === href || (href === "/admin" && path.startsWith("/admin/"));
            return (
              <Link
                key={href}
                href={href}
                onNavigate={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-12 items-center gap-3 rounded-lg px-3 text-[15px] font-medium transition-colors max-md:focus-visible:-outline-offset-2 md:h-full md:px-4",
                  "md:after:absolute md:after:inset-x-4 md:after:bottom-0 md:after:h-1 md:after:origin-left md:after:bg-primary md:after:transition-transform md:after:duration-300",
                  "[@media(scripting:none)]:max-md:px-1 [@media(scripting:none)]:max-md:[&_svg]:hidden",
                  active
                    ? "max-md:bg-accent max-md:font-semibold max-md:text-primary md:after:scale-x-100"
                    : "text-muted-foreground hover:text-foreground max-md:hover:bg-muted md:after:scale-x-0 md:hover:after:scale-x-100",
                )}
              >
                <Icon size={19} aria-hidden="true" className="md:hidden" />
                {title}
                <ChevronRight size={16} aria-hidden="true" className="ml-auto opacity-60 md:hidden" />
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
