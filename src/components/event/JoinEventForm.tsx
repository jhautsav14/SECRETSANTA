"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Gift,
  Loader2,
  Lock,
  User,
} from "lucide-react";
import {
  joinEventSchema,
  type JoinEventInput,
} from "@/lib/validations/schemas";
import type { PublicEventDto } from "@/types";
import { cn, formatBudget, formatDateTimeShort } from "@/lib/utils";
import { useToastStore } from "@/lib/store/toast";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { AvatarPicker } from "@/components/ui/AvatarPicker";
import { CornerUserBadge } from "@/components/ui/CornerUserBadge";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AuthenticatedUserDto } from "@/services/user.service";

export function JoinEventForm({
  event,
  currentUser = null,
  existingParticipant = null,
  initialJoinCode = "",
  initialCodeVerified = false,
}: {
  event: PublicEventDto;
  currentUser?: AuthenticatedUserDto | null;
  existingParticipant?: { name: string; avatar: string } | null;
  initialJoinCode?: string;
  initialCodeVerified?: boolean;
}) {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);
  const [submitting, setSubmitting] = useState(false);
  const [startingGoogleAuth, setStartingGoogleAuth] = useState(false);

  // Skip the manual PIN step when no code is required OR URL ?code=XXXX already matched server-side
  const autoVerified = !event.requiresJoinCode || initialCodeVerified;
  const [codeVerified, setCodeVerified] = useState(autoVerified);
  const [pinDigits, setPinDigits] = useState(["", "", "", ""]);
  const [verifiedJoinCode, setVerifiedJoinCode] = useState(
    initialCodeVerified ? initialJoinCode : ""
  );
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const pinRefs = useRef<Array<HTMLInputElement | null>>([]);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<JoinEventInput>({
    resolver: zodResolver(joinEventSchema) as Resolver<JoinEventInput>,
    defaultValues: {
      name: currentUser?.name ?? "",
      email: currentUser?.email ?? "",
      giftPreferences: "",
      avatar: "avatar-03",
      joinCode: "",
    },
  });

  const selectedAvatar = useWatch({ control, name: "avatar" }) ?? "avatar-03";
  const isClosed =
    event.status !== "OPEN" ||
    event.participantCount >= event.maxParticipants ||
    (event.participationDeadline !== null &&
      new Date() > new Date(event.participationDeadline));

  function handlePinChange(index: number, val: string) {
    setPinError(null);
    const digits = val.replace(/\D/g, "");
    if (!digits) {
      const next = [...pinDigits];
      next[index] = "";
      setPinDigits(next);
      return;
    }
    if (digits.length > 1) {
      const next = ["", "", "", ""];
      for (let i = 0; i < Math.min(4, digits.length); i++) {
        next[i] = digits[i];
      }
      setPinDigits(next);
      pinRefs.current[Math.min(3, digits.length - 1)]?.focus();
      return;
    }
    const next = [...pinDigits];
    next[index] = digits[0];
    setPinDigits(next);
    if (index < 3) {
      pinRefs.current[index + 1]?.focus();
    }
  }

  function handlePinKeyDown(
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === "Backspace" && !pinDigits[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  }

  async function handleVerifyJoinPin(e: React.FormEvent) {
    e.preventDefault();
    const code = pinDigits.join("");
    if (code.length !== 4) {
      setPinError("Enter all 4 digits");
      return;
    }
    setVerifyingPin(true);
    setPinError(null);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.slug)}/verify-code`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ joinCode: code }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setPinError(json.error || "Incorrect 4-digit code");
        return;
      }
      setVerifiedJoinCode(code);
      setCodeVerified(true);
      showToast("Code verified", "success");
    } finally {
      setVerifyingPin(false);
    }
  }

  async function handleContinueWithGoogle() {
    setStartingGoogleAuth(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const nextPath = `/join/${encodeURIComponent(event.slug)}${
        initialJoinCode ? `?code=${encodeURIComponent(initialJoinCode)}` : ""
      }`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            nextPath
          )}`,
        },
      });
      if (error) {
        showToast(error.message || "Could not start Google sign in", "error");
        setStartingGoogleAuth(false);
      }
    } catch {
      showToast("Network error starting Google sign in", "error");
      setStartingGoogleAuth(false);
    }
  }

  async function onSubmit(data: JoinEventInput) {
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.slug)}/join`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...data,
            joinCode: verifiedJoinCode || undefined,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        if (json.code === "ALREADY_JOINED") {
          router.push(`/event/${encodeURIComponent(event.slug)}`);
          router.refresh();
          return;
        }
        showToast(json.error || "Could not join event", "error");
        return;
      }

      showToast("Joined! Taking you to the event...", "success");
      router.push(`/event/${encodeURIComponent(event.slug)}`);
      router.refresh();
    } catch {
      showToast("Network error while joining event", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#F4EAE1] flex flex-col items-center">
      {/* Same Home Screen Santa Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 bg-[#922329] h-[calc(min(100vw,500px)*0.445)]"
      />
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

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-[460px] md:max-w-[500px] flex-1 flex flex-col px-6 sm:px-8 pt-6 pb-10">
        {/* Top Bar inside red hat + Corner User/Participant Badge */}
        <div className="flex items-center justify-between gap-2 min-h-[34px]">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-sm px-3 py-1 text-[11px] font-bold text-[#F4EAE1] border border-white/20 hover:bg-white/25 transition-colors shrink-0"
          >
            <ArrowLeft className="w-3 h-3" />
            Home
          </Link>
          {currentUser || existingParticipant ? (
            <CornerUserBadge
              user={currentUser}
              participant={existingParticipant}
              tone="dark"
            />
          ) : (
            <span className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#F4EAE1]/90 truncate">
              SECRET<span className="font-light">SANTA</span>
            </span>
          )}
        </div>

        {/* Positioned cleanly on Santa's cream beard */}
        <div className="mt-[clamp(165px,41vw,205px)] space-y-4 min-w-0">
          {/* Invitation View matching Home Screen Style & Font */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="space-y-4 min-w-0"
          >
            {/* Event Invitation Headline */}
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#C54E4B]">
                Event Invitation
              </p>
              <h1 className="font-display uppercase tracking-[0.02em] leading-[0.9] text-[42px] sm:text-[52px] text-[#2B2929] break-words">
                {event.name}
              </h1>
              <p className="text-xs sm:text-sm font-bold text-[#2B2929]/70 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                <User className="w-3.5 h-3.5 text-[#C54E4B] shrink-0" />
                <span>Hosted by</span>
                <span className="text-[#2B2929] break-words">
                  {event.organiserName}
                </span>
                <span>·</span>
                <span>
                  {event.participantCount} / {event.maxParticipants} joined
                </span>
              </p>
              {event.description && (
                <p className="text-xs sm:text-sm text-[#2B2929]/80 pt-0.5 break-words">
                  {event.description}
                </p>
              )}
            </div>

            {/* Date & Estimated Budget Frosted Card */}
            <Card tone="white" className="space-y-2.5 p-4 sm:p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="min-w-0 rounded-[16px] bg-white/65 border border-white/90 p-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-[#2B2929]/55">
                    <Calendar className="w-3.5 h-3.5 text-[#C54E4B] shrink-0" />
                    Date &amp; Time
                  </div>
                  <p className="text-xs font-extrabold text-[#2B2929] mt-0.5 break-words">
                    {formatDateTimeShort(event.eventDate)}
                  </p>
                </div>

                <div className="min-w-0 rounded-[16px] bg-white/65 border border-white/90 p-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-[#2B2929]/55">
                    <Gift className="w-3.5 h-3.5 text-[#C54E4B] shrink-0" />
                    Estimated Budget
                  </div>
                  <p className="text-sm font-extrabold text-[#2B2929] mt-0.5 break-words">
                    {formatBudget(event.giftBudget, event.currency)}
                  </p>
                </div>
              </div>

              <p className="text-[11px] font-semibold text-[#2B2929]/65 text-center">
                Estimated budget — gift any amount.
              </p>
            </Card>

            {isClosed ? (
              <Card tone="white" className="text-center space-y-3">
                <Badge tone="gold">Closed</Badge>
                <h2 className="font-display text-3xl uppercase tracking-wide text-[#2B2929] break-words">
                  {event.status !== "OPEN"
                    ? "Names Already Drawn"
                    : "Exchange Full"}
                </h2>
                <Link
                  href={`/event/${encodeURIComponent(event.slug)}`}
                  className="inline-flex items-center justify-center w-full h-[50px] rounded-[4px] bg-[#2D2B2C] text-[#F4EAE1] text-sm font-bold tracking-wide hover:bg-[#1E1C1D]"
                >
                  Open Event
                </Link>
              </Card>
            ) : !currentUser ? (
              /* Google-first gate: sign in with Google, then return here directly (keeping ?code= in URL) */
              <Card tone="white" className="space-y-3.5 text-center">
                <div className="space-y-1">
                  <h2 className="font-display text-3xl uppercase tracking-wide text-[#2B2929]">
                    Sign in to Join
                  </h2>
                  {initialCodeVerified && (
                    <p className="text-xs font-bold text-[#C54E4B]">
                      Invite code included
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleContinueWithGoogle}
                  disabled={startingGoogleAuth}
                  className="inline-flex items-center justify-center gap-2.5 w-full h-[52px] rounded-[4px] bg-[#2D2B2C] text-[#F4EAE1] text-sm font-bold tracking-wide hover:bg-[#1E1C1D] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
                >
                  {startingGoogleAuth ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <svg
                        className="w-4 h-4 shrink-0"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          fill="#EA4335"
                          d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                        />
                        <path
                          fill="#34A853"
                          d="M3.5 7.3l3.2 2.3C7.6 7.5 9.6 6 12 6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 8.2 2.5 5 4.6 3.5 7.3z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M12 21.5c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2l-3.2 2.5C4.7 19.3 8.1 21.5 12 21.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.4-2 3.1l2.9 2.4c1.7-1.6 2.8-3.9 2.8-7.8z"
                        />
                      </svg>
                      Continue with Google
                    </>
                  )}
                </button>
              </Card>
            ) : !codeVerified ? (
              <Card tone="white" className="space-y-4 text-center">
                <div className="w-11 h-11 mx-auto rounded-full bg-white/80 border border-white flex items-center justify-center text-[#C54E4B]">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-3xl uppercase tracking-wide text-[#2B2929]">
                    Enter 4-Digit Event Code
                  </h2>
                  <p className="text-xs font-semibold text-[#2B2929]/70 break-words">
                    Enter the 4-digit code shared by {event.organiserName}.
                  </p>
                </div>

                <form onSubmit={handleVerifyJoinPin} className="space-y-4">
                  <div className="grid grid-cols-4 gap-2.5 max-w-[240px] mx-auto">
                    {pinDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          pinRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        aria-label={`Event code digit ${idx + 1}`}
                        value={digit}
                        onChange={(e) => handlePinChange(idx, e.target.value)}
                        onKeyDown={(e) => handlePinKeyDown(idx, e)}
                        className={cn(
                          "h-14 rounded-[16px] bg-white/75 text-center font-mono text-2xl font-extrabold text-[#2B2929] border-2 border-white/90 focus:border-[#C54E4B] focus:bg-white focus:outline-none transition-all shadow-inner",
                          pinError && "border-[#C54E4B]"
                        )}
                      />
                    ))}
                  </div>
                  {pinError && (
                    <p className="text-xs font-bold text-[#C54E4B]">
                      {pinError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={verifyingPin}
                    className="inline-flex items-center justify-center gap-2 w-full h-[52px] rounded-[4px] bg-[#2D2B2C] text-[#F4EAE1] text-sm font-bold tracking-wide hover:bg-[#1E1C1D] disabled:opacity-60 cursor-pointer"
                  >
                    {verifyingPin && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    Unlock Invitation
                  </button>
                </form>
              </Card>
            ) : (
              <Card tone="white">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 min-w-0">
                  <AvatarPicker
                    value={selectedAvatar}
                    onChange={(id) => setValue("avatar", id)}
                  />

                  <div className="space-y-1.5 min-w-0">
                    <label
                      htmlFor="guest-name"
                      className="block text-xs font-extrabold uppercase tracking-wider text-[#2B2929]/80"
                    >
                      Your Name
                    </label>
                    <input
                      id="guest-name"
                      type="text"
                      placeholder="e.g. Maya Lin"
                      className="w-full min-w-0 rounded-[14px] bg-white/75 border border-white/90 px-4 py-3 text-sm font-semibold text-[#2B2929] placeholder:text-[#2B2929]/45 focus:outline-none focus:border-[#C54E4B] focus:bg-white"
                      {...register("name")}
                    />
                    {errors.name && (
                      <p className="text-xs font-bold text-[#C54E4B]">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <label
                      htmlFor="guest-prefs"
                      className="block text-xs font-extrabold uppercase tracking-wider text-[#2B2929]/80"
                    >
                      Gift Preferences (Optional)
                    </label>
                    <textarea
                      id="guest-prefs"
                      rows={2}
                      placeholder="Warm socks, tea, books, or anything thoughtful"
                      className="w-full min-w-0 rounded-[14px] bg-white/75 border border-white/90 px-4 py-2.5 text-sm font-semibold text-[#2B2929] placeholder:text-[#2B2929]/45 focus:outline-none focus:border-[#C54E4B] focus:bg-white resize-none"
                      {...register("giftPreferences")}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 w-full h-[52px] rounded-[4px] bg-[#2D2B2C] text-[#F4EAE1] text-sm font-bold tracking-wide hover:bg-[#1E1C1D] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        Join as a Secret Santa
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </Card>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
