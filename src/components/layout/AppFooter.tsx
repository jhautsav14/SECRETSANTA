import Link from "next/link";
import { Gift, ShieldCheck } from "lucide-react";

export function AppFooter() {
  return (
    <footer className="mt-14 px-4 pb-8">
      <div className="mx-auto max-w-4xl rounded-[28px] bg-snow-white/85 shadow-clay-soft p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 font-extrabold text-dark-cocoa">
            <span className="w-7 h-7 rounded-full bg-coral/15 text-coral flex items-center justify-center">
              <Gift className="w-3.5 h-3.5" />
            </span>
            SecretSanta
          </div>
          <p className="text-xs text-dark-cocoa/65 flex items-center justify-center sm:justify-start gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            One-time hashed secret codes &amp; private wishlists
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-dark-cocoa/75">
          <Link href="/create" className="hover:text-coral transition-colors">
            Create Event
          </Link>
          <Link href="/join" className="hover:text-coral transition-colors">
            Join Event
          </Link>
          <Link href="/reveal" className="hover:text-coral transition-colors">
            Reveal Match
          </Link>
          <Link href="/wishlist" className="hover:text-coral transition-colors">
            My Wishlist
          </Link>
        </div>
      </div>
    </footer>
  );
}
