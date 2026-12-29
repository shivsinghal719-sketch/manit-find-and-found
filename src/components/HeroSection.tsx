import React from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { AnimatedCounter, BlurReveal, MagnetButton } from './MotionPrimitives';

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
    <section
      id="top"
      className="relative mx-auto max-w-7xl px-4 pb-7 pt-10 sm:px-6 sm:pb-9 sm:pt-16"
    >
      <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
        {/* Left: Crisp editorial typography (motionsites.ai + reactbits.dev feel) */}
        <div className="max-w-3xl">
          <BlurReveal delay={0.04}>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-glass)] px-3 py-1 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span className="shiny-text font-mono text-[10px] font-medium uppercase tracking-[0.18em]">
                MANIT Bhopal · Verified Campus Board
              </span>
            </div>
          </BlurReveal>

          <BlurReveal delay={0.1}>
            <h1 className="font-display text-[42px] font-black uppercase leading-[0.96] tracking-[-0.03em] sm:text-6xl lg:text-[72px]">
              Find <em className="font-display font-medium italic lowercase tracking-[-0.02em] text-[var(--text-secondary)]">what</em>
              <br />
              went missing.
            </h1>
          </BlurReveal>

          <BlurReveal delay={0.18}>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
              Private Lost &amp; Found for MANITians. Emails stay masked, ID cards blur
              automatically, and posting is restricted to verified{' '}
              <span className="font-mono text-xs text-[var(--text-primary)]">
                @stu.manit.ac.in
              </span>{' '}
              students.
            </p>
          </BlurReveal>

          <BlurReveal delay={0.24}>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <MagnetButton
                onClick={onReportLost}
                className="btn-bevel flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
              >
                <span>Report Lost</span>
                <ArrowRight className="h-4 w-4" />
              </MagnetButton>

              <MagnetButton
                onClick={onReportFound}
                className="glass-pill flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
              >
                <span>I Found Something</span>
              </MagnetButton>

              <button
                onClick={onToggleMap}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium transition ${
                  mapOpen
                    ? 'bg-[var(--text-primary)] text-[var(--bg)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <MapPin className="h-4 w-4" />
                <span>{mapOpen ? 'Hide Map' : 'Campus Map'}</span>
              </button>
            </div>
          </BlurReveal>
        </div>

        {/* Right: Minimal hairline numeric ledger (no generic bento box) */}
        <BlurReveal delay={0.22} className="w-full lg:w-auto">
          <div className="grid grid-cols-4 divide-x divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)]/70 backdrop-blur-md">
            {[
              { label: 'Total', value: stats.total, color: 'text-[var(--text-primary)]' },
              { label: 'Lost', value: stats.lost, color: 'text-red-500' },
              { label: 'Found', value: stats.found, color: 'text-emerald-500' },
              { label: 'Returned', value: stats.returned, color: 'text-[var(--text-secondary)]' },
            ].map((stat) => (
              <div key={stat.label} className="px-3.5 py-3 text-center sm:px-5 sm:py-3.5">
                <div className={`font-display text-xl font-black tracking-tight sm:text-2xl ${stat.color}`}>
                  <AnimatedCounter value={stat.value} />
                </div>
                <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </BlurReveal>
      </div>
    </section>
  );
};
