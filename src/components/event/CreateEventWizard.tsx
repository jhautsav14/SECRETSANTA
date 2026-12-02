"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  animate,
} from "framer-motion";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Gift,
  Heart,
  Loader2,
  Lock,
  RefreshCw,
  Snowflake,
  Sparkles,
  User,
  Wallet,
} from "lucide-react";
import {
  createEventSchema,
  type CreateEventInput,
} from "@/lib/validations/schemas";
import { useToastStore } from "@/lib/store/toast";
import { cn } from "@/lib/utils";
import type { AuthenticatedUserDto } from "@/services/user.service";
import { CornerUserBadge } from "@/components/ui/CornerUserBadge";

function randomFourDigitPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

const ICE_PARTICLES = [
  { x: -34, y: -22, rotate: -35, size: 12 },
  { x: 0, y: -36, rotate: 15, size: 14 },
  { x: 34, y: -22, rotate: 45, size: 12 },
  { x: -30, y: 18, rotate: -60, size: 11 },
  { x: 30, y: 18, rotate: 60, size: 11 },
  { x: 0, y: 28, rotate: 25, size: 10 },
];

function IcePopBurst({ burstKey }: { burstKey: number }) {
  if (burstKey === 0) return null;
  return (
    <AnimatePresence>
      <motion.div
        key={burstKey}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible z-20"
      >
        <motion.span
          initial={{ scale: 0.35, opacity: 0.95 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="absolute w-12 h-12 rounded-full border-2 border-[#BFEAF5] bg-[#DDEBFF]/45 shadow-[0_0_16px_rgba(191,234,245,0.9)]"
        />
        {ICE_PARTICLES.map((p, idx) => (
          <motion.span
            key={idx}
            initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
            animate={{
              x: p.x,
              y: p.y,
              scale: [0.6, 1.2, 0.7],
              opacity: [1, 0.95, 0],
              rotate: p.rotate,
            }}
            transition={{ duration: 0.58, ease: "easeOut" }}
            className="absolute text-[#5BB8E8] drop-shadow-[0_0_6px_rgba(191,234,245,0.95)]"
          >
            <Snowflake style={{ width: p.size, height: p.size }} />
          </motion.span>
        ))}
      </motion.div>
    </AnimatePresence>
  );
}

export function CreateEventWizard({
  initialUser = null,
}: {
  initialUser?: AuthenticatedUserDto | null;
}) {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);
  const [submitting, setSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSealed, setIsSealed] = useState(false);
  const [shutterLocked, setShutterLocked] = useState(false);
  const [maxDrag, setMaxDrag] = useState(240);
  const [joinIceKey, setJoinIceKey] = useState(0);
  const [wishIceKey, setWishIceKey] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const triggeredAutoRef = useRef(false);

  const dragX = useMotionValue(0);
  const trailWidth = useTransform(dragX, (v) => `${Math.max(44, v + 44)}px`);
  const sparkOpacity = useTransform(dragX, [0, 30, 160], [0, 0.8, 1]);

  // Real-time letter tuck progress linked directly to dragX
  const letterDragY = useTransform(dragX, [0, maxDrag], ["0%", "55%"]);
  const letterDragOpacity = useTransform(dragX, [0, maxDrag], [1, 0.5]);

  // Real-time Santa shutter curtain linked directly to dragX (reaches -18% at 80% drag, drops to 0% when locked!)
  const shutterDragY = useTransform(
    dragX,
    [0, maxDrag * 0.8, maxDrag],
    ["-104%", "-18%", "0%"]
  );
  const shutterDragOpacity = useTransform(dragX, [0, 8, 40], [0, 0.92, 1]);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    trigger,
    formState: { errors },
  } = useForm<CreateEventInput>({
    resolver: zodResolver(createEventSchema) as Resolver<CreateEventInput>,
    defaultValues: {
      name: "",
      organiserName: initialUser?.name ?? "",
      eventDate: "2026-12-24T19:00",
      participationDeadline: "",
      giftBudget: 500,
      currency: "₹",
      maxParticipants: 20,
      description: "",
      allowWishlist: true,
      requireJoinCode: true,
      joinCode: "",
    },
  });

  const eventName = useWatch({ control, name: "name" }) ?? "";
  const organiserName = useWatch({ control, name: "organiserName" }) ?? "";
  const eventDate = useWatch({ control, name: "eventDate" }) ?? "";
  const giftBudget = useWatch({ control, name: "giftBudget" });
  const requireJoinCode = useWatch({ control, name: "requireJoinCode" });
  const allowWishlist = useWatch({ control, name: "allowWishlist" });
  const currentJoinCode = useWatch({ control, name: "joinCode" }) ?? "";

  const canSlide =
    eventName.trim().length >= 3 &&
    organiserName.trim().length >= 2 &&
    Boolean(eventDate) &&
    Number(giftBudget) >= 1 &&
    (!requireJoinCode || /^\d{4}$/.test(currentJoinCode.trim()));

  // Auto-generate 4-digit PIN on client mount, sync host name, & track width
  useEffect(() => {
    if (initialUser?.name && !getValues("organiserName")) {
      setValue("organiserName", initialUser.name);
    }
    setValue("joinCode", randomFourDigitPin());
    const updateMaxDrag = () => {
      if (trackRef.current) {
        setMaxDrag(Math.max(160, trackRef.current.offsetWidth - 54));
      }
    };
    updateMaxDrag();
    window.addEventListener("resize", updateMaxDrag);
    return () => window.removeEventListener("resize", updateMaxDrag);
  }, [initialUser, getValues, setValue]);

  function handleToggleJoinCode() {
    const next = !requireJoinCode;
    setValue("requireJoinCode", next);
    setJoinIceKey((k) => k + 1);
    if (next && (!currentJoinCode || !/^\d{4}$/.test(currentJoinCode))) {
      setValue("joinCode", randomFourDigitPin());
    }
  }

  function handleToggleWishlist() {
    setValue("allowWishlist", !allowWishlist);
    setWishIceKey((k) => k + 1);
  }

  function resetAll() {
    triggeredAutoRef.current = false;
    setShutterLocked(false);
    setIsSealed(false);
    animate(dragX, 0, { type: "spring", stiffness: 380, damping: 28 });
  }

  function fireSparkleBurst() {
    const rect = trackRef.current?.getBoundingClientRect();
    const originX = rect
      ? (rect.left + rect.width * 0.72) / window.innerWidth
      : 0.5;
    const originY = rect
      ? (rect.top + rect.height * 0.5) / window.innerHeight
      : 0.85;

    confetti({
      particleCount: 50,
      spread: 72,
      startVelocity: 24,
      scalar: 0.75,
      origin: { x: originX, y: originY },
      colors: ["#F7D58A", "#FBE7C9", "#FFFFFF", "#FF858B"],
    });
  }

  async function onSubmit(data: CreateEventInput) {
    if (submitting || isSealed) return;
    setSubmitting(true);
    setShutterLocked(true);
    setIsSealed(true);
    fireSparkleBurst();

    try {
      const payload: CreateEventInput = {
        ...data,
        currency: "₹",
        joinCode: data.requireJoinCode
          ? data.joinCode && /^\d{4}$/.test(data.joinCode)
            ? data.joinCode
            : randomFourDigitPin()
          : "",
      };

      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not create event", "error");
        resetAll();
        setSubmitting(false);
        return;
      }

      if (json.joinCode) {
        try {
          sessionStorage.setItem(
            `ss_join_pin_${json.event.slug}`,
            json.joinCode
          );
        } catch {
          // Ignore storage errors
        }
      }

      showToast("Secret Santa created!", "success");
      setTimeout(() => {
        router.push(`/event/${json.event.slug}`);
      }, 650);
    } catch {
      showToast("Network error while creating event", "error");
      resetAll();
      setSubmitting(false);
    }
  }

  function triggerSubmit() {
    if (!canSlide) {
      void trigger();
      showToast("Please fill all required fields first", "error");
      resetAll();
      return;
    }

    void handleSubmit(onSubmit, (formErrors) => {
      const first = Object.values(formErrors)[0];
      if (first?.message) {
        showToast(String(first.message), "error");
      }
      resetAll();
    })();
  }

  function completeSlideAutomatically() {
    if (triggeredAutoRef.current || submitting || isSealed) return;
    triggeredAutoRef.current = true;
    setIsDragging(false);
    setShutterLocked(true);

    const currentMax = trackRef.current
      ? Math.max(160, trackRef.current.offsetWidth - 54)
      : maxDrag;
    animate(dragX, currentMax, {
      type: "spring",
      stiffness: 320,
      damping: 26,
    });
    triggerSubmit();
  }

  function handleSlideDrag(
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: { offset: { x: number } }
  ) {
    if (!canSlide || triggeredAutoRef.current) return;
    const currentMax = trackRef.current
      ? Math.max(160, trackRef.current.offsetWidth - 54)
      : maxDrag;
    if (info.offset.x >= currentMax * 0.8) {
      completeSlideAutomatically();
    }
  }

  function handleSlideEnd(
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: { offset: { x: number } }
  ) {
    setIsDragging(false);
    if (triggeredAutoRef.current || submitting || isSealed) return;

    const currentMax = trackRef.current
      ? Math.max(160, trackRef.current.offsetWidth - 54)
      : maxDrag;

    if (info.offset.x >= currentMax * 0.8) {
      completeSlideAutomatically();
    } else {
      resetAll();
    }
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden flex flex-col items-center justify-start px-3 sm:px-6 py-5 sm:py-8">
      {/* Snowy Night Cabin Full-Bleed Background */}
      <div aria-hidden="true" className="fixed inset-0 z-0">
        <Image
          src="/images/create-event-bg.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#071220]/55 via-[#0b192c]/25 to-[#071220]/50" />
      </div>

      {/* Live Santa Beard Shutter Curtain — rolls down as you slide, drops to 100% at 80% swipe */}
      <motion.div
        aria-hidden="true"
        style={
          shutterLocked
            ? { opacity: 1 }
            : { y: shutterDragY, opacity: shutterDragOpacity }
        }
        animate={shutterLocked ? { y: "0%", opacity: 1 } : undefined}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed inset-0 z-50 bg-[#FCF2E9] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
      >
        <div className="absolute top-0 inset-x-0 bg-[#9A171E] h-[calc(min(100vw,540px)*0.295)]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[540px] aspect-[655/1024] sm:[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
          <Image
            src="/images/event-shutter-bg.jpg"
            alt=""
            fill
            sizes="(max-width: 540px) 100vw, 540px"
            className="object-cover object-top select-none"
          />
        </div>
      </motion.div>

      {/* Subtle top-left Back Home pill & top-right User Badge */}
      <div className="relative z-10 w-full max-w-[460px] flex items-center justify-between gap-2 mb-1">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/12 backdrop-blur-md px-3 py-1 text-[11px] font-bold text-[#F5EFE6]/90 border border-white/15 hover:bg-white/20 transition-colors"
        >
          <ArrowLeft className="w-3 h-3" />
          Home
        </Link>
        {initialUser && <CornerUserBadge user={initialUser} tone="dark" />}
      </div>

      {/* Centered Header Matching Reference */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 text-center space-y-1.5 mb-5 sm:mb-6 max-w-md"
      >
        <p className="text-[11px] font-bold tracking-[0.28em] uppercase text-[#F5EFE6]/90">
          SECRET SANTA
        </p>

        <div className="flex items-center justify-center gap-3 text-[#F5EFE6]/85">
          <span className="h-[1px] w-12 bg-white/30" />
          <Gift className="w-3.5 h-3.5" />
          <span className="h-[1px] w-12 bg-white/30" />
        </div>

        <h1 className="font-display uppercase tracking-[0.03em] text-[42px] sm:text-[50px] leading-none text-white drop-shadow-sm">
          Create <span className="text-[#FBE7C9]">Your Event</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#EDE6DC]/85 font-medium">
          Set the details for your gift exchange.
        </p>
      </motion.header>

      {/* Parchment Letter + Crimson Envelope Form */}
      <motion.form
        onSubmit={(e) => {
          e.preventDefault();
          triggerSubmit();
        }}
        initial={{ opacity: 0, y: 16 }}
        animate={
          isSealed
            ? { opacity: 1, scale: 0.96, y: 14 }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative z-10 w-full max-w-[430px] sm:max-w-[460px] drop-shadow-[0_24px_45px_rgba(0,0,0,0.55)]"
      >
        {/* Sliding Letter Wrapper — moves down live with slide progress, then tucks smoothly inside */}
        <div className="relative z-10 overflow-hidden">
          <motion.div
            style={
              isSealed
                ? undefined
                : { y: letterDragY, opacity: letterDragOpacity }
            }
            animate={isSealed ? { y: "104%", opacity: 0.08 } : undefined}
            transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Top Ragged Airmail Border */}
            <Image
              src="/images/create-envelope-top.png"
              alt=""
              width={880}
              height={72}
              priority
              style={{ width: "100%", height: "auto" }}
              className="block select-none pointer-events-none"
            />

            {/* Expandable Parchment Body */}
            <div
              className="w-full px-[8.5%] sm:px-[9.5%] pt-1 pb-2.5 space-y-2.5"
              style={{
                backgroundImage: "url('/images/create-envelope-mid.png')",
                backgroundSize: "100% 100%",
                backgroundRepeat: "no-repeat",
              }}
            >
              {/* Row 1: Event Name & Your Name (Host) in the same 2-col grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor="event-name"
                    className="flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-[#2F2527]"
                  >
                    <Gift className="w-3.5 h-3.5 text-[#5C443B] shrink-0" />
                    <span className="truncate">Event Name *</span>
                  </label>
                  <input
                    id="event-name"
                    type="text"
                    placeholder="Cozy Cabin Santa"
                    className={cn(
                      "w-full min-w-0 rounded-full bg-[#EFE0CC]/90 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#2F2527] placeholder:text-[#7E6757]/65 border border-[#DFC9AE] shadow-[inset_0_2px_4px_rgba(92,68,59,0.08)] focus:outline-none focus:border-[#981E22] focus:bg-[#FAF1E4]",
                      errors.name && "border-[#B91C1C]"
                    )}
                    {...register("name")}
                  />
                  {errors.name && (
                    <p className="text-[10px] font-bold text-[#981E22] pl-2">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor="host-name"
                    className="flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-[#2F2527]"
                  >
                    <User className="w-3.5 h-3.5 text-[#5C443B] shrink-0" />
                    <span className="truncate">Your Name (Host) *</span>
                  </label>
                  <input
                    id="host-name"
                    type="text"
                    placeholder="Clara Bennett"
                    className={cn(
                      "w-full min-w-0 rounded-full bg-[#EFE0CC]/90 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#2F2527] placeholder:text-[#7E6757]/65 border border-[#DFC9AE] shadow-[inset_0_2px_4px_rgba(92,68,59,0.08)] focus:outline-none focus:border-[#981E22] focus:bg-[#FAF1E4]",
                      errors.organiserName && "border-[#B91C1C]"
                    )}
                    {...register("organiserName")}
                  />
                  {errors.organiserName && (
                    <p className="text-[10px] font-bold text-[#981E22] pl-2">
                      {errors.organiserName.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 2: Exchange Date & Time + Budget (stacks cleanly on narrow screens so datetime-local never overflows) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor="event-date"
                    className="flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-[#2F2527]"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#5C443B] shrink-0" />
                    <span className="truncate">Exchange Date &amp; Time *</span>
                  </label>
                  <input
                    id="event-date"
                    type="datetime-local"
                    className={cn(
                      "w-full min-w-0 rounded-full bg-[#EFE0CC]/90 px-3 py-2.5 text-[11px] sm:text-xs font-semibold text-[#2F2527] border border-[#DFC9AE] shadow-[inset_0_2px_4px_rgba(92,68,59,0.08)] focus:outline-none focus:border-[#981E22] focus:bg-[#FAF1E4]",
                      errors.eventDate && "border-[#B91C1C]"
                    )}
                    {...register("eventDate")}
                  />
                </div>

                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor="event-budget"
                    className="flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-[#2F2527]"
                  >
                    <Wallet className="w-3.5 h-3.5 text-[#5C443B] shrink-0" />
                    <span className="truncate">Budget (INR) *</span>
                  </label>
                  <div className="relative flex items-center min-w-0">
                    <span className="absolute left-3.5 text-xs sm:text-sm font-extrabold text-[#981E22] pointer-events-none">
                      ₹
                    </span>
                    <input
                      id="event-budget"
                      type="number"
                      min={1}
                      max={100000}
                      placeholder="500"
                      className={cn(
                        "w-full min-w-0 rounded-full bg-[#EFE0CC]/90 pl-7 pr-3 py-2.5 text-xs sm:text-sm font-bold text-[#2F2527] border border-[#DFC9AE] shadow-[inset_0_2px_4px_rgba(92,68,59,0.08)] focus:outline-none focus:border-[#981E22] focus:bg-[#FAF1E4]",
                        errors.giftBudget && "border-[#B91C1C]"
                      )}
                      {...register("giftBudget", { valueAsNumber: true })}
                    />
                  </div>
                </div>
              </div>

              {/* Row 3: Two Parchment Toggle Cards with Ice Burst Animation */}
              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                <motion.div
                  animate={
                    joinIceKey > 0
                      ? {
                          borderColor: [
                            "#E5D1B6",
                            "#9FDDF2",
                            "#BFEAF5",
                            "#E5D1B6",
                          ],
                          scale: [1, 1.02, 1],
                        }
                      : undefined
                  }
                  transition={{ duration: 0.5 }}
                  className="relative min-w-0 rounded-[18px] bg-[#F7EBDC]/85 border border-[#E5D1B6] p-3 flex flex-col justify-between gap-2 shadow-sm"
                >
                  <div className="flex items-start gap-2">
                    <Lock className="w-3.5 h-3.5 text-[#4E3A32] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] sm:text-xs font-extrabold text-[#2F2527] leading-tight">
                        Require Join Code
                      </p>
                      <p className="text-[10px] text-[#6B564B] leading-snug mt-0.5">
                        4-digit code for privacy
                      </p>
                    </div>
                  </div>
                  <div className="relative flex justify-center">
                    <IcePopBurst burstKey={joinIceKey} />
                    <motion.button
                      type="button"
                      role="switch"
                      aria-label="Require 4-digit join code"
                      aria-checked={requireJoinCode}
                      whileTap={{ scale: 0.9 }}
                      onClick={handleToggleJoinCode}
                      className={cn(
                        "relative z-10 w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer",
                        requireJoinCode ? "bg-[#981E22]" : "bg-[#D1C4B7]"
                      )}
                    >
                      <span
                        className={cn(
                          "block w-5 h-5 rounded-full bg-[#FBF6EF] shadow transition-transform",
                          requireJoinCode ? "translate-x-5" : "translate-x-0"
                        )}
                      />
                    </motion.button>
                  </div>
                </motion.div>

                <motion.div
                  animate={
                    wishIceKey > 0
                      ? {
                          borderColor: [
                            "#E5D1B6",
                            "#9FDDF2",
                            "#BFEAF5",
                            "#E5D1B6",
                          ],
                          scale: [1, 1.02, 1],
                        }
                      : undefined
                  }
                  transition={{ duration: 0.5 }}
                  className="relative min-w-0 rounded-[18px] bg-[#F7EBDC]/85 border border-[#E5D1B6] p-3 flex flex-col justify-between gap-2 shadow-sm"
                >
                  <div className="flex items-start gap-2">
                    <Heart className="w-3.5 h-3.5 text-[#4E3A32] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] sm:text-xs font-extrabold text-[#2F2527] leading-tight">
                        Enable Wishlists
                      </p>
                      <p className="text-[10px] text-[#6B564B] leading-snug mt-0.5">
                        Let guests add gift ideas
                      </p>
                    </div>
                  </div>
                  <div className="relative flex justify-center">
                    <IcePopBurst burstKey={wishIceKey} />
                    <motion.button
                      type="button"
                      role="switch"
                      aria-label="Enable wishlists"
                      aria-checked={allowWishlist}
                      whileTap={{ scale: 0.9 }}
                      onClick={handleToggleWishlist}
                      className={cn(
                        "relative z-10 w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer",
                        allowWishlist ? "bg-[#981E22]" : "bg-[#D1C4B7]"
                      )}
                    >
                      <span
                        className={cn(
                          "block w-5 h-5 rounded-full bg-[#FBF6EF] shadow transition-transform",
                          allowWishlist ? "translate-x-5" : "translate-x-0"
                        )}
                      />
                    </motion.button>
                  </div>
                </motion.div>
              </div>

              {/* Auto-generated 4-digit PIN pill when Require Join Code is ON */}
              {requireJoinCode && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] bg-[#EFE0CC]/85 border border-[#DFC9AE] px-3.5 py-1.5">
                  <label
                    htmlFor="auto-pin"
                    className="text-[11px] font-bold text-[#5C443B]"
                  >
                    Auto-generated 4-digit PIN:
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="auto-pin"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      className="w-16 rounded-full bg-[#FAF1E4] px-2 py-1 text-center font-mono text-xs font-extrabold text-[#981E22] border border-[#DFC9AE] focus:outline-none focus:border-[#981E22]"
                      {...register("joinCode")}
                    />
                    <button
                      type="button"
                      onClick={() => setValue("joinCode", randomFourDigitPin())}
                      aria-label="Regenerate 4-digit PIN"
                      title="Regenerate 4-digit PIN"
                      className="p-1.5 rounded-full bg-[#FAF1E4] text-[#5C443B] hover:text-[#981E22] border border-[#DFC9AE] cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}

              {/* Letter Note requested by user */}
              <p className="text-center font-sans font-semibold text-[11px] sm:text-xs text-[#6B4E42] pt-0.5">
                Exchange date will reveal after the Secret Santa event ends.
              </p>
            </div>
          </motion.div>
        </div>

        {/* Bottom Crimson Envelope Pocket + Wax Seal + Friction Slide Bar */}
        <div className="relative z-20 w-full -mt-[1px]">
          <Image
            src="/images/create-envelope-bottom.png"
            alt=""
            width={880}
            height={692}
            priority
            style={{ width: "100%", height: "auto" }}
            className="block select-none pointer-events-none"
          />

          {/* Interactive Friction Slide-to-Create Bar (locked until required fields filled) */}
          <div className="absolute bottom-[7%] inset-x-[9%] z-30">
            <div
              ref={trackRef}
              onClick={() => {
                if (!canSlide) {
                  void trigger();
                  showToast("Fill all required fields to slide", "error");
                  return;
                }
                if (!submitting && !isSealed) {
                  completeSlideAutomatically();
                }
              }}
              role="button"
              tabIndex={0}
              aria-disabled={!canSlide}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (!canSlide) {
                    void trigger();
                    showToast("Fill all required fields to slide", "error");
                    return;
                  }
                  if (!submitting && !isSealed) {
                    completeSlideAutomatically();
                  }
                }
              }}
              aria-label="Slide or click to create event"
              className={cn(
                "relative h-12 sm:h-13 rounded-full bg-gradient-to-r from-[#511115]/95 via-[#6C1A1F]/90 to-[#511115]/95 border border-white/15 shadow-[inset_0_2px_6px_rgba(0,0,0,0.4),0_6px_16px_rgba(0,0,0,0.3)] flex items-center justify-between px-1.5 select-none overflow-hidden transition-opacity",
                canSlide
                  ? "cursor-pointer opacity-100"
                  : "cursor-not-allowed opacity-70"
              )}
            >
              {/* Friction glow trail growing behind the knob */}
              <motion.div
                style={{ width: trailWidth, opacity: sparkOpacity }}
                className="pointer-events-none absolute left-1 top-1 bottom-1 rounded-full bg-gradient-to-r from-[#F7D58A]/35 via-[#FBE7C9]/45 to-[#FFFFFF]/55 blur-[1px]"
              />

              {/* Draggable Cream Knob (disabled until required fields are filled) */}
              <motion.div
                style={{ x: dragX }}
                drag={canSlide && !submitting && !isSealed ? "x" : false}
                dragConstraints={{ left: 0, right: maxDrag }}
                dragElastic={0.04}
                onDragStart={() => {
                  if (!canSlide) return;
                  setIsDragging(true);
                  if (trackRef.current) {
                    setMaxDrag(Math.max(160, trackRef.current.offsetWidth - 54));
                  }
                }}
                onDrag={handleSlideDrag}
                onDragEnd={handleSlideEnd}
                onClick={(e) => {
                  if (!canSlide) {
                    e.stopPropagation();
                    void trigger();
                    showToast("Fill all required fields to slide", "error");
                  } else {
                    e.stopPropagation();
                  }
                }}
                whileDrag={{ scale: 1.07 }}
                whileTap={{ scale: canSlide ? 0.96 : 1 }}
                className={cn(
                  "relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all",
                  canSlide
                    ? "bg-gradient-to-br from-[#FBE7C9] to-[#EBC49B] text-[#3B1717] shadow-[0_2px_12px_rgba(251,231,201,0.55)] cursor-grab active:cursor-grabbing"
                    : "bg-[#D9C5B0]/70 text-[#5C443B] cursor-not-allowed"
                )}
              >
                {submitting || isSealed ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : !canSlide ? (
                  <Lock className="w-4 h-4" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}

                {(isDragging || submitting || isSealed) && (
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{
                      scale: [0.8, 1.35, 0.9],
                      opacity: [0.6, 1, 0.4],
                      rotate: [0, 35, -20],
                    }}
                    transition={{ duration: 0.55, repeat: Infinity }}
                    className="pointer-events-none absolute -top-1.5 -right-1.5 text-[#F7D58A]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </motion.span>
                )}
              </motion.div>

              <span className="absolute inset-0 flex items-center justify-center text-xs sm:text-sm font-medium text-[#F5E7D6]/90 pointer-events-none">
                {!canSlide ? (
                  <span className="text-[#F5E7D6]/70 text-xs">
                    Fill details to unlock slide
                  </span>
                ) : isSealed ? (
                  "Starting your event..."
                ) : submitting ? (
                  "Creating your event..."
                ) : (
                  <>
                    Slide to&nbsp;
                    <strong className="font-extrabold text-white">
                      Create Event
                    </strong>
                  </>
                )}
              </span>

              <span
                aria-hidden="true"
                className="pr-3.5 text-xs tracking-[0.2em] text-[#F5E7D6]/55 font-bold pointer-events-none"
              >
                &gt;&gt;&gt;
              </span>
            </div>
          </div>
        </div>
      </motion.form>
    </div>
  );
}
