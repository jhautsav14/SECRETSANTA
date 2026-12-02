"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

interface FlightPlan {
  id: number;
  fromLeft: boolean;
  startX: number;
  endX: number;
  yKeyframes: number[];
  rotateKeyframes: number[];
  durationSec: number;
}

interface SnowFlake {
  id: number;
  x: number;
  y: number;
  size: number;
  driftX: number;
  fallY: number;
  durationSec: number;
  opacity: number;
}

function buildRandomFlight(id: number): FlightPlan {
  const vw = typeof window !== "undefined" ? window.innerWidth : 400;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;

  const fromLeft = Math.random() > 0.45;
  const startX = fromLeft ? -240 : vw + 240;
  const endX = fromLeft ? vw + 240 : -240;

  // Pick varied vertical zones: top band, upper-to-lower diagonal, bottom-to-top, or lower band
  const pattern = Math.floor(Math.random() * 4);
  let startY = vh * 0.16;
  let endY = vh * 0.22;

  if (pattern === 0) {
    // Top wave
    startY = vh * (0.1 + Math.random() * 0.14);
    endY = vh * (0.12 + Math.random() * 0.16);
  } else if (pattern === 1) {
    // Top towards bottom diagonal
    startY = vh * (0.1 + Math.random() * 0.14);
    endY = vh * (0.65 + Math.random() * 0.18);
  } else if (pattern === 2) {
    // Bottom towards top diagonal
    startY = vh * (0.68 + Math.random() * 0.16);
    endY = vh * (0.14 + Math.random() * 0.16);
  } else {
    // Mid-to-bottom gentle wave
    startY = vh * (0.38 + Math.random() * 0.18);
    endY = vh * (0.55 + Math.random() * 0.22);
  }

  const amp = 18 + Math.random() * 16;
  const mid1Y = startY + (endY - startY) * 0.25 - amp;
  const mid2Y = startY + (endY - startY) * 0.5 + amp;
  const mid3Y = startY + (endY - startY) * 0.75 - amp * 0.85;

  const baseTilt = fromLeft ? 4 : -4;
  return {
    id,
    fromLeft,
    startX,
    endX,
    yKeyframes: [startY, mid1Y, mid2Y, mid3Y, endY],
    rotateKeyframes: [
      -baseTilt,
      baseTilt,
      -baseTilt,
      baseTilt * 0.8,
      0,
    ],
    durationSec: 4.5 + Math.random() * 1.4,
  };
}

function interpolateY(keys: number[], t: number): number {
  const scaled = Math.min(0.999, Math.max(0, t)) * (keys.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  return keys[idx] + (keys[idx + 1] - keys[idx]) * frac;
}

export function SantaSleighOverlay() {
  const [flight, setFlight] = useState<FlightPlan | null>(null);
  const [snowflakes, setSnowflakes] = useState<SnowFlake[]>([]);
  const nextIdRef = useRef(1);

  useEffect(() => {
    let cancelled = false;
    let scheduleTimer: ReturnType<typeof setTimeout> | null = null;
    let snowInterval: ReturnType<typeof setInterval> | null = null;
    let endTimer: ReturnType<typeof setTimeout> | null = null;

    function queueNextFlight(initial = false) {
      if (cancelled) return;
      // Guaranteed within 10 seconds (2.0s - 9.0s)
      const delayMs = initial
        ? 2200 + Math.random() * 5800
        : 3000 + Math.random() * 6500;

      scheduleTimer = setTimeout(() => {
        if (cancelled) return;
        const plan = buildRandomFlight(nextIdRef.current++);
        setFlight(plan);

        const startedAt = Date.now();
        const totalMs = plan.durationSec * 1000;

        // Spawn falling snow behind the moving sleigh (pure snow, no sparkles)
        snowInterval = setInterval(() => {
          if (cancelled) return;
          const elapsed = Date.now() - startedAt;
          const progress = Math.min(1, elapsed / totalMs);
          const curX = plan.startX + (plan.endX - plan.startX) * progress;
          const curY = interpolateY(plan.yKeyframes, progress);
          const trailOffset = plan.fromLeft ? 20 : 160;

          const newFlakes: SnowFlake[] = Array.from({ length: 4 }, () => ({
            id: nextIdRef.current++,
            x: curX + trailOffset + (Math.random() * 44 - 22),
            y: curY + 26 + (Math.random() * 22 - 11),
            size: 3 + Math.random() * 4,
            driftX: (Math.random() - 0.5) * 40,
            fallY: 130 + Math.random() * 150,
            durationSec: 1.9 + Math.random() * 1.1,
            opacity: 0.7 + Math.random() * 0.25,
          }));

          setSnowflakes((prev) => [...prev.slice(-48), ...newFlakes]);
        }, 120);

        endTimer = setTimeout(() => {
          if (snowInterval) clearInterval(snowInterval);
          setFlight(null);
          setTimeout(() => {
            if (!cancelled) setSnowflakes([]);
          }, 2600);
          queueNextFlight(false);
        }, totalMs + 100);
      }, delayMs);
    }

    queueNextFlight(true);

    return () => {
      cancelled = true;
      if (scheduleTimer) clearTimeout(scheduleTimer);
      if (snowInterval) clearInterval(snowInterval);
      if (endTimer) clearTimeout(endTimer);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {/* Pure falling snow trail behind Santa */}
      <AnimatePresence>
        {snowflakes.map((flake) => (
          <motion.span
            key={flake.id}
            initial={{
              x: flake.x,
              y: flake.y,
              opacity: flake.opacity,
              scale: 0.8,
            }}
            animate={{
              x: flake.x + flake.driftX,
              y: flake.y + flake.fallY,
              opacity: 0,
              scale: 1,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: flake.durationSec, ease: "easeIn" }}
            style={{ width: flake.size, height: flake.size }}
            className="absolute top-0 left-0 rounded-full bg-white shadow-[0_0_4px_rgba(255,255,255,0.7)]"
          />
        ))}
      </AnimatePresence>

      {/* 200px Santa & Reindeer Sleigh flying in a wave */}
      {flight && (
        <motion.div
          key={flight.id}
          initial={{
            x: flight.startX,
            y: flight.yKeyframes[0],
            rotate: flight.rotateKeyframes[0],
          }}
          animate={{
            x: flight.endX,
            y: flight.yKeyframes,
            rotate: flight.rotateKeyframes,
          }}
          transition={{
            duration: flight.durationSec,
            ease: "linear",
          }}
          className="absolute top-0 left-0"
        >
          <div
            style={{
              transform: flight.fromLeft ? "scaleX(1)" : "scaleX(-1)",
            }}
          >
            <Image
              src="/images/santa-sleigh.png"
              alt=""
              width={200}
              height={67}
              style={{ width: "200px", height: "auto" }}
              className="select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.22)]"
            />
          </div>
        </motion.div>
      )}
    </div>
  );
}
