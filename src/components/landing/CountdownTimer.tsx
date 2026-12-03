import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  targetIso: string;
  nowMs?: number;
  title?: string;
  subtitle?: string;
  timezoneLabel?: string;
  variant?: 'default' | 'promo';
  hideWhenExpired?: boolean;
  expiredMessage?: string;
  compact?: boolean;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function calculateRemaining(targetIso: string, nowMs: number): TimeParts {
  const targetMs = new Date(targetIso).getTime();
  const diff = targetMs - nowMs;
  if (Number.isNaN(targetMs) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const days = Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  const hours = Math.max(0, Math.floor((diff / (1000 * 60 * 60)) % 24));
  const minutes = Math.max(0, Math.floor((diff / (1000 * 60)) % 60));
  const seconds = Math.max(0, Math.floor((diff / 1000) % 60));
  return { days, hours, minutes, seconds, expired: false };
}

export function CountdownTimer({
  targetIso,
  nowMs,
  title = 'Hitung Mundur Pelatihan',
  subtitle,
  timezoneLabel = 'WIB',
  variant = 'default',
  hideWhenExpired = false,
  expiredMessage = 'Jadwal pelaksanaan pelatihan telah tiba atau sedang berlangsung.',
  compact = false,
}: CountdownTimerProps) {
  const [internalNow, setInternalNow] = useState<number>(() => nowMs ?? Date.now());

  useEffect(() => {
    if (typeof nowMs === 'number') return;
    setInternalNow(Date.now());
    const timer = window.setInterval(() => {
      setInternalNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [nowMs]);

  const effectiveNow = typeof nowMs === 'number' ? nowMs : internalNow;
  const time = calculateRemaining(targetIso, effectiveNow);

  if (hideWhenExpired && time.expired) {
    return null;
  }

  const isPromo = variant === 'promo';

  return (
    <div
      className={`rounded-xl border ${
        isPromo
          ? 'border-[#D4AF37]/40 bg-gradient-to-b from-[#161F35]/95 to-[#0A1324]'
          : 'border-slate-800 bg-[#080F1D]/80'
      } ${compact ? 'p-3' : 'p-3.5 sm:p-4'}`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
          <Clock
            className={`h-3.5 w-3.5 shrink-0 ${isPromo ? 'text-[#D4AF37]' : 'text-[#22D3EE]'}`}
          />
          <span className="truncate">{title}</span>
        </span>
        <span
          className={`shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider ${
            isPromo ? 'text-[#EBD077]' : 'text-[#94A3B8]'
          }`}
        >
          {timezoneLabel}
        </span>
      </div>

      {subtitle && !time.expired && (
        <p className="mt-1 text-[11px] leading-snug text-[#CBD5E1]">{subtitle}</p>
      )}

      {time.expired ? (
        <p className="mt-2 text-xs font-medium text-[#22D3EE] sm:text-sm">{expiredMessage}</p>
      ) : (
        <div className={`grid grid-cols-4 gap-2 ${compact ? 'mt-2.5' : 'mt-3'}`}>
          {[
            { label: 'HARI', value: String(time.days).padStart(2, '0') },
            { label: 'JAM', value: String(time.hours).padStart(2, '0') },
            { label: 'MENIT', value: String(time.minutes).padStart(2, '0') },
            { label: 'DETIK', value: String(time.seconds).padStart(2, '0') },
          ].map((unit) => (
            <div
              key={unit.label}
              className={`rounded-lg border px-1.5 text-center ${
                isPromo
                  ? 'border-[#D4AF37]/25 bg-[#080F1D]/90'
                  : 'border-slate-800 bg-[#0F172A]'
              } ${compact ? 'py-1.5' : 'py-2'}`}
            >
              <div
                className={`font-mono font-bold tabular-nums ${
                  isPromo ? 'text-[#F8FAFC]' : 'text-[#F8FAFC]'
                } ${compact ? 'text-base sm:text-lg' : 'text-lg sm:text-2xl'}`}
              >
                {unit.value}
              </div>
              <div
                className={`mt-0.5 font-mono tracking-wider ${
                  isPromo ? 'text-[#EBD077]/85' : 'text-[#94A3B8]'
                } ${compact ? 'text-[9px]' : 'text-[10px] sm:text-[11px]'}`}
              >
                {unit.label}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
