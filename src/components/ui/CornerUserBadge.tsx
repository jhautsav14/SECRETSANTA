"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { AvatarBadge } from "@/components/ui/Badge";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface CornerUserBadgeProps {
  user?: {
    name: string;
    email: string;
    avatarUrl: string | null;
  } | null;
  participant?: {
    name: string;
    avatar: string;
  } | null;
  isOrganiser?: boolean;
  tone?: "dark" | "light";
  showSignOut?: boolean;
}

export function CornerUserBadge({
  user,
  participant,
  isOrganiser = false,
  tone = "dark",
  showSignOut = true,
}: CornerUserBadgeProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  if (!user && !participant) return null;

  const displayName = participant?.name || user?.name || "Guest";
  const roleLabel =
    isOrganiser && participant
      ? "Host · Joined"
      : isOrganiser
      ? "Host"
      : participant
      ? "Joined"
      : "Signed in";

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full pl-1.5 pr-2.5 py-1 backdrop-blur-md border shadow-sm",
        tone === "dark"
          ? "bg-white/18 border-white/25 text-white"
          : "bg-white/75 border-white/90 text-[#2B2929]"
      )}
    >
      {participant ? (
        <AvatarBadge avatar={participant.avatar} size="sm" className="w-7 h-7" />
      ) : user?.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.avatarUrl}
          alt={displayName}
          className="w-7 h-7 rounded-full object-cover border border-white/80 shrink-0"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className="w-7 h-7 rounded-full bg-[#C54E4B] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
          {displayName.charAt(0).toUpperCase()}
        </span>
      )}

      <div className="min-w-0 leading-tight pr-0.5">
        <p className="text-[11px] font-extrabold truncate max-w-[100px]">
          {displayName}
        </p>
        <p
          className={cn(
            "text-[9px] font-bold uppercase tracking-wider truncate",
            tone === "dark" ? "text-white/75" : "text-[#C54E4B]"
          )}
        >
          {roleLabel}
        </p>
      </div>

      {showSignOut && user && (
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          title="Sign out"
          aria-label="Sign out"
          className={cn(
            "p-1 rounded-full transition-colors cursor-pointer",
            tone === "dark"
              ? "hover:bg-white/20 text-white/80"
              : "hover:bg-black/5 text-[#2B2929]/65"
          )}
        >
          <LogOut className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}
