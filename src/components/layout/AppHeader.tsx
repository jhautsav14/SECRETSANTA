"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gift, PlusCircle, KeyRound, Heart, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/create", label: "Create", icon: PlusCircle },
  { href: "/join", label: "Join", icon: Sparkles },
  { href: "/reveal", label: "Reveal", icon: KeyRound },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
];

export function AppHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 w-full px-4 pt-3 pb-2 backdrop-blur-md bg-warm-blush/75">
      <div className="mx-auto max-w-4xl flex items-center justify-between gap-3 rounded-full bg-snow-white/90 px-4 py-2.5 shadow-clay-soft">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-extrabold text-dark-cocoa tracking-tight"
        >
          <span className="w-9 h-9 rounded-full bg-coral-gradient flex items-center justify-center text-snow-white shadow-coral-pill">
            <Gift className="w-4 h-4" />
          </span>
          <span className="text-base sm:text-lg">
            Secret<span className="text-coral">Santa</span>
          </span>
        </Link>

        <nav className="hidden sm:flex items-center gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all",
                  active
                    ? "bg-coral text-snow-white shadow-coral-pill"
                    : "text-dark-cocoa/75 hover:bg-warm-blush hover:text-dark-cocoa"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/create"
          className="sm:hidden inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-coral-gradient text-snow-white text-xs font-extrabold shadow-coral-pill"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          Host
        </Link>
      </div>
    </header>
  );
}
