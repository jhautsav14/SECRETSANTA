"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useToastStore } from "@/lib/store/toast";
import { cn } from "@/lib/utils";

export function ToastContainer() {
  const { toasts, dismissToast } = useToastStore();

  return (
    <div
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className={cn(
              "pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-full shadow-clay text-sm font-semibold backdrop-blur-md",
              toast.variant === "success" &&
                "bg-snow-white text-dark-cocoa border border-mint/60",
              toast.variant === "error" &&
                "bg-coral text-snow-white shadow-coral-pill",
              toast.variant === "info" &&
                "bg-ice-blue text-dark-cocoa border border-snow-blue"
            )}
          >
            {toast.variant === "success" && (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            {toast.variant === "error" && (
              <AlertCircle className="w-4 h-4 text-snow-white shrink-0" />
            )}
            {toast.variant === "info" && (
              <Info className="w-4 h-4 text-sky-700 shrink-0" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="opacity-70 hover:opacity-100 transition-opacity p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
