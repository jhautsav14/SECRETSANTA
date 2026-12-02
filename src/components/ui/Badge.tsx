import React from "react";
import Image from "next/image";
import { cn, getAvatarOption } from "@/lib/utils";

type BadgeTone = "coral" | "mint" | "gold" | "snow" | "blush";

const badgeTones: Record<BadgeTone, string> = {
  coral: "bg-coral/12 text-coral",
  mint: "bg-mint/45 text-emerald-900",
  gold: "bg-gift-gold/55 text-amber-950",
  snow: "bg-snow-blue/65 text-sky-950",
  blush: "bg-blush-pink/70 text-dark-cocoa",
};

export function Badge({
  tone = "blush",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold tracking-wide",
        badgeTones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function AvatarBadge({
  avatar,
  size = "md",
  className,
}: {
  avatar?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const opt = getAvatarOption(avatar);
  const sizes = {
    sm: "w-9 h-9",
    md: "w-11 h-11",
    lg: "w-16 h-16",
    xl: "w-24 h-24",
  };
  const px = { sm: 36, md: 44, lg: 64, xl: 96 }[size];

  return (
    <div
      className={cn(
        "relative rounded-full overflow-hidden shrink-0 select-none border-2 border-white/90 shadow-clay-soft bg-[#2D2B2C]",
        sizes[size],
        className
      )}
      aria-label={opt.label}
      title={opt.label}
    >
      <Image
        src={opt.src}
        alt={opt.label}
        width={px}
        height={px}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-[20px] bg-blush-pink/45",
        className
      )}
    />
  );
}
