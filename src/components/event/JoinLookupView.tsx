"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, KeyRound, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { BackHomeLink } from "@/components/ui/BackHomeLink";
import { useToastStore } from "@/lib/store/toast";

function extractSlug(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      const parts = url.pathname.split("/").filter(Boolean);
      return parts[parts.length - 1] ?? "";
    }
  } catch {
    // Fallback
  }
  const parts = trimmed.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? trimmed;
}

export function JoinLookupView() {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);
  const [inviteInput, setInviteInput] = useState("");
  const [checking, setChecking] = useState(false);

  async function handleJoinSubmit(e: React.FormEvent) {
    e.preventDefault();
    const slug = extractSlug(inviteInput).toLowerCase();
    if (!slug) {
      showToast("Paste an invite link or event code", "error");
      return;
    }

    setChecking(true);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(slug)}`);
      if (!res.ok) {
        showToast("Event not found — check your link or slug", "error");
        return;
      }
      router.push(`/join/${encodeURIComponent(slug)}`);
    } catch {
      showToast("Could not look up that event", "error");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <BackHomeLink />

      <div className="space-y-5">
        <div className="text-center space-y-2">
          <div className="relative w-32 h-32 mx-auto rounded-[28px] overflow-hidden shadow-clay-soft bg-warm-blush">
            <Image
              src="/illustrations/clay-christmas-tree.jpg"
              alt="Christmas tree illustration"
              fill
              sizes="128px"
              className="object-cover"
            />
          </div>
          <Badge tone="mint">
            <Sparkles className="w-3.5 h-3.5" />
            Join Exchange
          </Badge>
          <h1 className="font-display text-4xl tracking-[0.02em] uppercase text-[#2B2929]">
            Join an Event
          </h1>
          <p className="text-sm text-dark-cocoa/70">
            Paste the invite link or event code from your host.
          </p>
        </div>

        <Card tone="white">
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            <Input
              label="Invite Link or Event Code"
              placeholder="e.g. office-secret-santa-2026"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value)}
            />
            <Button type="submit" fullWidth size="lg" loading={checking}>
              Continue
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        </Card>

        <div className="text-center">
          <Link
            href="/reveal"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-dark-cocoa/65 hover:text-coral transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5 text-coral" />
            Names drawn? Tap to reveal →
          </Link>
        </div>
      </div>
    </div>
  );
}
