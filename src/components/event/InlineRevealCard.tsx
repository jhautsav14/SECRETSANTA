"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import {
  ExternalLink,
  Gift,
  Heart,
  Loader2,
  Sparkles,
} from "lucide-react";
import type { RevealResultDto } from "@/types";
import { Card } from "@/components/ui/Card";
import { AvatarBadge, Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToastStore } from "@/lib/store/toast";

interface InlineRevealCardProps {
  eventSlug: string;
  eventStatus: string;
  isParticipant: boolean;
  initialRevealedMatch?: RevealResultDto | null;
  onRevealed?: () => void;
}

export function InlineRevealCard({
  eventSlug,
  eventStatus,
  isParticipant,
  initialRevealedMatch = null,
  onRevealed,
}: InlineRevealCardProps) {
  const showToast = useToastStore((s) => s.showToast);
  const [unwrappedMatch, setUnwrappedMatch] = useState<RevealResultDto | null>(
    null
  );
  const [unwrapping, setUnwrapping] = useState(false);

  const match =
    eventStatus === "OPEN" ? null : unwrappedMatch ?? initialRevealedMatch;

  if (!isParticipant || eventStatus === "OPEN") {
    return null;
  }

  async function handleTapToUnwrap() {
    if (unwrapping || match) return;
    setUnwrapping(true);
    try {
      const res = await fetch("/api/reveal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventSlug }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not reveal match", "error");
        setUnwrapping(false);
        return;
      }

      // Let the wrapper split animation play smoothly before popping confetti
      setTimeout(() => {
        setUnwrappedMatch(json.reveal as RevealResultDto);
        setUnwrapping(false);
        confetti({
          particleCount: 85,
          spread: 70,
          origin: { y: 0.55 },
          colors: ["#FF5B61", "#FF858B", "#F7D58A", "#A8D9C1", "#BFEAF5"],
        });
        onRevealed?.();
      }, 420);
    } catch {
      showToast("Network error while revealing", "error");
      setUnwrapping(false);
    }
  }

  return (
    <Card
      tone="white"
      className="overflow-hidden border-2 border-[#C54E4B]/25 bg-gradient-to-br from-[#FFFDF9]/90 via-[#FFF5EE]/85 to-[#FDE8E5]/85"
    >
      <AnimatePresence mode="wait">
        {!match ? (
          <motion.button
            key="wrapped"
            type="button"
            disabled={unwrapping}
            onClick={handleTapToUnwrap}
            initial={{ opacity: 0, y: 8 }}
            animate={
              unwrapping
                ? { scale: [1, 1.04, 0.96, 1.06], opacity: 0.9 }
                : { opacity: 1, y: 0 }
            }
            exit={{ opacity: 0, scale: 1.08 }}
            transition={{ duration: 0.38 }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            className="relative w-full text-left flex items-center gap-3.5 p-1 cursor-pointer group min-w-0"
          >
            {/* Gift Wrapper Visual with Animated Ribbon & Bow */}
            <div className="relative w-20 h-20 rounded-[18px] overflow-hidden shrink-0 shadow-md border-2 border-white bg-[#C54E4B]">
              <Image
                src="/illustrations/mystery-gift-box.jpg"
                alt="Wrapped gift"
                fill
                sizes="80px"
                className="object-cover"
              />
              {/* Ribbon Overlay that splits apart on unwrap */}
              <motion.div
                animate={
                  unwrapping
                    ? { x: "-115%", opacity: 0 }
                    : { x: 0, opacity: 1 }
                }
                transition={{ duration: 0.35 }}
                className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2.5 bg-gradient-to-b from-[#FFE082] via-[#F5C542] to-[#E5A91A] shadow-sm"
              />
              <motion.div
                animate={
                  unwrapping
                    ? { y: "-120%", opacity: 0 }
                    : { y: 0, opacity: 1 }
                }
                transition={{ duration: 0.35 }}
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2.5 bg-gradient-to-r from-[#FFE082] via-[#F5C542] to-[#E5A91A] shadow-sm"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="inline-flex items-center gap-1 rounded-full bg-[#C54E4B] text-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                Names Drawn
              </div>
              <h2 className="font-display text-3xl uppercase tracking-[0.02em] text-[#2B2929] leading-none group-hover:text-[#C54E4B] transition-colors">
                {unwrapping ? "Unwrapping..." : "Tap to Reveal"}
              </h2>
              <p className="text-xs font-bold text-[#2B2929]/65">
                {unwrapping
                  ? "Opening your Secret Santa gift"
                  : "Tap the gift to open your match"}
              </p>
            </div>

            <span className="w-10 h-10 rounded-full bg-[#2D2B2C] text-white flex items-center justify-center shrink-0 shadow-sm group-hover:bg-[#C54E4B] transition-colors">
              {unwrapping ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Gift className="w-4 h-4" />
              )}
            </span>
          </motion.button>
        ) : (
          <motion.div
            key="unwrapped"
            initial={{ opacity: 0, scale: 0.92, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className="space-y-3 min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <Badge tone="coral">
                <Sparkles className="w-3 h-3" />
                You Are Gifting
              </Badge>
              <div className="relative w-9 h-9 rounded-full overflow-hidden border border-white shadow-sm shrink-0">
                <Image
                  src="/illustrations/opened-gift-box.jpg"
                  alt="Opened gift"
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="flex items-center gap-3.5 min-w-0 rounded-[18px] bg-white/75 border border-white/90 p-3 shadow-sm">
              <AvatarBadge avatar={match.recipient.avatar} size="lg" />
              <div className="flex-1 min-w-0">
                <p className="font-display text-3xl sm:text-4xl uppercase tracking-[0.02em] text-[#2B2929] leading-none break-words">
                  {match.recipient.name}
                </p>
                {match.recipient.giftPreferences && (
                  <p className="text-xs font-semibold text-[#2B2929]/75 mt-1 break-words">
                    Likes: {match.recipient.giftPreferences}
                  </p>
                )}
              </div>
            </div>

            {match.allowWishlist && match.recipient.wishlistItems.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[#2B2929]/60 px-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-3 h-3 text-[#C54E4B]" />
                    Wishlist ({match.recipient.wishlistItems.length})
                  </span>
                </div>
                <div className="space-y-1.5">
                  {match.recipient.wishlistItems.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[14px] bg-white/65 border border-white/85 px-3 py-2 flex items-center justify-between gap-2 min-w-0"
                    >
                      <span className="text-xs font-extrabold text-[#2B2929] truncate">
                        {item.title}
                      </span>
                      {item.productUrl && (
                        <a
                          href={item.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#C54E4B] shrink-0 hover:underline"
                        >
                          Link
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {match.allowWishlist && (
              <Link
                href={`/wishlist?event=${encodeURIComponent(eventSlug)}`}
                className="block"
              >
                <Button variant="secondary" size="sm" fullWidth>
                  <Heart className="w-3.5 h-3.5 text-[#C54E4B]" />
                  My Wishlist
                </Button>
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
