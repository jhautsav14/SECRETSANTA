"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Calendar, Eye, KeyRound, Loader2, X } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  AuthenticatedUserDto,
  UserEventSummaryDto,
} from "@/services/user.service";
import { AvatarBadge, Badge } from "@/components/ui/Badge";
import { CornerUserBadge } from "@/components/ui/CornerUserBadge";
import { formatBudget, formatDateShort } from "@/lib/utils";
import { useToastStore } from "@/lib/store/toast";

interface LandingViewProps {
  initialUser: AuthenticatedUserDto | null;
  initialEvents: UserEventSummaryDto[];
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.3-2.04 3.01l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.47 0-.71-.06-1.4-.18-2.06H12Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10.18 10.18 0 0 0 12 22Z"
      />
      <path
        fill="#4A90E2"
        d="M6.3 13.75a6.08 6.08 0 0 1 0-3.5V7.61H2.89a10.2 10.2 0 0 0 0 8.78l3.41-2.64Z"
      />
      <path
        fill="#FBBC05"
        d="M12 6.05c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.02 14.74 2 12 2A10.18 10.18 0 0 0 2.89 7.61l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2Z"
      />
    </svg>
  );
}

export function LandingView({ initialUser, initialEvents }: LandingViewProps) {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);
  const [signingIn, setSigningIn] = useState(false);
  const [showEventsModal, setShowEventsModal] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errDesc = params.get("error_description");
    if (params.get("auth_error") || errDesc) {
      showToast(
        errDesc || "Google sign-in could not be completed. Check Supabase Auth settings.",
        "error"
      );
      window.history.replaceState({}, "", "/");
    }
  }, [showToast]);

  const user = initialUser;
  const events = initialEvents;
  const hasEvents = events.length > 0;

  async function handleGoogleSignIn() {
    setSigningIn(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        showToast(error.message || "Could not start Google sign in", "error");
        setSigningIn(false);
      }
    } catch {
      showToast("Could not connect to Google sign in", "error");
      setSigningIn(false);
    }
  }

  function handleSeeEvent() {
    if (events.length === 1) {
      router.push(`/event/${encodeURIComponent(events[0].slug)}`);
    } else {
      setShowEventsModal(true);
    }
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#F4EAE1] flex flex-col items-center">
      {/* Seamless full-width Santa red header band for tablet & desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 bg-[#922329] h-[calc(min(100vw,500px)*0.445)]"
      />

      {/* Centered Santa background image anchored at top (seamless on mobile, tablet, desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[500px] aspect-[527/1024] sm:[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
      >
        <Image
          src="/images/santa-bg.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 500px) 100vw, 500px"
          className="object-cover object-top select-none"
        />
      </div>

      {/* Main Content Skeleton matching the reference */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative z-10 w-full max-w-[460px] md:max-w-[500px] flex-1 flex flex-col justify-between px-7 sm:px-10 pt-5 pb-7"
      >
        {/* Top bar inside red hat area + Corner User Badge */}
        <div className="flex items-center justify-between gap-2 min-h-[34px]">
          <span className="text-xs sm:text-sm font-semibold tracking-[0.22em] uppercase text-[#F4EAE1]/90">
            SECRET<span className="font-light">SANTA</span>
          </span>
          {user && <CornerUserBadge user={user} tone="dark" />}
        </div>

        {/* Content positioned cleanly on Santa's cream beard below his nose */}
        <div className="mt-[clamp(165px,42vw,205px)] flex-1 flex flex-col justify-between gap-5">
          {/* Exact stacked condensed display typography from reference */}
          <h1 className="font-display uppercase tracking-[0.015em] leading-[0.88] text-[60px] sm:text-[70px] md:text-[74px] select-none">
            <span className="block text-[#2B2929]">THIS</span>
            <span className="block text-[#C54E4B]">CHRISTMAS</span>
            <span className="block text-[#2B2929]">BE A</span>
            <span className="block text-[#2B2929]">SECRET</span>
            <span className="block text-[#C54E4B]">SANTA!</span>
          </h1>

          {/* Divider, exact reference copy, and funnel actions */}
          <div className="space-y-4">
            <div className="border-t border-[#DDD2C7] pt-4">
              <p className="text-[17px] sm:text-[18px] text-[#2B2929] tracking-tight">
                <span className="font-bold">Send Gifts to your </span>
                <span className="font-normal text-[#2B2929]/80">
                  Loved One&apos;s.
                </span>
              </p>
            </div>

            {!user ? (
              /* Step 1: Continue with Google */
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={signingIn}
                  className="inline-flex items-center justify-center gap-2.5 w-full h-[52px] px-6 rounded-[4px] bg-[#2D2B2C] text-[#F4EAE1] text-sm font-bold tracking-wide transition-all hover:bg-[#1E1C1D] active:scale-[0.98] disabled:opacity-65 cursor-pointer"
                >
                  {signingIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <GoogleIcon />
                  )}
                  Continue with Google
                </button>
              </div>
            ) : (
              /* Step 2: Signed-in Funnel */
              <div className="space-y-3">
                <div
                  className={
                    hasEvents
                      ? "grid grid-cols-1 sm:grid-cols-2 gap-3"
                      : "grid grid-cols-1 gap-3"
                  }
                >
                  {hasEvents && (
                    <button
                      type="button"
                      onClick={handleSeeEvent}
                      className="inline-flex items-center justify-center gap-2 h-[52px] px-6 rounded-[4px] bg-[#2D2B2C] text-[#F4EAE1] text-sm font-bold tracking-wide transition-all hover:bg-[#1E1C1D] active:scale-[0.98] cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      See Event{events.length > 1 ? ` (${events.length})` : ""}
                    </button>
                  )}

                  <Link
                    href="/join"
                    className={
                      hasEvents
                        ? "inline-flex items-center justify-center h-[52px] px-6 rounded-[4px] border-2 border-[#2D2B2C] bg-transparent text-[#2D2B2C] text-sm font-bold tracking-wide transition-all hover:bg-[#2D2B2C]/8 active:scale-[0.98]"
                        : "inline-flex items-center justify-center h-[52px] px-6 rounded-[4px] bg-[#2D2B2C] text-[#F4EAE1] text-sm font-bold tracking-wide transition-all hover:bg-[#1E1C1D] active:scale-[0.98]"
                    }
                  >
                    Join with Code
                  </Link>
                </div>

                {/* Create an Event as a clean text link below Join button */}
                <div className="text-center">
                  <Link
                    href="/create"
                    className="inline-flex items-center gap-1 text-sm font-extrabold text-[#2B2929] hover:text-[#C54E4B] underline underline-offset-4 transition-colors"
                  >
                    Create an Event
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            <div className="text-center pt-1">
              <Link
                href="/reveal"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#2B2929]/65 hover:text-[#C54E4B] transition-colors"
              >
                <KeyRound className="w-3 h-3 text-[#C54E4B]" />
                Names drawn?{" "}
                <span className="text-[#C54E4B] underline underline-offset-2">
                  Tap to reveal
                </span>
              </Link>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Compact Frosted Selector when user belongs to multiple events */}
      <AnimatePresence>
        {showEventsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#2B2929]/35 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 12 }}
              className="w-full max-w-md rounded-[26px] bg-white/75 backdrop-blur-xl border border-white/85 shadow-frost p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-3xl uppercase tracking-wide text-[#2B2929]">
                  Your Events
                </h2>
                <button
                  type="button"
                  onClick={() => setShowEventsModal(false)}
                  aria-label="Close"
                  className="p-1.5 rounded-full hover:bg-black/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
                {events.map((ev) => (
                  <Link
                    key={ev.id}
                    href={`/event/${encodeURIComponent(ev.slug)}`}
                    className="flex items-center justify-between gap-3 rounded-[18px] bg-white/70 border border-white/90 p-3 hover:bg-white transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {ev.myAvatar ? (
                        <AvatarBadge avatar={ev.myAvatar} size="sm" />
                      ) : (
                        <span className="w-9 h-9 rounded-full bg-[#C54E4B]/15 text-[#C54E4B] flex items-center justify-center font-extrabold text-xs shrink-0">
                          SS
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-extrabold text-sm text-[#2B2929] truncate">
                          {ev.name}
                        </p>
                        <p className="text-[11px] font-semibold text-[#2B2929]/65 flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 text-[#C54E4B]" />
                          {formatDateShort(ev.eventDate)} ·{" "}
                          {formatBudget(ev.giftBudget, ev.currency)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Badge tone={ev.isHost ? "coral" : "mint"}>
                        {ev.isHost && ev.isParticipant
                          ? "Host & Guest"
                          : ev.isHost
                          ? "Host"
                          : "Joined"}
                      </Badge>
                      <ArrowRight className="w-4 h-4 text-[#2B2929]/50" />
                    </div>
                  </Link>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
