"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ambulance, Headphones, Home, RadioTower } from "lucide-react";

const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/console", label: "Console", icon: Headphones },
  { href: "/demo", label: "Demo", icon: Ambulance },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#06080f]/80 backdrop-blur-xl">
      <nav
        className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
        aria-label="Primary navigation"
      >
        <Link href="/" className="group flex items-center gap-3 focus-ring rounded-md">
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-cyan-300/30 bg-cyan-300/10 text-cyan-100 shadow-lg shadow-cyan-500/10">
            <RadioTower className="h-5 w-5" aria-hidden={true} />
          </span>
          <span className="text-base font-semibold text-white">AwaazSetu</span>
        </Link>

        <div className="hidden items-center gap-2 rounded-md border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-xs font-semibold text-cyan-100 lg:flex">
          Powered by ElevenLabs Voice AI
        </div>

        <div className="flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] p-1">
          {links.map((link) => {
            const Icon = link.icon;
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`focus-ring inline-flex h-9 items-center gap-2 rounded-md px-2.5 text-sm font-medium transition sm:px-3 ${
                  active
                    ? "bg-white text-slate-950"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden={true} />
                <span className="hidden sm:inline">{link.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
