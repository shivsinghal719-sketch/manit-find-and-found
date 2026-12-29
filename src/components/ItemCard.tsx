import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  ShieldCheck,
  EyeOff,
  Bookmark,
  ArrowUpRight,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { LostFoundItem } from '../types';
import { formatRelativeTime } from '../data/seedData';
import { SpotlightCard } from './MotionPrimitives';

interface ItemCardProps {
  item: LostFoundItem;
  index: number;
  saved: boolean;
  onToggleSave: (e: React.MouseEvent, id: string) => void;
  onSelect: (item: LostFoundItem) => void;
}

export const ItemCard = React.forwardRef<HTMLDivElement, ItemCardProps>(
  ({ item, index, saved, onToggleSave, onSelect }, ref) => {
    const [imgLoaded, setImgLoaded] = useState(false);
    const [imgError, setImgError] = useState(false);

    const aspectClass =
      item.imageAspect === 'portrait'
        ? 'aspect-[4/5]'
        : item.imageAspect === 'square'
          ? 'aspect-square'
          : 'aspect-[4/3]';

    const badgeStyles =
      item.status === 'lost'
        ? 'bg-red-500/85 text-white border-red-400/40'
        : item.status === 'found'
          ? 'bg-emerald-500/85 text-white border-emerald-400/40'
          : 'bg-violet-500/85 text-white border-violet-400/40';

    return (
      <motion.div
        ref={ref}
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{
          duration: 0.42,
          delay: Math.min(index * 0.05, 0.3),
          ease: [0.22, 1, 0.36, 1],
        }}
        className="break-inside-avoid"
      >
      <SpotlightCard
        onClick={() => onSelect(item)}
        className="cursor-pointer rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)]/80 p-2 backdrop-blur-sm transition hover:border-[var(--border-strong)]"
      >
        {/* Media Frame */}
        <div
          className={`relative w-full overflow-hidden rounded-xl bg-gradient-to-br ${item.gradientFallback} ${aspectClass}`}
        >
          {/* Shimmer while loading */}
          {item.imageUrl && !imgLoaded && !imgError && (
            <div className="shimmer-overlay absolute inset-0 bg-zinc-800/40" />
          )}

          {item.imageUrl && !imgError ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              loading="lazy"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className={`h-full w-full object-cover transition-all duration-500 group-hover:scale-105 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              } ${item.sensitive ? 'scale-110 blur-xl brightness-75' : ''}`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
              <span className="font-mono text-xs uppercase tracking-widest text-white/50">
                {item.category}
              </span>
              <span className="mt-1 font-display text-sm font-bold text-white/75">
                No Photo Attached
              </span>
            </div>
          )}

          {/* Subtle gradient vignette */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/30" />

          {/* Top-left glass status pill */}
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${badgeStyles}`}
            >
              {item.status === 'returned' && <CheckCircle2 className="h-3 w-3" />}
              {item.status}
            </span>
            {item.urgency === 'high' && item.status !== 'returned' && (
              <span className="rounded-full bg-amber-400/90 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-black backdrop-blur-md">
                Urgent
              </span>
            )}
          </div>

          {/* Top-right save button */}
          <button
            onClick={(e) => onToggleSave(e, item.id)}
            aria-label={saved ? 'Remove bookmark' : 'Save item'}
            className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${
              saved
                ? 'border-violet-400/60 bg-violet-500/85 text-white'
                : 'border-white/20 bg-black/50 text-white/80 hover:bg-black/75 hover:text-white'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
          </button>

          {/* Auto-blur privacy overlay for sensitive items */}
          {item.sensitive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
              <div className="flex items-center gap-1.5 rounded-full border border-white/25 bg-black/65 px-3 py-1.5 text-white backdrop-blur-md">
                <EyeOff className="h-3.5 w-3.5 text-violet-300" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                  Blurred for Privacy
                </span>
              </div>
              <span className="mt-1.5 text-[11px] font-medium text-white/80 drop-shadow">
                Verify ID to view details
              </span>
            </div>
          )}

          {/* Bottom-left location & bottom-right hover action */}
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex max-w-[70%] items-center gap-1 truncate rounded-full bg-black/60 px-2.5 py-1 font-mono text-[10px] text-white/90 backdrop-blur-md">
              <MapPin className="h-3 w-3 shrink-0 text-violet-300" />
              <span className="truncate">{item.location}</span>
            </span>

            <span className="inline-flex translate-y-2 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-black opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              {item.status === 'found' ? 'Claim' : 'View'}
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </div>

        {/* Clean minimal metadata footer */}
        <div className="px-1.5 pb-1 pt-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 font-display text-sm font-bold leading-snug sm:text-[15px]">
              {item.title}
            </h3>
            <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
              {formatRelativeTime(item.datePosted)}
            </span>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
            <span className="flex items-center gap-1 truncate">
              {item.posterVerified && (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              )}
              <span className="truncate">{item.category}</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
              <Lock className="h-2.5 w-2.5" />
              {item.status === 'found' ? 'Q&A Protected' : 'PII Masked'}
            </span>
          </div>
        </div>
      </SpotlightCard>
    </motion.div>
  );
});

ItemCard.displayName = 'ItemCard';
