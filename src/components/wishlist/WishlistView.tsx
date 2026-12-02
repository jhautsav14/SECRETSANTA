"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Heart,
  Plus,
  Trash2,
  ExternalLink,
  Gift,
  Lock,
  KeyRound,
  Sparkles,
} from "lucide-react";
import {
  wishlistItemSchema,
  type WishlistItemInput,
} from "@/lib/validations/schemas";
import type { PublicWishlistItemDto, WishlistPriority } from "@/types";
import { cn, formatBudget, formatDateShort } from "@/lib/utils";
import { useToastStore } from "@/lib/store/toast";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AvatarBadge, Badge, Skeleton } from "@/components/ui/Badge";
import { Input, Textarea } from "@/components/ui/Input";
import { BackHomeLink } from "@/components/ui/BackHomeLink";

interface WishlistDashboardData {
  participant: {
    id: string;
    name: string;
    avatar: string;
    giftPreferences: string | null;
  };
  event: {
    id: string;
    name: string;
    slug: string;
    eventDate: string;
    giftBudget: number;
    currency: string;
    status: string;
    allowWishlist: boolean;
  };
  myWishlist: PublicWishlistItemDto[];
  recipient: {
    id: string;
    name: string;
    avatar: string;
    giftPreferences: string | null;
    wishlistItems: PublicWishlistItemDto[];
  } | null;
}

const priorityBadgeTone: Record<WishlistPriority, "coral" | "gold" | "snow"> = {
  HIGH: "coral",
  MEDIUM: "gold",
  LOW: "snow",
};

