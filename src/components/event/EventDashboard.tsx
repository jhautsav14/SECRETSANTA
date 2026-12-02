"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  Gift,
  Users,
  Copy,
  Check,
  MessageCircle,
  Sparkles,
  UserX,
  Search,
  ShieldAlert,
  Pencil,
  Shuffle,
  RotateCcw,
  Heart,
  UserPlus,
  X,
  Lock,
  Flag,
  ChevronDown,
  ArrowRight,
} from "lucide-react";
import type {
  AvatarId,
  CompletedPairingDto,
  PublicEventDto,
  PublicExclusionDto,
  RevealResultDto,
} from "@/types";
import {
  cn,
  formatBudget,
  formatDateTimeShort,
} from "@/lib/utils";
import { useToastStore } from "@/lib/store/toast";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AvatarBadge, Badge } from "@/components/ui/Badge";
import { AvatarPicker } from "@/components/ui/AvatarPicker";
import { CornerUserBadge } from "@/components/ui/CornerUserBadge";
import { Input, Textarea } from "@/components/ui/Input";
import { InlineRevealCard } from "@/components/event/InlineRevealCard";
import { SantaRadarCard } from "@/components/event/SantaRadarCard";
import type { AuthenticatedUserDto } from "@/services/user.service";

interface EventDashboardProps {
  initialEvent: PublicEventDto;
  initialIsOrganiser: boolean;
  initialShareJoinCode?: string | null;
  initialParticipant: {
    id: string;
    name: string;
    avatar: string;
  } | null;
  initialPairings: CompletedPairingDto[] | null;
  initialRevealedMatch?: RevealResultDto | null;
  currentUser?: AuthenticatedUserDto | null;
}

