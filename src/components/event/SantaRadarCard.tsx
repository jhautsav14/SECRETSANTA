"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { Loader2, MapPin, Navigation } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { RadarStatusDto } from "@/services/radar.service";
import { cn } from "@/lib/utils";

interface SantaRadarCardProps {
  slug: string;
  isParticipant: boolean;
}

function SantaIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Santa Hat */}
      <path d="M8 16C9 7 15 4 21 5c4 1 7 4 8 8l-21 3Z" fill="#C54E4B" />
      <circle cx="29" cy="12" r="3" fill="#FFFDF9" />
      <rect x="7" y="14" width="21" height="4" rx="2" fill="#FFFDF9" />
      {/* Face */}
      <circle cx="18" cy="21" r="7" fill="#FCD5B5" />
      {/* Eyes & Nose */}
      <circle cx="15.5" cy="20" r="1" fill="#2B2929" />
      <circle cx="20.5" cy="20" r="1" fill="#2B2929" />
      <circle cx="18" cy="22" r="1.4" fill="#E05A55" />
      {/* Fluffy Beard */}
      <path
        d="M10.5 22c0 5.2 3.3 9 7.5 9s7.5-3.8 7.5-9c-1.8 1.5-4 2-7.5 2s-5.7-.5-7.5-2Z"
        fill="#FFFDF9"
      />
    </svg>
  );
}