export function WishlistView() {
  const searchParams = useSearchParams();
  const eventSlug = searchParams.get("event") ?? undefined;
  const showToast = useToastStore((s) => s.showToast);

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<WishlistDashboardData | null>(null);
  const [passInput, setPassInput] = useState("");
  const [authenticating, setAuthenticating] = useState(false);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState<"mine" | "recipient">("mine");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<WishlistItemInput>({
    resolver: zodResolver(wishlistItemSchema) as Resolver<WishlistItemInput>,
    defaultValues: {
      title: "",
      description: "",
      productUrl: "",
      priority: "MEDIUM",
    },
  });

  const loadWishlist = useCallback(async () => {
    const query = eventSlug ? `?event=${encodeURIComponent(eventSlug)}` : "";
    const res = await fetch(`/api/wishlist${query}`);
    if (res.ok) {
      const json: WishlistDashboardData = await res.json();
      setData(json);
    } else {
      setData(null);
    }
    setLoading(false);
  }, [eventSlug]);

  useEffect(() => {
    let active = true;
    const query = eventSlug ? `?event=${encodeURIComponent(eventSlug)}` : "";
    fetch(`/api/wishlist${query}`)
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const json: WishlistDashboardData = await res.json();
          setData(json);
        } else {
          setData(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventSlug]);

  async function handleSignInPass(e: React.FormEvent) {
    e.preventDefault();
    if (!passInput.trim()) return;
    setAuthenticating(true);
    try {
      const res = await fetch("/api/participant/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken: passInput.trim() }),
      });
      if (!res.ok) {
        const json = await res.json();
        showToast(json.error || "Invalid participant pass", "error");
        return;
      }
      setPassInput("");
      showToast("Participant pass verified!", "success");
      await loadWishlist();
    } finally {
      setAuthenticating(false);
    }
  }

  async function handleAddItem(values: WishlistItemInput) {
    setAdding(true);
    try {
      const query = eventSlug ? `?event=${encodeURIComponent(eventSlug)}` : "";
      const res = await fetch(`/api/wishlist${query}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not add gift idea", "error");
        return;
      }
      reset();
      showToast("Added to your wishlist!", "success");
      await loadWishlist();
    } finally {
      setAdding(false);
    }
  }

  async function handleDeleteItem(itemId: string) {
    const query = eventSlug ? `?event=${encodeURIComponent(eventSlug)}` : "";
    const res = await fetch(
      `/api/wishlist/${encodeURIComponent(itemId)}${query}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      showToast("Removed from wishlist", "info");
      await loadWishlist();
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 pt-6 space-y-4">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-md px-4 py-6 space-y-5">
        <BackHomeLink />
        <div className="text-center space-y-2">
          <div className="relative w-36 h-36 mx-auto rounded-[28px] overflow-hidden shadow-clay-soft bg-warm-blush">
            <Image
              src="/illustrations/clay-christmas-tree.jpg"
              alt="Christmas tree"
              fill
              sizes="144px"
              className="object-cover"
            />
          </div>
          <Badge tone="coral">
            <Heart className="w-3.5 h-3.5" />
            Private Wishlists
          </Badge>
          <h1 className="font-display text-4xl tracking-[0.02em] uppercase text-[#2B2929]">
            Sign in with Your Pass
          </h1>
          <p className="text-sm text-dark-cocoa/70">
            Paste your Participant Access Pass to edit your wishlist or peek at
            your recipient&apos;s ideas.
          </p>
        </div>

        <Card tone="white">
          <form onSubmit={handleSignInPass} className="space-y-4">
            <Input
              label="Participant Access Pass"
              placeholder="Paste your access token..."
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
            />
            <Button type="submit" fullWidth loading={authenticating}>
              Open My Wishlist
            </Button>
          </form>
        </Card>

        <div className="text-center text-xs font-bold text-dark-cocoa/65">
          Haven&apos;t joined an event yet?{" "}
          <Link href="/join" className="text-coral underline">
            Join with an event code
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 space-y-5">
      <BackHomeLink
        href={`/event/${encodeURIComponent(data.event.slug)}`}
        label="Back to Event"
      />
      {/* Header Identity Card */}
      <Card tone="white" className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <AvatarBadge avatar={data.participant.avatar} size="md" />
          <div className="min-w-0">
            <p className="font-extrabold text-base text-dark-cocoa truncate">
              {data.participant.name}
            </p>
            <Link
              href={`/event/${encodeURIComponent(data.event.slug)}`}
              className="text-xs font-bold text-coral hover:underline truncate block"
            >
              {data.event.name} ·{" "}
              {formatBudget(data.event.giftBudget, data.event.currency)}
            </Link>
          </div>
        </div>
        <Badge tone="snow">{formatDateShort(data.event.eventDate)}</Badge>
      </Card>

      {/* Segmented Switcher */}
      <div className="grid grid-cols-2 gap-2 rounded-full bg-snow-white/85 p-1.5 shadow-clay-soft">
        <button
          type="button"
          onClick={() => setTab("mine")}
          className={cn(
            "py-2.5 px-4 rounded-full text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5",
            tab === "mine"
              ? "bg-coral text-snow-white shadow-coral-pill"
              : "text-dark-cocoa/70 hover:text-dark-cocoa"
          )}
        >
          <Heart className="w-3.5 h-3.5" />
          My Wishlist ({data.myWishlist.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("recipient")}
          className={cn(
            "py-2.5 px-4 rounded-full text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5",
            tab === "recipient"
              ? "bg-coral text-snow-white shadow-coral-pill"
              : "text-dark-cocoa/70 hover:text-dark-cocoa"
          )}
        >
          <Gift className="w-3.5 h-3.5" />
          {data.recipient ? `${data.recipient.name}'s List` : "Recipient's List"}
        </button>
      </div>

      {tab === "mine" ? (
        <div className="space-y-4">
          {!data.event.allowWishlist ? (
            <Card tone="blush" className="text-center space-y-2">
              <p className="font-extrabold text-dark-cocoa">
                Wishlists are disabled for this event
              </p>
              <p className="text-xs text-dark-cocoa/70">
                The organiser kept gift selection a total surprise!
              </p>
            </Card>
          ) : (
            <>
              {/* Add Gift Form */}
              <Card tone="white" className="space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-coral" />
                  <h2 className="font-display text-3xl tracking-[0.02em] uppercase text-[#2B2929]">
                    Add a Gift Idea
                  </h2>
                </div>
                <form
                  onSubmit={handleSubmit(handleAddItem)}
                  className="space-y-3.5"
                >
                  <Input
                    label="Gift Idea or Product Name"
                    placeholder="e.g. Ceramic Pour-Over Kettle"
                    error={errors.title?.message}
                    {...register("title")}
                  />

                  <Input
                    type="url"
                    label="Product Link (Optional)"
                    placeholder="https://example.com/product"
                    error={errors.productUrl?.message}
                    {...register("productUrl")}
                  />

                  <Textarea
                    label="Size, Color, or Notes (Optional)"
                    rows={2}
                    placeholder="Matte white or sage green!"
                    error={errors.description?.message}
                    {...register("description")}
                  />

                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-dark-cocoa/90 pl-1">
                      Priority
                    </label>
                    <select
                      className="w-full rounded-[18px] bg-warm-blush/70 px-4 py-3 text-sm font-bold text-dark-cocoa focus:outline-none focus:ring-2 focus:ring-soft-coral"
                      {...register("priority")}
                    >
                      <option value="HIGH">High — Would love this most!</option>
                      <option value="MEDIUM">Medium — Great option</option>
                      <option value="LOW">Low — Nice bonus idea</option>
                    </select>
                  </div>

                  <Button type="submit" fullWidth loading={adding}>
                    <Plus className="w-4 h-4" />
                    Add to My Wishlist
                  </Button>
                </form>
              </Card>

              {/* My Items List */}
              {data.myWishlist.length === 0 ? (
                <Card tone="blush" className="text-center space-y-2 py-7">
                  <p className="font-extrabold text-dark-cocoa">
                    Your wishlist is empty
                  </p>
                  <p className="text-xs text-dark-cocoa/70">
                    Add a few hints above — only your Secret Santa will ever see
                    them!
                  </p>
                </Card>
              ) : (
                <div className="space-y-2.5">
                  {data.myWishlist.map((item) => (
                    <Card
                      key={item.id}
                      tone="white"
                      padded={false}
                      className="p-4 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-extrabold text-sm text-dark-cocoa">
                            {item.title}
                          </p>
                          <Badge tone={priorityBadgeTone[item.priority]}>
                            {item.priority}
                          </Badge>
                        </div>
                        {item.description && (
                          <p className="text-xs text-dark-cocoa/70">
                            {item.description}
                          </p>
                        )}
                        {item.productUrl && (
                          <a
                            href={item.productUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-extrabold text-coral hover:underline pt-0.5"
                          >
                            View Product
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="w-8 h-8 rounded-full bg-warm-blush text-dark-cocoa/55 hover:text-coral hover:bg-rose-50 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {!data.recipient ? (
            <Card tone="snow" className="text-center space-y-4 py-7">
              <div className="w-12 h-12 mx-auto rounded-full bg-snow-white flex items-center justify-center text-coral shadow-clay-soft">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-3xl tracking-[0.02em] uppercase text-[#2B2929]">
                  Match Not Revealed Yet
                </h2>
                <p className="text-xs text-dark-cocoa/70 max-w-xs mx-auto">
                  Only an assigned Santa who has unlocked their 6-character code
                  can see their recipient&apos;s wishlist.
                </p>
              </div>
              <Link
                href={`/reveal?event=${encodeURIComponent(data.event.slug)}`}
                className="block"
              >
                <Button fullWidth>
                  <KeyRound className="w-4 h-4" />
                  Enter Secret Code
                </Button>
              </Link>
            </Card>
          ) : (
            <Card tone="white" className="space-y-4">
              <div className="flex items-center gap-3">
                <AvatarBadge avatar={data.recipient.avatar} size="lg" />
                <div>
                  <Badge tone="mint">Your Recipient</Badge>
                  <h2 className="font-display text-4xl tracking-[0.02em] uppercase text-[#2B2929]">
                    {data.recipient.name}
                  </h2>
                </div>
              </div>

              {data.recipient.giftPreferences && (
                <div className="rounded-[18px] bg-warm-blush p-3.5 text-xs font-semibold text-dark-cocoa/80">
                  <span className="font-extrabold text-dark-cocoa">
                    Preferences:{" "}
                  </span>
                  {data.recipient.giftPreferences}
                </div>
              )}

              {data.recipient.wishlistItems.length === 0 ? (
                <div className="rounded-[20px] bg-warm-blush/70 p-6 text-center space-y-1">
                  <p className="font-extrabold text-sm text-dark-cocoa">
                    No wishlist items yet
                  </p>
                  <p className="text-xs text-dark-cocoa/65">
                    {data.recipient.name} hasn&apos;t added any specific gift
                    ideas yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.recipient.wishlistItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[18px] bg-warm-blush/75 p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-extrabold text-sm text-dark-cocoa">
                          {item.title}
                        </p>
                        <Badge tone={priorityBadgeTone[item.priority]}>
                          {item.priority}
                        </Badge>
                      </div>
                      {item.description && (
                        <p className="text-xs text-dark-cocoa/70">
                          {item.description}
                        </p>
                      )}
                      {item.productUrl && (
                        <a
                          href={item.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-extrabold text-coral hover:underline pt-1"
                        >
                          Open Gift Link
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
