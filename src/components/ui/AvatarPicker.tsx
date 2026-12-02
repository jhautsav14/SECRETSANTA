"use client";

import { useState } from "react";
import Image from "next/image";
import { Shuffle, Grid2X2, ChevronUp } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AVATAR_OPTIONS,
  cn,
  getAvatarOption,
  getRandomAvatarId,
} from "@/lib/utils";

const INITIAL_PREVIEW_IDS = [
  "avatar-01",
  "avatar-02",
  "avatar-03",
  "avatar-04",
  "avatar-05",
  "avatar-06",
];

export function AvatarPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (avatarId: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const selected = getAvatarOption(value);

  // Ensure the currently selected avatar is always visible in the quick 6 row
  const quickRowIds = INITIAL_PREVIEW_IDS.includes(selected.id)
    ? INITIAL_PREVIEW_IDS
    : [selected.id, ...INITIAL_PREVIEW_IDS.slice(0, 5)];

  const quickAvatars = quickRowIds.map((id) => getAvatarOption(id));

  function handleRandomize() {
    onChange(getRandomAvatarId(selected.id));
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-extrabold uppercase tracking-wider text-[#2B2929]/80">
          Choose Avatar
        </label>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex items-center gap-1 rounded-full bg-white/75 border border-white/90 px-2.5 py-1 text-[11px] font-extrabold text-[#2B2929] hover:bg-white transition-colors cursor-pointer shadow-sm"
          >
            <Shuffle className="w-3 h-3 text-[#C54E4B]" />
            Randomize
          </button>

          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full bg-[#2D2B2C] text-[#F4EAE1] px-2.5 py-1 text-[11px] font-extrabold hover:bg-[#1E1C1D] transition-colors cursor-pointer"
          >
            {showAll ? (
              <>
                <ChevronUp className="w-3 h-3" />
                Less
              </>
            ) : (
              <>
                <Grid2X2 className="w-3 h-3" />
                See More ({AVATAR_OPTIONS.length})
              </>
            )}
          </button>
        </div>
      </div>

      {/* Quick 6 Avatars Row */}
      {!showAll && (
        <div className="grid grid-cols-6 gap-2">
          {quickAvatars.map((opt) => {
            const active = selected.id === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange(opt.id)}
                title={opt.label}
                aria-label={opt.label}
                className={cn(
                  "relative aspect-square rounded-full overflow-hidden transition-all cursor-pointer border-2",
                  active
                    ? "border-[#C54E4B] ring-3 ring-[#C54E4B]/30 scale-105 shadow-md"
                    : "border-white/80 opacity-85 hover:opacity-100"
                )}
              >
                <Image
                  src={opt.src}
                  alt={opt.label}
                  width={64}
                  height={64}
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Expanded Explore Grid (All 60 Illustrated Avatars) */}
      <AnimatePresence initial={false}>
        {showAll && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="max-h-56 overflow-y-auto rounded-[20px] bg-white/55 backdrop-blur-md border border-white/85 p-2.5 grid grid-cols-5 sm:grid-cols-6 gap-2">
              {AVATAR_OPTIONS.map((opt) => {
                const active = selected.id === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange(opt.id)}
                    title={opt.label}
                    aria-label={opt.label}
                    className={cn(
                      "relative aspect-square rounded-full overflow-hidden transition-all cursor-pointer border-2",
                      active
                        ? "border-[#C54E4B] ring-2 ring-[#C54E4B]/40 scale-105 shadow-md"
                        : "border-white/80 opacity-90 hover:opacity-100"
                    )}
                  >
                    <Image
                      src={opt.src}
                      alt={opt.label}
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
