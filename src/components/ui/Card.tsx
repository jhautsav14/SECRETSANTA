import React from "react";
import { cn } from "@/lib/utils";

type CardTone = "white" | "blush" | "snow" | "mint" | "gold";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  padded?: boolean;
}

const toneClasses: Record<CardTone, string> = {
  white:
    "bg-white/55 backdrop-blur-xl border border-white/75 shadow-frost",
  blush:
    "bg-[#FFF2EE]/58 backdrop-blur-xl border border-white/70 shadow-frost",
  snow:
    "bg-gradient-to-br from-[#E2F5FC]/68 to-[#EFF7FF]/60 backdrop-blur-xl border border-white/80 shadow-frost",
  mint:
    "bg-gradient-to-br from-[#DCF4E8]/68 to-white/60 backdrop-blur-xl border border-white/75 shadow-frost",
  gold:
    "bg-gradient-to-br from-[#FFF3D6]/70 to-[#FFF9EE]/60 backdrop-blur-xl border border-white/75 shadow-frost",
};

export function Card({
  tone = "white",
  padded = true,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[26px]",
        toneClasses[tone],
        padded && "p-5 sm:p-6",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
