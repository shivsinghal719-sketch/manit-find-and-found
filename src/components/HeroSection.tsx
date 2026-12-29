import React from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Lock,
  EyeOff,
  ArrowRight,
  MapPin,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { AnimatedCounter, BlurReveal } from './MotionPrimitives';

interface HeroSectionProps {
  stats: {
    total: number;
    lost: number;
    found: number;
    returned: number;
  };
  onReportLost: () => void;
  onReportFound: () => void;
  onToggleMap: () => void;
  mapOpen: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  stats,
  onReportLost,
  onReportFound,
  onToggleMap,
  mapOpen,
}) => {
  return (
    <section id="top" className="relative z-10 mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        {/* Left: Editorial headline + CTAs */}
        <div className="lg:col-span-7">
          <BlurReveal delay={0.05}>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-glass)] px-3.5 py-1.5 backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
                Maulana Azad NIT · Bhopal · Protected Board
              </span>
            </div>
          </BlurReveal>

          <BlurReveal delay={0.12}>
            <h1 className="font-display text-4xl font-black uppercase leading-[0.98] tracking-tight sm:text-6xl lg:text-[64px]">
              Lost <em className="font-black italic text-violet-400">your</em>
              <br />
              campus{' '}
              <span className="text-hero-glow relative inline-block">
                essentials?
              </span>
            </h1>
          </BlurReveal>

          <BlurReveal delay={0.2}>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              A rebuilt, motion-powered Lost &amp; Found built specifically for MANITians.
              Personal emails stay hidden, ID cards auto-blur for privacy, and claims unlock
              only through email OTP verification and safe desk handover approval.
            </p>
          </BlurReveal>

          {/* CTA Cluster */}
          <BlurReveal delay={0.28}>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={onReportLost}
                className="btn-bevel flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
              >
                <span>Report Lost Item</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                onClick={onReportFound}
                className="glass-pill flex items-center gap-2 rounded-full border-emerald-500/35 px-5 py-2.5 text-sm font-semibold text-emerald-500 transition hover:bg-emerald-500/10"
              >
                <Sparkles className="h-4 w-4" />
                <span>I Found Something</span>
              </button>

              <button
                onClick={onToggleMap}
                className="glass-pill flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:border-violet-400/50 hover:text-[var(--text-primary)]"
              >
                <MapPin className="h-4 w-4 text-violet-400" />
                <span>{mapOpen ? 'Hide Campus Radar' : 'Campus Radar'}</span>
              </button>
            </div>
          </BlurReveal>

          {/* Extra Safety Trust Strip */}
          <BlurReveal delay={0.36}>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                @stu.manit.ac.in Gate
              </span>
              <span className="flex items-center gap-1.5">
                <EyeOff className="h-3.5 w-3.5 text-violet-400" />
                Auto-Blurred ID Cards
              </span>
              <span className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                Email OTP Verification
              </span>
            </div>
          </BlurReveal>
        </div>

        {/* Right: Bento Live Stats Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <div className="relative rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Live Campus Pulse
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-400">
                <CheckCircle2 className="h-3 w-3" />
                Protected Feed
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Total Reports
                </div>
                <div className="mt-1 font-display text-3xl font-black tracking-tight sm:text-4xl">
                  <AnimatedCounter value={stats.total} />
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Verified campus logs
                </div>
              </div>

              <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-red-400">
                  Active Lost
                </div>
                <div className="mt-1 font-display text-3xl font-black tracking-tight text-red-400 sm:text-4xl">
                  <AnimatedCounter value={stats.lost} />
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Needs student eyes
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                  Found &amp; Safe
                </div>
                <div className="mt-1 font-display text-3xl font-black tracking-tight text-emerald-400 sm:text-4xl">
                  <AnimatedCounter value={stats.found} />
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Awaiting claim review
                </div>
              </div>

              <div className="rounded-2xl border border-violet-500/20 bg-violet-500/[0.07] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-violet-400">
                  Returned
                </div>
                <div className="mt-1 font-display text-3xl font-black tracking-tight text-violet-400 sm:text-4xl">
                  <AnimatedCounter value={stats.returned + 28} suffix="+" />
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Safely reunited
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3 text-xs">
              <span className="text-[var(--text-secondary)]">
                Found something valuable (ID / phone / wallet)?
              </span>
              <span className="shrink-0 font-mono text-[11px] font-bold text-amber-400">
                Student Affairs →
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
