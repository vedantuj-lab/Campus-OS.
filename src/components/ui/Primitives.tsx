import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';
import type { RiskLevel, UserRole } from '../../types/campus.ts';

export function AnimatedCounter({
  value,
  suffix = '',
  decimals = 0,
}: {
  value: number;
  suffix?: string;
  decimals?: number;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    let frame = 0;
    const duration = 550;
    const start = performance.now();
    const from = display;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (value - from) * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className="tabular-nums">
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString()}
      {suffix}
    </span>
  );
}

export function AnimatedProgressBar({
  value,
  barClass = 'bg-[#38BDF8]',
  trackClass = 'bg-white/10',
  heightClass = 'h-2',
}: {
  value: number;
  barClass?: string;
  trackClass?: string;
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full rounded-full overflow-hidden ${trackClass} ${heightClass}`}>
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: clamped / 100 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'left center' }}
        className={`h-full w-full rounded-full ${barClass}`}
      />
    </div>
  );
}

export function SkeletonRow({ cols = 5 }: { cols?: number }) {
  return (
    <tr className="border-b border-white/[0.06]">
      {Array.from({ length: cols }).map((_, idx) => (
        <td key={idx} className="py-3 px-4">
          <div className="h-4 dark-skeleton rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-[#161F33] border border-white/[0.08] rounded-xl p-5">
      <div className="h-3 w-24 dark-skeleton rounded" />
      <div className="mt-3 h-7 w-20 dark-skeleton rounded" />
      <div className="mt-3 h-3 w-36 dark-skeleton rounded" />
    </div>
  );
}

export function RiskStatusLabel({ risk }: { risk: RiskLevel }) {
  if (risk === 'optimal') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>On Track</span>
      </span>
    );
  }
  if (risk === 'watch') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FACC15]">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Watchlist</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FB7185]">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
      <span>At Risk</span>
    </span>
  );
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { user, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="min-h-screen dark-command-canvas flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[#161F33] border border-white/[0.08] rounded-xl p-6 space-y-4">
          <div className="h-5 w-40 dark-skeleton rounded" />
          <div className="h-4 w-full dark-skeleton rounded" />
          <div className="h-4 w-2/3 dark-skeleton rounded" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="p-8 max-w-xl mx-auto">
        <div className="bg-[#161F33] border border-[#FB7185]/30 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#F8FAFC]">Role Access Restricted</h2>
          <p className="mt-2 text-sm text-[#CBD5E1]">
            Your signed-in role ({user.role}) does not have permission to view this operational module.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
