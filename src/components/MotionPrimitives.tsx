import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

interface AnimatedNumberProps {
  value: number;
  durationMs?: number;
  formatter?: (val: number) => string;
  className?: string;
}

export function AnimatedNumber({
  value,
  durationMs = 220,
  formatter = (v) => String(Math.round(v)),
  className,
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const previousRef = useRef<number>(value);

  useEffect(() => {
    const startVal = previousRef.current;
    const endVal = value;
    previousRef.current = value;

    if (startVal === endVal) {
      setDisplayValue(endVal);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayValue(endVal);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = () => {
      const elapsed = Math.max(0, performance.now() - startTime);
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(startVal + (endVal - startVal) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplayValue(endVal);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return <span className={className}>{formatter(displayValue)}</span>;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'error';
}

interface ToastViewportProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0 pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-toast-enter pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-2xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#181F1C] px-4 py-3 shadow-xl shadow-slate-900/10"
        >
          <span
            aria-hidden="true"
            className={`absolute inset-y-2 left-0 w-1 rounded-r-full ${
              toast.tone === 'success'
                ? 'bg-[#2D5E4C] dark:bg-[#5CE0A8]'
                : toast.tone === 'error'
                  ? 'bg-rose-600 dark:bg-rose-400'
                  : 'bg-[#2B6FD9]'
            }`}
          />
          {toast.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 ml-1 h-4 w-4 shrink-0 text-[#2D5E4C] dark:text-[#5CE0A8]" />
          ) : toast.tone === 'error' ? (
            <AlertCircle className="mt-0.5 ml-1 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          ) : (
            <Info className="mt-0.5 ml-1 h-4 w-4 shrink-0 text-[#2B6FD9] dark:text-sky-400" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {toast.title}
            </p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 text-slate-400 transition-all duration-150 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

/**
 * Circular deep forest-green emblem matching the top-left brand mark in the reference.
 */
export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dims = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  return (
    <svg viewBox="0 0 40 40" className={`${dims} shrink-0`} aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="#2D5E4C" />
      <circle cx="15" cy="16" r="4.5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
      <circle cx="25" cy="24" r="4.5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
      <path
        d="M15 20.5V25C15 26.8 16.5 28 18.2 28H20.5M25 19.5V15C25 13.2 23.5 12 21.8 12H19.5"
        fill="none"
        stroke="#8BF5CA"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EmptyAnalyticsIllustration() {
  return (
    <svg
      viewBox="0 0 140 64"
      className="mx-auto h-16 w-36"
      aria-hidden="true"
    >
      <rect x="8" y="8" width="124" height="48" rx="10" fill="#F0F2EC" />
      <rect x="20" y="21" width="72" height="6" rx="3" fill="#2D5E4C" fillOpacity="0.2" />
      <rect x="20" y="21" width="44" height="6" rx="3" fill="#2D5E4C" />
      <rect x="20" y="35" width="92" height="6" rx="3" fill="#DCE0D8" />
      <rect x="20" y="35" width="28" height="6" rx="3" fill="#E5B418" />
    </svg>
  );
}
