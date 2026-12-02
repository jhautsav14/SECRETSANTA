"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "mint" | "gold" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-coral-gradient text-snow-white shadow-coral-pill hover:brightness-105",
  secondary:
    "bg-snow-white text-dark-cocoa shadow-clay-soft hover:bg-warm-blush border border-blush-pink/70",
  mint: "bg-mint text-dark-cocoa shadow-clay-soft hover:brightness-98",
  gold: "bg-gift-gold text-dark-cocoa shadow-clay-soft hover:brightness-98",
  ghost:
    "bg-transparent text-dark-cocoa/80 hover:bg-blush-pink/40 hover:text-dark-cocoa",
  danger:
    "bg-rose-100 text-coral hover:bg-coral hover:text-snow-white transition-colors",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-xs font-bold",
  md: "px-6 py-3 text-sm font-bold",
  lg: "px-7 py-4 text-base font-extrabold",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: disabled || loading ? 1 : 0.97 }}
      whileHover={{ y: disabled || loading ? 0 : -1 }}
      transition={{ type: "spring", stiffness: 450, damping: 25 }}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full cursor-pointer select-none transition-all focus:outline-none focus-visible:ring-3 focus-visible:ring-soft-coral/60 disabled:opacity-55 disabled:cursor-not-allowed",
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && "w-full",
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </motion.button>
  );
}