export function SantaRadarCard({ slug, isParticipant }: SantaRadarCardProps) {
  const [active, setActive] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [radar, setRadar] = useState<RadarStatusDto | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const coordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastPingAtRef = useRef<number>(0);

  const sendPing = useCallback(
    async (coords: { lat: number; lng: number }) => {
      try {
        const res = await fetch(
          `/api/events/${encodeURIComponent(slug)}/radar`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(coords),
          }
        );
        const json = await res.json();
        if (!res.ok) {
          setErrorMsg(json.error || "Radar unavailable");
          return;
        }
        setErrorMsg(null);
        setRadar(json.radar as RadarStatusDto);
      } catch {
        setErrorMsg("Unable to update radar");
      } finally {
        setConnecting(false);
      }
    },
    [slug]
  );

  const cleanupWatchers = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined") {
      navigator.geolocation?.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (pollTimerRef.current !== null) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const stopRadar = useCallback(async () => {
    cleanupWatchers();
    coordsRef.current = null;
    setActive(false);
    setConnecting(false);
    setRadar(null);
    setErrorMsg(null);
    try {
      await fetch(`/api/events/${encodeURIComponent(slug)}/radar`, {
        method: "DELETE",
      });
    } catch {
      // Ignore network errors while stopping
    }
  }, [cleanupWatchers, slug]);

  const handleLocationError = useCallback(
    (geoErr: GeolocationPositionError) => {
      setConnecting(false);
      setActive(false);
      cleanupWatchers();
      if (geoErr.code === geoErr.PERMISSION_DENIED) {
        setErrorMsg("Location permission blocked. Allow access & tap Scan.");
      } else {
        setErrorMsg("Location signal unavailable.");
      }
    },
    [cleanupWatchers]
  );

  const startRadar = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setErrorMsg("Location not supported on this browser.");
      return;
    }

    setErrorMsg(null);
    setConnecting(true);
    setActive(true);

    // Direct synchronous call triggers OS/browser location permission prompt right on tap
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        coordsRef.current = nextCoords;
        lastPingAtRef.current = Date.now();
        void sendPing(nextCoords);
      },
      handleLocationError,
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 }
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const nextCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        coordsRef.current = nextCoords;
        const now = Date.now();
        if (now - lastPingAtRef.current >= 2500) {
          lastPingAtRef.current = now;
          void sendPing(nextCoords);
        }
      },
      handleLocationError,
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 12000 }
    );

    pollTimerRef.current = setInterval(() => {
      if (coordsRef.current) {
        lastPingAtRef.current = Date.now();
        void sendPing(coordsRef.current);
      }
    }, 5000);
  }, [handleLocationError, sendPing]);

  useEffect(() => {
    return () => {
      cleanupWatchers();
    };
  }, [cleanupWatchers]);

  if (!isParticipant) {
    return null;
  }

  const santaNearby = Boolean(radar?.santaNearby);
  const nearbyCount = radar?.nearbySantasCount ?? 0;

  return (
    <Card tone="white" className="space-y-3 overflow-hidden">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border",
              santaNearby
                ? "bg-[#C54E4B]/15 border-[#C54E4B]/40"
                : "bg-white/80 border-white"
            )}
          >
            <SantaIcon className="w-6 h-6" />
          </span>
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <h2 className="font-display text-2xl tracking-[0.02em] uppercase text-[#2B2929] leading-none">
              Santa Radar
            </h2>
            <Badge tone={santaNearby ? "coral" : active ? "mint" : "snow"}>
              {active ? "Live · 2 km" : "2 km"}
            </Badge>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (active ? void stopRadar() : startRadar())}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer shrink-0 shadow-sm",
            active
              ? "bg-[#2D2B2C] text-white hover:bg-[#1E1C1D]"
              : "bg-[#C54E4B] text-white hover:bg-[#AD3E3B]"
          )}
        >
          {connecting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : active ? (
            <Navigation className="w-3.5 h-3.5" />
          ) : (
            <MapPin className="w-3.5 h-3.5" />
          )}
          {active ? "Turn Off" : "Scan"}
        </button>
      </div>

      {/* Single Self-Contained Radar Box */}
      <div
        className={cn(
          "relative rounded-[20px] border p-3.5 transition-colors min-w-0 overflow-hidden",
          santaNearby
            ? "bg-gradient-to-br from-[#FDE7E5]/90 to-[#FFF3D6]/90 border-[#C54E4B]/35"
            : "bg-white/55 border-white/85"
        )}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          {/* Concentric 2 km Radar Dial */}
          <div
            aria-hidden="true"
            className={cn(
              "relative w-24 h-24 rounded-full shrink-0 flex items-center justify-center border shadow-inner overflow-hidden",
              santaNearby
                ? "bg-[#C54E4B]/10 border-[#C54E4B]/40"
                : active
                ? "bg-emerald-500/10 border-emerald-600/35"
                : "bg-slate-200/45 border-white/80"
            )}
          >
            <div className="absolute inset-3.5 rounded-full border border-dashed border-[#2B2929]/20" />
            <div className="absolute inset-7 rounded-full border border-[#2B2929]/15" />

            {active && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-full"
                style={{
                  background: santaNearby
                    ? "conic-gradient(from 0deg, rgba(197,78,75,0.42), transparent 95deg)"
                    : "conic-gradient(from 0deg, rgba(16,185,129,0.34), transparent 95deg)",
                }}
              />
            )}

            <span className="relative z-10 w-2.5 h-2.5 rounded-full bg-[#2B2929] ring-2 ring-white shadow" />

            {/* Santa Icon Blip on Radar */}
            {active && (santaNearby || nearbyCount > 0) && (
              <motion.div
                animate={{ scale: [1, 1.18, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
                className={cn(
                  "absolute top-2.5 right-3 z-20 w-7 h-7 rounded-full flex items-center justify-center shadow-md border",
                  santaNearby
                    ? "bg-[#C54E4B] border-white"
                    : "bg-white border-emerald-500"
                )}
              >
                <SantaIcon className="w-5 h-5" />
              </motion.div>
            )}

            <span className="absolute bottom-1 text-[8px] font-extrabold uppercase tracking-wider text-[#2B2929]/55">
              2 km
            </span>
          </div>

          {/* Concise Live Status */}
          <div className="flex-1 min-w-0 space-y-1">
            {errorMsg ? (
              <p className="text-xs font-extrabold text-[#C54E4B] break-words">
                {errorMsg}
              </p>
            ) : !active ? (
              <>
                <p className="font-display text-2xl uppercase tracking-wide text-[#2B2929] leading-none">
                  Scan for Santa
                </p>
                <p className="text-xs font-semibold text-[#2B2929]/65">
                  Tap Scan to allow location.
                </p>
              </>
            ) : connecting && !radar ? (
              <p className="font-display text-2xl uppercase tracking-wide text-[#2B2929] leading-none">
                Scanning 2 km...
              </p>
            ) : santaNearby ? (
              <>
                <div className="inline-flex items-center gap-1.5">
                  <SantaIcon className="w-5 h-5 shrink-0" />
                  <span className="font-display text-2xl sm:text-3xl uppercase tracking-wide text-[#C54E4B] leading-none">
                    Santa Nearby!
                  </span>
                </div>
                <p className="text-xs font-extrabold text-[#2B2929]/80">
                  {radar?.santaDistanceBucket ?? "Within 2 km"}
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-2xl uppercase tracking-wide text-[#2B2929] leading-none">
                  {nearbyCount > 0
                    ? `${nearbyCount} Santa${nearbyCount > 1 ? "s" : ""} nearby`
                    : "Scanning 2 km..."}
                </p>
                <p className="text-xs font-semibold text-[#2B2929]/65">
                  {radar?.isDrawn
                    ? radar.santaSharingLocation
                      ? "Your Santa is > 2 km away"
                      : "Waiting for your Santa"
                    : "Live updates active"}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
