import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  EyeOff,
  Bookmark,
  ArrowUpRight,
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

    const dotColor =
      item.status === 'lost'
        ? 'bg-red-500'
        : item.status === 'found'
          ? 'bg-emerald-500'
          : 'bg-zinc-400';

    return (
      <motion.div
        ref={ref}
        layout
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{
          duration: 0.36,
          delay: Math.min(index * 0.04, 0.24),
          ease: [0.22, 1, 0.36, 1],
        }}
        className="break-inside-avoid"
      >
        <SpotlightCard
          onClick={() => onSelect(item)}
          className="cursor-pointer rounded-xl bg-transparent transition"
        >
          {/* Unboxed media-first frame (motionsites.ai style) */}
          <div
            className={`relative w-full overflow-hidden rounded-xl border border-[var(--border)] bg-gradient-to-br ${item.gradientFallback} ${aspectClass}`}
          >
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
                className={`h-full w-full object-cover transition-all duration-500 group-hover:scale-[1.03] ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                } ${item.sensitive ? 'scale-110 blur-xl brightness-75' : ''}`}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                <span className="font-mono text-[10px] uppercase tracking-widest text-white/45">
                  {item.category}
                </span>
                <span className="mt-1 font-display text-sm font-bold text-white/75">
                  No photo
                </span>
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25" />

            {/* Single compact glass status pill */}
            <div className="absolute left-2.5 top-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                {item.status === 'returned' ? (
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                ) : (
                  <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
                )}
                {item.status}
              </span>
            </div>

            {/* Minimal bookmark button */}
            <button
              onClick={(e) => onToggleSave(e, item.id)}
              aria-label={saved ? 'Remove bookmark' : 'Save item'}
              className={`absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md transition ${
                saved
                  ? 'bg-white text-black'
                  : 'bg-black/50 text-white/80 opacity-0 hover:bg-black/75 group-hover:opacity-100 sm:opacity-0 opacity-100'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
            </button>

            {/* Privacy blur overlay */}
            {item.sensitive && (
              <div className="absolute inset-0 flex items-center justify-center p-3">
                <div className="flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-white backdrop-blur-md">
                  <EyeOff className="h-3.5 w-3.5 text-zinc-300" />
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider">
                    Sensitive · Blurred
                  </span>
                </div>
              </div>
            )}

            {/* Hover quick action */}
            <span className="absolute bottom-2.5 right-2.5 inline-flex translate-y-1.5 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-black opacity-0 shadow-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
              {item.status === 'found' ? 'Claim' : 'Open'}
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>

          {/* Crisp single-row caption below photo (zero box clutter) */}
          <div className="flex items-baseline justify-between gap-2 px-0.5 pb-1 pt-2.5">
            <h3 className="line-clamp-1 font-sans text-[13.5px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
              {item.title}
            </h3>
            <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
              {item.location.split(' ')[0]} · {formatRelativeTime(item.datePosted)}
            </span>
          </div>
        </SpotlightCard>
      </motion.div>
    );
  },
);

ItemCard.displayName = 'ItemCard';
