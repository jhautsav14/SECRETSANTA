"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Sparkles,
  Gift,
  Calendar,
  Heart,
  ExternalLink,
  Loader2,
  Clock,
} from "lucide-react";
import type { RevealResultDto } from "@/types";
import { formatBudget, formatDateShort } from "@/lib/utils";
import { useToastStore } from "@/lib/store/toast";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AvatarBadge, Badge, Skeleton } from "@/components/ui/Badge";
import { BackHomeLink } from "@/components/ui/BackHomeLink";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface SessionInfo {
  authenticated: boolean;
  participant: {
    id: string;
    name: string;
    avatar: string;
    eventSlug: string;
    eventName: string;
    eventStatus: string;
  } | null;
  revealedMatch: RevealResultDto | null;
}

type Stage = "loading" | "ready_to_open" | "opened";

export function RevealExperience() {
  const searchParams = useSearchParams();
  const eventSlug = searchParams.get("event") ?? undefined;
  const showToast = useToastStore((s) => s.showToast);

  const [stage, setStage] = useState<Stage>("loading");
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [revealResult, setRevealResult] = useState<RevealResultDto | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const query = eventSlug
          ? `?event=${encodeURIComponent(eventSlug)}`
          : "";
        const res = await fetch(`/api/reveal${query}`);
        if (res.ok && active) {
          const data: SessionInfo = await res.json();
          setSession(data);
          if (data.revealedMatch) {
            setRevealResult(data.revealedMatch);
          }
          setStage("ready_to_open");
        }
      } catch {
        if (active) setStage("ready_to_open");
      }
    }
    loadSession();
    return () => {
      active = false;
    };
  }, [eventSlug]);

  async function handleGoogleSignIn() {
    setSigningIn(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const nextPath = eventSlug
        ? `/reveal?event=${encodeURIComponent(eventSlug)}`
        : "/reveal";
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            nextPath
          )}`,
        },
      });
      if (error) {
        showToast(error.message || "Google sign-in failed", "error");
        setSigningIn(false);
      }
    } catch {
      showToast("Network error", "error");
      setSigningIn(false);
    }
  }

  function openWithConfetti() {
    setStage("opened");
    confetti({
      particleCount: 95,
      spread: 75,
      origin: { y: 0.55 },
      colors: ["#FF5B61", "#FF858B", "#F7D58A", "#A8D9C1", "#BFEAF5"],
    });
  }

  async function handleTapToReveal() {
    if (revealResult) {
      openWithConfetti();
      return;
    }
    setRevealing(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/reveal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventSlug }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not reveal your match.");
        showToast(json.error || "Could not reveal", "error");
        return;
      }
      setRevealResult(json.reveal);
      openWithConfetti();
    } catch {
      setErrorMsg("Network error while revealing.");
    } finally {
      setRevealing(false);
    }
  }

  if (stage === "loading") {
    return (
      <div className="mx-auto max-w-md px-4 pt-6 space-y-4">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const isWaitingForDraw = session?.participant?.eventStatus === "OPEN";

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <BackHomeLink />
      <AnimatePresence mode="wait">
        {stage === "ready_to_open" && (
          <motion.div
            key="ready-open"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            className="text-center space-y-5 pt-4"
          >
            <Card tone="white" className="space-y-5 py-7">
              <Badge tone="gold" className="mx-auto">
                <Sparkles className="w-3.5 h-3.5" />
                Secret Santa Reveal
              </Badge>

              <motion.div
                animate={{
                  y: [0, -8, 0],
                  rotate: [0, -1.5, 1.5, 0],
                }}
                transition={{
                  duration: 3.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                onClick={
                  session?.authenticated && !isWaitingForDraw && !revealing
                    ? () => void handleTapToReveal()
                    : undefined
                }
                className="relative w-48 h-48 mx-auto rounded-[32px] overflow-hidden shadow-clay bg-warm-blush cursor-pointer"
              >
                <Image
                  src="/illustrations/mystery-gift-box.jpg"
                  alt="Secret Santa gift box"
                  fill
                  sizes="192px"
                  className="object-cover"
                />
              </motion.div>

              {!session?.authenticated ? (
                <div className="space-y-4">
                  <h1 className="font-display text-4xl tracking-[0.02em] uppercase text-[#2B2929]">
                    Sign in to Reveal
                  </h1>
                  <Button
                    type="button"
                    fullWidth
                    size="lg"
                    loading={signingIn}
                    onClick={handleGoogleSignIn}
                  >
                    Continue with Google
                  </Button>
                </div>
              ) : isWaitingForDraw ? (
                <div className="space-y-4">
                  <h1 className="font-display text-4xl tracking-[0.02em] uppercase text-[#2B2929]">
                    Draw Pending
                  </h1>
                  <p className="text-xs font-bold text-dark-cocoa/70 flex items-center justify-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-coral" />
                    Waiting for host to draw names
                  </p>
                  {session.participant && (
                    <Link
                      href={`/event/${encodeURIComponent(
                        session.participant.eventSlug
                      )}`}
                      className="block"
                    >
                      <Button variant="secondary" fullWidth>
                        Back to Event
                      </Button>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h1 className="font-display text-4xl tracking-[0.02em] uppercase text-[#2B2929]">
                      Tap to Reveal
                    </h1>
                    {session.participant && (
                      <p className="text-xs font-bold text-dark-cocoa/70">
                        {session.participant.eventName}
                      </p>
                    )}
                  </div>

                  {errorMsg && (
                    <p className="text-xs font-bold text-coral">{errorMsg}</p>
                  )}

                  <Button
                    type="button"
                    fullWidth
                    size="lg"
                    disabled={revealing}
                    onClick={handleTapToReveal}
                  >
                    {revealing ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Gift className="w-5 h-5" />
                    )}
                    {revealResult ? "Open Match" : "Tap to Reveal"}
                  </Button>
                </div>
              )}
            </Card>
          </motion.div>
        )}

        {stage === "opened" && revealResult && (
          <motion.div
            key="opened"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className="space-y-5"
          >
            <Card tone="white" className="text-center space-y-5">
              <div className="relative w-44 h-44 mx-auto rounded-[28px] overflow-hidden shadow-clay-soft bg-warm-blush">
                <Image
                  src="/illustrations/opened-gift-box.jpg"
                  alt="Opened gift box"
                  fill
                  sizes="176px"
                  className="object-cover"
                />
              </div>

              <Badge tone="coral" className="mx-auto">
                <Sparkles className="w-3.5 h-3.5" />
                You Are Gifting
              </Badge>

              <div className="flex flex-col items-center gap-3">
                <AvatarBadge avatar={revealResult.recipient.avatar} size="xl" />
                <h1 className="font-display text-5xl tracking-[0.02em] uppercase text-[#2B2929] break-words">
                  {revealResult.recipient.name}
                </h1>
                {revealResult.recipient.giftPreferences && (
                  <p className="text-sm text-dark-cocoa/75 bg-warm-blush rounded-[18px] px-4 py-2.5 max-w-sm break-words">
                    &ldquo;{revealResult.recipient.giftPreferences}&rdquo;
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[20px] bg-ice-blue/65 p-3">
                  <Gift className="w-4 h-4 text-coral mx-auto mb-1" />
                  <p className="text-[10px] font-bold uppercase text-dark-cocoa/55">
                    Budget
                  </p>
                  <p className="text-base font-extrabold text-dark-cocoa">
                    {formatBudget(
                      revealResult.giftBudget,
                      revealResult.currency
                    )}
                  </p>
                </div>
                <div className="rounded-[20px] bg-warm-blush p-3">
                  <Calendar className="w-4 h-4 text-coral mx-auto mb-1" />
                  <p className="text-[10px] font-bold uppercase text-dark-cocoa/55">
                    Exchange
                  </p>
                  <p className="text-base font-extrabold text-dark-cocoa">
                    {formatDateShort(revealResult.eventDate)}
                  </p>
                </div>
              </div>

              {revealResult.allowWishlist && (
                <div className="text-left space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-dark-cocoa/60">
                      Wishlist
                    </span>
                    <Badge tone="mint">
                      {revealResult.recipient.wishlistItems.length} items
                    </Badge>
                  </div>

                  {revealResult.recipient.wishlistItems.length === 0 ? (
                    <div className="rounded-[18px] bg-warm-blush/70 p-3 text-center text-xs font-semibold text-dark-cocoa/65">
                      No wishlist items yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {revealResult.recipient.wishlistItems.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-[18px] bg-warm-blush/75 p-3 flex items-start justify-between gap-2"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <p className="font-extrabold text-sm text-dark-cocoa break-words">
                              {item.title}
                            </p>
                            {item.description && (
                              <p className="text-xs text-dark-cocoa/70 break-words">
                                {item.description}
                              </p>
                            )}
                          </div>
                          {item.productUrl && (
                            <a
                              href={item.productUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-extrabold text-coral shrink-0 hover:underline"
                            >
                              Link
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <Link
                    href={`/wishlist?event=${encodeURIComponent(
                      revealResult.eventSlug
                    )}`}
                    className="block pt-1"
                  >
                    <Button variant="secondary" fullWidth>
                      <Heart className="w-4 h-4 text-coral" />
                      My Wishlist
                    </Button>
                  </Link>
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
