import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackHomeLink({
  href = "/",
  label = "Home",
}: {
  href?: string;
  label?: string;
}) {
  return (
    <div className="mb-3">
      <Link
        href={href}
        className="inline-flex items-center gap-1.5 rounded-full bg-snow-white/90 px-3.5 py-1.5 text-xs font-extrabold text-dark-cocoa/75 shadow-clay-soft hover:text-coral transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {label}
      </Link>
    </div>
  );
}