function toLocalDateTimeInputValue(dateInput: string): string {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return dateInput.slice(0, 16);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EventDashboard({
  initialEvent,
  initialIsOrganiser,
  initialShareJoinCode = null,
  initialParticipant,
  initialPairings,
  initialRevealedMatch = null,
  currentUser = null,
}: EventDashboardProps) {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);

  const [event, setEvent] = useState<PublicEventDto>(initialEvent);
  const [isOrganiser, setIsOrganiser] = useState(initialIsOrganiser);
  const [shareJoinCode, setShareJoinCode] = useState<string | null>(
    initialShareJoinCode
  );
  const [currentParticipant, setCurrentParticipant] =
    useState(initialParticipant);
  const [completedPairings, setCompletedPairings] = useState<
    CompletedPairingDto[] | null
  >(initialPairings);
  const [revealedMatch, setRevealedMatch] = useState<RevealResultDto | null>(
    initialRevealedMatch
  );
  const [exclusions, setExclusions] = useState<PublicExclusionDto[]>([]);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Expandable participants accordion + search
  const [participantsExpanded, setParticipantsExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Host Join-as-participant inline card
  const [showHostJoin, setShowHostJoin] = useState(false);
  const [hostJoinName, setHostJoinName] = useState(event.organiserName);
  const [hostJoinAvatar, setHostJoinAvatar] = useState<AvatarId>("avatar-03");
  const [hostJoinPrefs, setHostJoinPrefs] = useState("");
  const [joiningAsHost, setJoiningAsHost] = useState(false);

  // Collapsible exclusions
  const [showExclusions, setShowExclusions] = useState(false);
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [addingExclusion, setAddingExclusion] = useState(false);

  // Edit modal state (host can edit everything)
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(event.name);
  const [editOrganiserName, setEditOrganiserName] = useState(
    event.organiserName
  );
  const [editDate, setEditDate] = useState(() =>
    toLocalDateTimeInputValue(event.eventDate)
  );
  const [editBudget, setEditBudget] = useState(event.giftBudget);
  const [editMaxParticipants, setEditMaxParticipants] = useState(
    event.maxParticipants
  );
  const [editDesc, setEditDesc] = useState(event.description);
  const [editAllowWishlist, setEditAllowWishlist] = useState(
    event.allowWishlist
  );
  const [editRequireJoinCode, setEditRequireJoinCode] = useState(
    event.requiresJoinCode
  );
  const [editJoinCode, setEditJoinCode] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Draw & End state
  const [drawing, setDrawing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [endingEvent, setEndingEvent] = useState(false);

  // Organiser unlock
  const [showOrgUnlock, setShowOrgUnlock] = useState(false);
  const [orgTokenInput, setOrgTokenInput] = useState("");

  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => ""
  );

  const savedJoinPin = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return sessionStorage.getItem(`ss_join_pin_${event.slug}`);
      } catch {
        return null;
      }
    },
    () => null
  );

  const effectiveJoinPin = shareJoinCode || savedJoinPin;
  const inviteQuery =
    event.requiresJoinCode && effectiveJoinPin
      ? `?code=${encodeURIComponent(effectiveJoinPin)}`
      : "";
  const invitePath = `/join/${event.slug}${inviteQuery}`;
  const inviteUrl = origin ? `${origin}${invitePath}` : invitePath;

  const refreshEvent = useCallback(async () => {
    const res = await fetch(`/api/events/${encodeURIComponent(event.slug)}`);
    if (res.ok) {
      const data = await res.json();
      setEvent(data.event);
      setIsOrganiser(data.isOrganiser);
      if ("shareJoinCode" in data) {
        setShareJoinCode(data.shareJoinCode ?? null);
      }
      setCurrentParticipant(data.currentParticipant);
      setCompletedPairings(data.completedPairings ?? null);
      if ("revealedMatch" in data) {
        setRevealedMatch(data.revealedMatch ?? null);
      }
    }
  }, [event.slug]);

  // Live background sync while waiting for host to draw names (or new guests joining)
  useEffect(() => {
    if (event.status !== "OPEN") return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        void refreshEvent();
      }
    }, 4500);
    return () => clearInterval(timer);
  }, [event.status, refreshEvent]);

  const loadExclusions = useCallback(async () => {
    if (!isOrganiser) return;
    const res = await fetch(
      `/api/events/${encodeURIComponent(event.slug)}/exclusions`
    );
    if (res.ok) {
      const data = await res.json();
      setExclusions(data.exclusions);
    }
  }, [event.slug, isOrganiser]);

  useEffect(() => {
    if (!isOrganiser) return;
    let active = true;
    fetch(`/api/events/${encodeURIComponent(event.slug)}/exclusions`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.exclusions) {
          setExclusions(data.exclusions);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [event.slug, isOrganiser]);

  async function copyInviteLink() {
    await navigator.clipboard.writeText(inviteUrl);
    setCopiedInvite(true);
    showToast("Invite link copied!", "success");
    setTimeout(() => setCopiedInvite(false), 2500);
  }

  function shareOnWhatsApp() {
    const text = `Join "${event.name}" Secret Santa! Estimated budget: ${formatBudget(
      event.giftBudget,
      event.currency
    )} — ${inviteUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleJoinAsHost(e: React.FormEvent) {
    e.preventDefault();
    setJoiningAsHost(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.slug)}/join`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: hostJoinName,
            avatar: hostJoinAvatar,
            giftPreferences: hostJoinPrefs,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not join event", "error");
        return;
      }
      setShowHostJoin(false);
      setParticipantsExpanded(true);
      showToast(`You joined as ${json.participant.name}!`, "success");
      await refreshEvent();
    } finally {
      setJoiningAsHost(false);
    }
  }

  async function handleKickParticipant(participantId: string, name: string) {
    const res = await fetch(
      `/api/events/${encodeURIComponent(
        event.slug
      )}/participants/${encodeURIComponent(participantId)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      const json = await res.json();
      showToast(json.error || "Could not kick participant", "error");
      return;
    }
    showToast(`Removed ${name} from the event`, "info");
    await refreshEvent();
    await loadExclusions();
  }

  async function handleAddExclusion(e: React.FormEvent) {
    e.preventDefault();
    if (!p1 || !p2) {
      showToast("Pick two people", "error");
      return;
    }
    setAddingExclusion(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.slug)}/exclusions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            participantId: p1,
            excludedParticipantId: p2,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not add exclusion", "error");
        return;
      }
      setP1("");
      setP2("");
      showToast("Exclusion saved", "success");
      await loadExclusions();
    } finally {
      setAddingExclusion(false);
    }
  }

  async function handleDeleteExclusion(id: string) {
    const res = await fetch(
      `/api/events/${encodeURIComponent(
        event.slug
      )}/exclusions?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      showToast("Exclusion removed", "info");
      await loadExclusions();
    }
  }

  function openEditModal() {
    setEditName(event.name);
    setEditOrganiserName(event.organiserName);
    setEditDate(toLocalDateTimeInputValue(event.eventDate));
    setEditBudget(event.giftBudget);
    setEditMaxParticipants(event.maxParticipants);
    setEditDesc(event.description);
    setEditAllowWishlist(event.allowWishlist);
    setEditRequireJoinCode(event.requiresJoinCode);
    setEditJoinCode(effectiveJoinPin ?? "");
    setEditing(true);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editName,
            organiserName: editOrganiserName,
            eventDate: editDate,
            giftBudget: Number(editBudget),
            maxParticipants: Number(editMaxParticipants),
            description: editDesc,
            allowWishlist: editAllowWishlist,
            requireJoinCode: editRequireJoinCode,
            joinCode: editRequireJoinCode ? editJoinCode : "",
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not update event", "error");
        return;
      }
      try {
        if (!editRequireJoinCode) {
          sessionStorage.removeItem(`ss_join_pin_${event.slug}`);
          setShareJoinCode(null);
        } else if (json.joinCode) {
          sessionStorage.setItem(`ss_join_pin_${event.slug}`, json.joinCode);
          setShareJoinCode(json.joinCode);
        }
      } catch {
        // Ignore storage errors
      }
      setEvent(json.event);
      setEditing(false);
      showToast("Event updated!", "success");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleRunDraw() {
    setDrawing(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.slug)}/draw`,
        { method: "POST" }
      );
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not complete draw", "error");
        return;
      }
      showToast("Names drawn! Guests can now tap to reveal.", "success");
      await refreshEvent();
    } finally {
      setDrawing(false);
    }
  }

  async function handleResetDraw() {
    setResetting(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.slug)}/draw`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not reset draw", "error");
        return;
      }
      showToast("Draw reset", "info");
      await refreshEvent();
    } finally {
      setResetting(false);
    }
  }

  async function handleEndEvent() {
    setEndingEvent(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.slug)}/end`,
        { method: "POST" }
      );
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not end event", "error");
        return;
      }
      setCompletedPairings(json.pairings);
      showToast("Event ended! Final pairings unlocked.", "success");
      await refreshEvent();
    } finally {
      setEndingEvent(false);
    }
  }

  async function handleOrganiserUnlock(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/organiser/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: event.slug,
        organiserToken: orgTokenInput,
      }),
    });
    if (!res.ok) {
      showToast("Invalid organiser key", "error");
      return;
    }
    setShowOrgUnlock(false);
    setOrgTokenInput("");
    showToast("Host controls unlocked!", "success");
    router.refresh();
    await refreshEvent();
  }

  const isDrawn = event.status === "DRAWN";
  const isCompleted = event.status === "COMPLETED";
  const canStartDraw = event.participantCount > 3;
  const revealedCount = event.participants.filter((p) => p.hasRevealed).length;
  const filteredParticipants = event.participants.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#FCF2E9] flex flex-col items-center">
      {/* Seamless Red Top Header Band + Centered Santa Gift Shutter Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 bg-[#9A171E] h-[calc(min(100vw,540px)*0.295)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[540px] aspect-[655/1024] sm:[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
      >
        <Image
          src="/images/event-shutter-bg.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 540px) 100vw, 540px"
          className="object-cover object-top select-none"
        />
      </div>

      {/* Main Content sitting below Santa's hat & peeking nose */}
      <div className="relative z-10 w-full max-w-[500px] px-4 pt-5 pb-12 space-y-4">
        <div className="flex items-center justify-between gap-2 min-h-[34px]">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-sm px-3 py-1.5 text-xs font-extrabold text-white border border-white/20 hover:bg-white/25 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Link>
          <CornerUserBadge
            user={currentUser}
            participant={currentParticipant}
            isOrganiser={isOrganiser}
            tone="dark"
          />
        </div>

        {/* Positioned cleanly below Santa's face & beside/below the little gift box */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="pt-[clamp(145px,36vw,195px)] space-y-4"
        >
          {/* Event Header Card */}
          <Card tone="white" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={isCompleted ? "gold" : isDrawn ? "mint" : "coral"}
                >
                  <Sparkles className="w-3 h-3" />
                  {isCompleted
                    ? "Event Ended"
                    : isDrawn
                    ? "Names Drawn"
                    : "Open"}
                </Badge>
                {event.requiresJoinCode && (
                  <Badge tone="snow">
                    <Lock className="w-3 h-3" />
                    {effectiveJoinPin
                      ? `PIN: ${effectiveJoinPin}`
                      : "4-Digit PIN"}
                  </Badge>
                )}
              </div>

              {isOrganiser && !isCompleted && (
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white px-3.5 py-1.5 rounded-full bg-[#2D2B2C] cursor-pointer hover:bg-[#1E1C1D] transition-colors shadow-sm"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
              )}
            </div>

            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-coral">
                Event
              </p>
              <h1 className="font-display text-4xl sm:text-[42px] tracking-[0.02em] uppercase text-[#2B2929] leading-[0.95] break-words">
                {event.name}
              </h1>
              <p className="text-xs font-bold text-[#2B2929]/70 break-words">
                Hosted by{" "}
                <span className="text-[#2B2929] font-extrabold">
                  {event.organiserName}
                </span>
              </p>
              {event.description && (
                <p className="text-sm text-[#2B2929]/80 pt-1 break-words">
                  {event.description}
                </p>
              )}
            </div>

            {/* Date & Time, Budget, Guest — Cold Frosted Glass Tiles */}
            <div className="grid grid-cols-3 gap-2 min-w-0">
              <div className="min-w-0 rounded-[18px] bg-[#E8F6FC]/60 backdrop-blur-md border border-white/80 p-2 sm:p-2.5 text-center shadow-sm">
                <Calendar className="w-4 h-4 text-[#2B6C8F] mx-auto mb-0.5" />
                <p className="text-[10px] font-bold uppercase text-[#2B2929]/55">
                  Date &amp; Time
                </p>
                <p className="text-[11px] font-extrabold text-[#2B2929] leading-snug break-words">
                  {formatDateTimeShort(event.eventDate)}
                </p>
              </div>
              <div className="min-w-0 rounded-[18px] bg-[#EAF4FF]/65 backdrop-blur-md border border-white/80 p-2 sm:p-2.5 text-center shadow-sm">
                <Gift className="w-4 h-4 text-[#C54E4B] mx-auto mb-0.5" />
                <p className="text-[10px] font-bold uppercase text-[#2B2929]/55">
                  Budget
                </p>
                <p className="text-sm font-extrabold text-[#2B2929] break-words">
                  {formatBudget(event.giftBudget, event.currency)}
                </p>
              </div>
              <div className="min-w-0 rounded-[18px] bg-[#E3F5EE]/65 backdrop-blur-md border border-white/80 p-2 sm:p-2.5 text-center shadow-sm">
                <Users className="w-4 h-4 text-emerald-800 mx-auto mb-0.5" />
                <p className="text-[10px] font-bold uppercase text-[#2B2929]/55">
                  Guest
                </p>
                <p className="text-sm font-extrabold text-[#2B2929]">
                  {event.participantCount} / {event.maxParticipants}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-bold text-[#2B2929]/65">
              <span>
                Wishlists: {event.allowWishlist ? "Enabled" : "Disabled"}
              </span>
              <span>
                {event.requiresJoinCode
                  ? "Invite link includes 4-digit PIN"
                  : "Open invite link"}
              </span>
            </div>

            {/* Copy Link & Send to WhatsApp — Frosted Cold Glass */}
            {event.status === "OPEN" && (
              <div className="min-w-0 rounded-[20px] bg-white/45 backdrop-blur-md border border-white/75 p-3 space-y-2">
                <div className="min-w-0 rounded-full bg-white/70 border border-white/85 px-3.5 py-2 text-xs font-bold text-[#2B2929]/80 truncate shadow-inner">
                  {inviteUrl}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={copyInviteLink}
                    className="min-w-0 whitespace-nowrap"
                  >
                    {copiedInvite ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="mint"
                    size="sm"
                    onClick={shareOnWhatsApp}
                    className="min-w-0 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>WhatsApp</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Join as Participant + Reveal/Wishlist Actions */}
            <div className="flex flex-wrap gap-2 min-w-0">
              {event.status === "OPEN" && !currentParticipant && isOrganiser && (
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  onClick={() => setShowHostJoin((v) => !v)}
                >
                  <UserPlus className="w-4 h-4 text-coral shrink-0" />
                  <span className="truncate">
                    {showHostJoin ? "Close Join Form" : "Join as Participant"}
                  </span>
                </Button>
              )}
              {event.status === "OPEN" && !currentParticipant && !isOrganiser && (
                <Link
                  href={`/join/${encodeURIComponent(event.slug)}`}
                  className="w-full sm:flex-1 min-w-0"
                >
                  <Button fullWidth>
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span className="truncate">Join as Participant</span>
                  </Button>
                </Link>
              )}
              {currentParticipant && event.allowWishlist && (
                <Link
                  href={`/wishlist?event=${encodeURIComponent(event.slug)}`}
                  className="w-full sm:flex-1 min-w-0"
                >
                  <Button variant="secondary" fullWidth className="min-w-0">
                    <Heart className="w-4 h-4 text-coral shrink-0" />
                    <span className="truncate">
                      Wishlist ({currentParticipant.name})
                    </span>
                  </Button>
                </Link>
              )}
            </div>
          </Card>

          {/* Inline Wrapped Gift "Tap to Reveal" Card (Single-screen, updates live without refresh) */}
          <InlineRevealCard
            eventSlug={event.slug}
            eventStatus={event.status}
            isParticipant={Boolean(currentParticipant)}
            initialRevealedMatch={revealedMatch}
            onRevealed={() => void refreshEvent()}
          />

          {/* Single-Container Real-Time 2 km Santa Radar */}
          <SantaRadarCard
            slug={event.slug}
            isParticipant={Boolean(currentParticipant)}
          />

          {/* Host Inline Join as Participant Form */}
          <AnimatePresence>
            {showHostJoin && event.status === "OPEN" && !currentParticipant && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <Card tone="blush" className="space-y-3">
                  <h2 className="font-display text-2xl tracking-[0.02em] uppercase text-[#2B2929]">
                    Join as Participant
                  </h2>
                  <form onSubmit={handleJoinAsHost} className="space-y-3">
                    <AvatarPicker
                      value={hostJoinAvatar}
                      onChange={(id) => setHostJoinAvatar(id)}
                    />
                    <Input
                      label="Your Name"
                      value={hostJoinName}
                      onChange={(e) => setHostJoinName(e.target.value)}
                      required
                    />
                    <Input
                      label="Gift Preferences (Optional)"
                      placeholder="Coffee, cozy socks..."
                      value={hostJoinPrefs}
                      onChange={(e) => setHostJoinPrefs(e.target.value)}
                    />
                    <Button type="submit" fullWidth loading={joiningAsHost}>
                      Confirm Join
                    </Button>
                  </form>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Final Summary ONLY after event ends */}
          {isCompleted && completedPairings && (
            <Card tone="mint" className="space-y-3">
              <div className="space-y-1">
                <Badge tone="mint">Exchange Complete</Badge>
                <h2 className="font-display text-2xl tracking-[0.02em] uppercase text-[#2B2929]">
                  Final Secret Santa Summary
                </h2>
              </div>
              <div className="space-y-2">
                {completedPairings.map((pair, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-[18px] bg-snow-white/95 p-3 text-sm font-extrabold text-dark-cocoa"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AvatarBadge avatar={pair.giverAvatar} size="sm" />
                      <span className="truncate">{pair.giverName}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-coral shrink-0" />
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate">{pair.receiverName}</span>
                      <AvatarBadge avatar={pair.receiverAvatar} size="sm" />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Expandable Participants Count Accordion + Search + Kick */}
          <Card tone="white" padded={false} className="overflow-hidden">
            <button
              type="button"
              onClick={() => setParticipantsExpanded((v) => !v)}
              aria-expanded={participantsExpanded}
              className="w-full p-5 flex items-center justify-between gap-3 cursor-pointer hover:bg-warm-blush/35 transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-warm-blush flex items-center justify-center text-coral">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="font-display text-2xl tracking-[0.02em] uppercase text-[#2B2929]">
                    Participants ({event.participantCount})
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {(isDrawn || isCompleted) && (
                  <Badge tone="mint">
                    {revealedCount}/{event.participantCount}
                  </Badge>
                )}
                <ChevronDown
                  className={cn(
                    "w-5 h-5 text-dark-cocoa/65 transition-transform duration-200",
                    participantsExpanded && "rotate-180"
                  )}
                />
              </div>
            </button>

            <AnimatePresence initial={false}>
              {participantsExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5 space-y-3 border-t border-blush-pink/40 pt-3.5">
                    {event.participants.length > 0 && (
                      <div className="relative">
                        <Search className="w-4 h-4 text-dark-cocoa/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          placeholder="Search participants..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full rounded-full bg-white/65 backdrop-blur-md border border-white/80 pl-10 pr-4 py-2.5 text-sm font-semibold text-[#2B2929] placeholder:text-[#2B2929]/45 focus:outline-none focus:ring-2 focus:ring-[#9FDDF2]"
                        />
                      </div>
                    )}

                    {event.participants.length === 0 ? (
                      <div className="rounded-[18px] bg-white/50 border border-white/75 p-4 text-center space-y-1">
                        <p className="font-extrabold text-sm text-[#2B2929]">
                          No participants yet
                        </p>
                        <p className="text-xs text-[#2B2929]/65">
                          Share your link or tap Join as Participant!
                        </p>
                      </div>
                    ) : filteredParticipants.length === 0 ? (
                      <p className="text-center text-xs font-bold text-[#2B2929]/60 py-3">
                        No guests match &ldquo;{searchQuery}&rdquo;
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {filteredParticipants.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-3 rounded-[18px] bg-white/55 backdrop-blur-md border border-white/80 p-2.5 px-3 shadow-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <AvatarBadge avatar={p.avatar} size="sm" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="font-extrabold text-sm text-dark-cocoa truncate">
                                    {p.name}
                                  </p>
                                  {currentParticipant?.id === p.id && (
                                    <Badge tone="coral">You</Badge>
                                  )}
                                </div>
                                {p.giftPreferences && (
                                  <p className="text-[11px] text-dark-cocoa/60 truncate">
                                    {p.giftPreferences}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {(isDrawn || isCompleted) && (
                                <Badge tone={p.hasRevealed ? "mint" : "blush"}>
                                  {p.hasRevealed ? "Opened" : "Waiting"}
                                </Badge>
                              )}
                              {isOrganiser && event.status === "OPEN" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleKickParticipant(p.id, p.name)
                                  }
                                  aria-label={`Kick ${p.name}`}
                                  title={`Kick ${p.name}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-snow-white text-xs font-bold text-coral hover:bg-coral hover:text-snow-white transition-colors cursor-pointer"
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                  Kick
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>

          {/* Host Draw & Event Lifecycle Controls */}
          {isOrganiser ? (
            <div className="space-y-3">
              {event.status === "OPEN" && event.participants.length >= 2 && (
                <Card tone="snow" padded={false} className="p-4">
                  <button
                    type="button"
                    onClick={() => setShowExclusions((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-extrabold text-dark-cocoa cursor-pointer"
                  >
                    <span>
                      Optional Exclusion Rules ({exclusions.length})
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 transition-transform",
                        showExclusions && "rotate-180"
                      )}
                    />
                  </button>

                  {showExclusions && (
                    <div className="pt-3 space-y-3">
                      <form
                        onSubmit={handleAddExclusion}
                        className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 min-w-0"
                      >
                        <select
                          aria-label="Person"
                          value={p1}
                          onChange={(e) => setP1(e.target.value)}
                          className="w-full min-w-0 rounded-[14px] bg-snow-white px-3 py-2 text-xs font-bold text-dark-cocoa"
                        >
                          <option value="">Person...</option>
                          {event.participants.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Cannot draw"
                          value={p2}
                          onChange={(e) => setP2(e.target.value)}
                          className="w-full min-w-0 rounded-[14px] bg-snow-white px-3 py-2 text-xs font-bold text-dark-cocoa"
                        >
                          <option value="">Cannot draw...</option>
                          {event.participants.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="submit"
                          size="sm"
                          variant="secondary"
                          loading={addingExclusion}
                        >
                          Add
                        </Button>
                      </form>

                      {exclusions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {exclusions.map((ex) => (
                            <span
                              key={ex.id}
                              className="inline-flex items-center gap-1.5 rounded-full bg-snow-white px-3 py-1 text-xs font-bold"
                            >
                              {ex.participantName} ↛{" "}
                              {ex.excludedParticipantName}
                              <button
                                type="button"
                                onClick={() => handleDeleteExclusion(ex.id)}
                                className="text-dark-cocoa/50 hover:text-coral cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              )}

              {event.status === "OPEN" && (
                <Card tone="blush" className="space-y-3">
                  <div className="space-y-0.5">
                    <h2 className="font-display text-2xl tracking-[0.02em] uppercase text-[#2B2929]">
                      Draw Names
                    </h2>
                    <p className="text-xs text-dark-cocoa/70">
                      4+ guests needed · Guests tap to reveal after drawing.
                    </p>
                  </div>
                  <Button
                    type="button"
                    fullWidth
                    size="lg"
                    disabled={!canStartDraw}
                    loading={drawing}
                    onClick={handleRunDraw}
                  >
                    <Shuffle className="w-4 h-4" />
                    Draw Names
                  </Button>
                  {!canStartDraw && (
                    <p className="text-xs font-bold text-coral text-center flex items-center justify-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Need {4 - event.participantCount} more guest
                      {4 - event.participantCount === 1 ? "" : "s"}
                    </p>
                  )}
                </Card>
              )}

              {isDrawn && (
                <Card tone="blush" className="space-y-3">
                  <div className="space-y-0.5">
                    <h2 className="font-display text-2xl tracking-[0.02em] uppercase text-[#2B2929]">
                      Exchange In Progress
                    </h2>
                    <p className="text-xs text-dark-cocoa/70">
                      Summary unlocks{" "}
                      <strong>{formatDateTimeShort(event.eventDate)}</strong>
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Button
                      type="button"
                      fullWidth
                      loading={endingEvent}
                      onClick={handleEndEvent}
                    >
                      <Flag className="w-4 h-4" />
                      End Event
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      fullWidth
                      loading={resetting}
                      onClick={handleResetDraw}
                    >
                      <RotateCcw className="w-4 h-4" />
                      Reset Draw
                    </Button>
                  </div>
                </Card>
              )}
            </div>
          ) : (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setShowOrgUnlock((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-dark-cocoa/55 hover:text-coral cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Host controls
              </button>

              {showOrgUnlock && (
                <Card tone="white" className="mt-3 text-left">
                  <form onSubmit={handleOrganiserUnlock} className="flex gap-2">
                    <Input
                      placeholder="Paste host token..."
                      value={orgTokenInput}
                      onChange={(e) => setOrgTokenInput(e.target.value)}
                    />
                    <Button type="submit" size="sm">
                      Unlock
                    </Button>
                  </form>
                </Card>
              )}
            </div>
          )}
        </motion.div>
      </div>

      {/* Edit Event Modal */}
      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-dark-cocoa/35 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              className="w-full max-w-md"
            >
              <Card tone="white" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl tracking-[0.02em] uppercase text-[#2B2929]">
                    Edit Event
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="p-1.5 rounded-full hover:bg-warm-blush cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveEdit} className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    <Input
                      label="Event Name"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      required
                    />
                    <Input
                      label="Host Name"
                      value={editOrganiserName}
                      onChange={(e) => setEditOrganiserName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Input
                      type="datetime-local"
                      label="Date & Time"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      required
                    />
                    <Input
                      type="number"
                      label="Budget (₹)"
                      value={editBudget}
                      onChange={(e) => setEditBudget(Number(e.target.value))}
                      min={1}
                      required
                    />
                  </div>
                  <Input
                    type="number"
                    label="Max Participants"
                    value={editMaxParticipants}
                    onChange={(e) =>
                      setEditMaxParticipants(Number(e.target.value))
                    }
                    min={Math.max(4, event.participantCount)}
                    max={100}
                    required
                  />
                  <Textarea
                    label="Event Note"
                    rows={2}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    placeholder="Add gift theme or party details..."
                  />
                  <label className="flex items-center justify-between rounded-[14px] bg-white/60 border border-white/85 px-3.5 py-2.5 text-xs font-extrabold text-[#2B2929] cursor-pointer">
                    <span>Enable Guest Wishlists</span>
                    <input
                      type="checkbox"
                      checked={editAllowWishlist}
                      onChange={(e) => setEditAllowWishlist(e.target.checked)}
                      className="accent-[#C54E4B] w-4 h-4"
                    />
                  </label>
                  <div className="rounded-[14px] bg-white/60 border border-white/85 px-3.5 py-2.5 space-y-2">
                    <label className="flex items-center justify-between text-xs font-extrabold text-[#2B2929] cursor-pointer">
                      <span>Require 4-Digit Join Code</span>
                      <input
                        type="checkbox"
                        checked={editRequireJoinCode}
                        onChange={(e) =>
                          setEditRequireJoinCode(e.target.checked)
                        }
                        className="accent-[#C54E4B] w-4 h-4"
                      />
                    </label>
                    {editRequireJoinCode && (
                      <Input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="4-digit PIN (leave blank to keep/auto)"
                        value={editJoinCode}
                        onChange={(e) =>
                          setEditJoinCode(e.target.value.replace(/\D/g, ""))
                        }
                      />
                    )}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button
                      type="button"
                      variant="secondary"
                      fullWidth
                      onClick={() => setEditing(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" fullWidth loading={savingEdit}>
                      Save Changes
                    </Button>
                  </div>
                </form>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
