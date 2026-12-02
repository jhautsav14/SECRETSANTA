import React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className, id, ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-bold text-dark-cocoa/90 pl-1"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full rounded-[18px] bg-warm-blush/70 px-4 py-3 text-sm font-semibold text-dark-cocoa placeholder:text-dark-cocoa/40 border-2 border-transparent focus:border-soft-coral focus:bg-snow-white focus:outline-none transition-all shadow-inner",
            error && "border-coral bg-rose-50/70",
            className
          )}
          {...props}
        />
        {hint && !error && (
          <p className="text-xs text-dark-cocoa/55 pl-1">{hint}</p>
        )}
        {error && (
          <p className="text-xs font-bold text-coral pl-1">{error}</p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, id, ...props }, ref) => {
    const textareaId = id || props.name;
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-sm font-bold text-dark-cocoa/90 pl-1"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          className={cn(
            "w-full rounded-[18px] bg-warm-blush/70 px-4 py-3 text-sm font-semibold text-dark-cocoa placeholder:text-dark-cocoa/40 border-2 border-transparent focus:border-soft-coral focus:bg-snow-white focus:outline-none transition-all shadow-inner resize-none",
            error && "border-coral bg-rose-50/70",
            className
          )}
          {...props}
        />
        {hint && !error && (
          <p className="text-xs text-dark-cocoa/55 pl-1">{hint}</p>
        )}
        {error && (
          <p className="text-xs font-bold text-coral pl-1">{error}</p>
        )}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
