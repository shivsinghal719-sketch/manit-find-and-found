import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  KeyRound,
  Lock,
  MapPin,
  Send,
  Share2,
  ShieldCheck,
  Tag,
  AlertTriangle,
  Copy,
  Check,
  Trash2,
} from 'lucide-react';
import { CampusUser, ClaimRequest, ItemReport, LostFoundItem } from '../types';
import { formatRelativeTime, maskEmail } from '../data/seedData';

interface ItemDetailOverlayProps {
  item: LostFoundItem | null;
  allItems: LostFoundItem[];
  saved: boolean;
  user: CampusUser | null;
  existingClaims: ClaimRequest[];
  onClose: () => void;
  onToggleSave: (e: React.MouseEvent, id: string) => void;
  onRequireAuth: () => void;
  onSubmitClaim: (itemId: string, answer: string, note: string) => void;
  onMarkReturned: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
  onFlagItem: (itemId: string, reason: ItemReport['reason']) => void;
  onSelectRelated: (item: LostFoundItem) => void;
}

const FLAG_REASONS: ItemReport['reason'][] = [
  'Spam / Fake',
  'Contains Exposed PII',
  'Wrong Location / Info',
  'Already Returned',
];

export const ItemDetailOverlay: React.FC<ItemDetailOverlayProps> = ({
  item,
  allItems,
  saved,
  user,
  existingClaims,
  onClose,
  onToggleSave,
  onRequireAuth,
  onSubmitClaim,
  onMarkReturned,
  onDeleteItem,
  onFlagItem,
  onSelectRelated,
}) => {
  const [revealSensitive, setRevealSensitive] = useState(false);
  const [answer, setAnswer] = useState('');
  const [note, setNote] = useState('');
  const [claimSubmitted, setClaimSubmitted] = useState(false);
  const [showFlagMenu, setShowFlagMenu] = useState(false);
  const [flagged, setFlagged] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setRevealSensitive(false);
    setAnswer('');
    setNote('');
    setClaimSubmitted(false);
    setShowFlagMenu(false);
    setFlagged(false);
    setConfirmDelete(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [item, onClose]);

  const related = item
    ? allItems
        .filter(
          (i) =>
            i.id !== item.id &&
            (i.location === item.location || i.category === item.category),
        )
        .slice(0, 4)
    : [];

  const myClaim = item
    ? existingClaims.find(
        (c) => c.itemId === item.id && user && c.claimantEmail === user.email,
      )
    : undefined;

  const isOwner = Boolean(item && user && (item.posterEmail === user.email || item.isMine));

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!answer.trim()) return;
    onSubmitClaim(item.id, answer.trim(), note.trim());
    setClaimSubmitted(true);
    setAnswer('');
    setNote('');
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-40 overflow-y-auto bg-[var(--bg)]/95 backdrop-blur-xl"
        >
          {/* Sticky overlay top bar */}
          <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/85 px-4 py-3 backdrop-blur-xl sm:px-8">
            <button
              onClick={onClose}
              className="glass-pill flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition hover:border-violet-400/50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to feed</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyLink}
                className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Share</span>
                  </>
                )}
              </button>

              <button
                onClick={(e) => onToggleSave(e, item.id)}
                className={`glass-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  saved ? 'border-violet-400/60 bg-violet-500/20 text-violet-300' : ''
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
                <span>{saved ? 'Saved' : 'Save'}</span>
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowFlagMenu((v) => !v)}
                  className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:border-red-400/40 hover:text-red-400"
                  title="Report post"
                  aria-label="Report post"
                >
                  <Flag className="h-3.5 w-3.5" />
                </button>
                <AnimatePresence>
                  {showFlagMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 shadow-2xl"
                    >
                      <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        Report Issue
                      </div>
                      {FLAG_REASONS.map((reason) => (
                        <button
                          key={reason}
                          onClick={() => {
                            onFlagItem(item.id, reason);
                            setFlagged(true);
                            setShowFlagMenu(false);
                          }}
                          className="w-full rounded-xl px-2.5 py-2 text-left text-xs text-[var(--text-secondary)] transition hover:bg-red-500/10 hover:text-red-400"
                        >
                          {reason}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Main Split View */}
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
            {flagged && (
              <div className="mb-5 flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Thanks for keeping MANIT safe. This report has been logged for review.
                </span>
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left Stage: Large Media */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="lg:col-span-7"
              >
                <div
                  className={`relative overflow-hidden rounded-3xl border border-[var(--border)] bg-gradient-to-br ${item.gradientFallback}`}
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className={`max-h-[68vh] w-full object-cover transition-all duration-500 ${
                        item.sensitive && !revealSensitive ? 'scale-105 blur-2xl brightness-75' : ''
                      }`}
                    />
                  ) : (
                    <div className="flex h-80 items-center justify-center">
                      <span className="font-mono text-sm text-white/50">No Photo Provided</span>
                    </div>
                  )}

                  {/* Top status pill */}
                  <div className="absolute left-4 top-4 flex items-center gap-2">
                    <span
                      className={`rounded-full px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-wider text-white backdrop-blur-md ${
                        item.status === 'lost'
                          ? 'bg-red-500/90'
                          : item.status === 'found'
                            ? 'bg-emerald-500/90'
                            : 'bg-violet-500/90'
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="rounded-full bg-black/60 px-3 py-1 font-mono text-[11px] text-white backdrop-blur-md">
                      {formatRelativeTime(item.datePosted)}
                    </span>
                  </div>

                  {/* Privacy reveal overlay */}
                  {item.sensitive && !revealSensitive && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                      <div className="rounded-3xl border border-white/20 bg-black/70 p-6 backdrop-blur-xl">
                        <EyeOff className="mx-auto h-8 w-8 text-violet-300" />
                        <h3 className="mt-3 font-display text-lg font-bold text-white">
                          Auto-Blurred for Student Safety
                        </h3>
                        <p className="mt-1 max-w-xs text-xs text-zinc-300">
                          Sensitive items like ID cards and wallets are hidden publicly to prevent misuse or doxxing.
                        </p>
                        <button
                          onClick={() => {
                            if (!user) {
                              onRequireAuth();
                            } else {
                              setRevealSensitive(true);
                            }
                          }}
                          className="btn-bevel mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>{user ? 'Reveal for Verification' : 'Verify MANIT ID to Reveal'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Safe Meetup Notice */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)]/80 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      <strong className="text-[var(--text-primary)]">Safe Handover Desk:</strong>{' '}
                      {item.safeHandoverZone}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                    CCTV Recommended
                  </span>
                </div>
              </motion.div>

              {/* Right Sidebar: Rounded Action Panel */}
              <motion.aside
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.08 }}
                className="lg:col-span-5"
              >
                <div className="rounded-[24px] border border-[var(--border)] bg-[var(--bg-surface)] p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-0.5">
                      <Tag className="h-3 w-3 text-violet-400" />
                      {item.category}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-0.5">
                      <MapPin className="h-3 w-3 text-orange-400" />
                      {item.location}
                    </span>
                  </div>

                  <h1 className="mt-3 font-display text-2xl font-black tracking-tight sm:text-3xl">
                    {item.title}
                  </h1>
                  <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
                    Spot: {item.specificSpot}
                  </p>

                  {item.lat !== undefined && item.lng !== undefined && (
                    <a
                      href={`https://www.google.com/maps?q=${item.lat},${item.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 font-mono text-[10px] font-semibold text-sky-400 transition hover:bg-sky-500/20"
                    >
                      <MapPin className="h-3 w-3" />
                      <span>
                        GPS Pin: {item.lat.toFixed(5)}°, {item.lng.toFixed(5)}°
                        {item.gpsAccuracy ? ` (±${Math.round(item.gpsAccuracy)}m)` : ''}
                      </span>
                      <span className="ml-0.5 underline">Open Maps</span>
                    </a>
                  )}

                  <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.description}
                  </p>

                  {/* Masked Poster Identity Card */}
                  <div className="mt-5 flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-500/20 font-display text-sm font-black text-violet-300">
                        {item.posterName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-semibold">
                          <span>{item.posterName}</span>
                          {item.posterVerified && (
                            <ShieldCheck className="h-4 w-4 text-emerald-400" />
                          )}
                        </div>
                        <div className="flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                          <Lock className="h-3 w-3" />
                          <span>{maskEmail(item.posterEmail)}</span>
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-400">
                      Protected
                    </span>
                  </div>

                  {/* Returned Celebration State */}
                  {item.status === 'returned' ? (
                    <div className="mt-5 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 text-center">
                      <CheckCircle2 className="mx-auto h-7 w-7 text-violet-400" />
                      <h3 className="mt-2 font-display text-base font-bold">
                        Safely Returned to Owner
                      </h3>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Verified via campus handover OTP at {item.safeHandoverZone}.
                      </p>
                    </div>
                  ) : myClaim?.status === 'approved' && myClaim.otpCode ? (
                    /* Approved Handover OTP */
                    <div className="mt-5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
                      <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                        <KeyRound className="h-4 w-4" />
                        Claim Approved · Handover OTP
                      </div>
                      <div className="mt-2 flex items-center justify-between rounded-xl bg-black/40 px-4 py-3">
                        <span className="font-mono text-2xl font-bold tracking-[0.3em] text-white">
                          {myClaim.otpCode}
                        </span>
                        <button
                          onClick={() => navigator.clipboard?.writeText(myClaim.otpCode || '')}
                          className="rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
                          title="Copy OTP"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">
                        Share this 6-digit code in person at{' '}
                        <strong>{item.safeHandoverZone}</strong> to confirm handover.
                      </p>
                    </div>
                  ) : claimSubmitted || myClaim ? (
                    <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                      <div className="flex items-center gap-2 font-mono text-xs font-bold text-amber-300">
                        <CheckCircle2 className="h-4 w-4" />
                        Verification Request Sent
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Your answer has been securely routed to {item.posterName}. Once approved,
                        your 6-digit handover OTP will appear in <strong>My Hub</strong>.
                      </p>
                    </div>
                  ) : isOwner ? (
                    <div className="mt-5 space-y-3">
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/50 p-3.5 text-xs text-[var(--text-secondary)]">
                        This is your post. Open <strong>My Hub</strong> to review incoming claims and approve OTP handovers.
                      </div>
                      <button
                        onClick={() => onMarkReturned(item.id)}
                        className="btn-bevel flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Mark as Safely Returned</span>
                      </button>

                      {confirmDelete ? (
                        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-3">
                          <p className="text-center text-xs font-medium text-red-400">
                            Permanently delete this post from the board?
                          </p>
                          <div className="mt-2.5 flex gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(false)}
                              className="glass-pill flex-1 rounded-full py-2 text-xs font-semibold text-[var(--text-secondary)]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteItem(item.id);
                                setConfirmDelete(false);
                                onClose();
                              }}
                              className="flex-1 rounded-full bg-red-600 py-2 text-xs font-bold text-white transition hover:bg-red-500"
                            >
                              Confirm Delete
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(true)}
                          className="flex w-full items-center justify-center gap-2 rounded-full border border-red-500/30 bg-red-500/[0.06] py-2.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete Post</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    /* Challenge-Response Claim Form */
                    <form onSubmit={handleClaim} className="mt-5 space-y-3">
                      <div className="rounded-2xl border border-violet-500/25 bg-violet-500/[0.06] p-3.5">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-violet-400">
                          <Lock className="h-3 w-3" />
                          {item.status === 'found'
                            ? 'Ownership Verification Challenge'
                            : 'Send Safe Lead / Found Alert'}
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-[var(--text-primary)]">
                          {item.status === 'found'
                            ? item.verificationQuestion ||
                              'Describe a unique mark, color detail, or hidden content to prove ownership.'
                            : 'Think you spotted or found this item? Share where you saw it (do not post personal phone numbers).'}
                        </p>
                      </div>

                      <input
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        required
                        placeholder={
                          item.status === 'found'
                            ? 'Type your proof of ownership answer…'
                            : 'e.g. Seen at LRC desk, handed to guard…'
                        }
                        className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none transition focus:border-violet-400"
                      />

                      <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Optional meetup timing (e.g. 5 PM at SAC)"
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs outline-none transition focus:border-violet-400"
                      />

                      <button
                        type="submit"
                        className="btn-bevel flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold"
                      >
                        <Send className="h-4 w-4" />
                        <span>
                          {!user
                            ? 'Verify MANIT ID to Claim'
                            : item.status === 'found'
                              ? 'Submit Verification & Request OTP'
                              : 'Send Safe Lead'}
                        </span>
                      </button>
                    </form>
                  )}
                </div>
              </motion.aside>
            </div>

            {/* Related Items */}
            {related.length > 0 && (
              <div className="mt-12">
                <h2 className="mb-4 font-display text-lg font-black uppercase tracking-tight">
                  Related Items Nearby
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {related.map((rel) => (
                    <button
                      key={rel.id}
                      onClick={() => onSelectRelated(rel)}
                      className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-2 text-left transition hover:border-violet-400/50"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-zinc-800">
                        {rel.imageUrl && (
                          <img
                            src={rel.imageUrl}
                            alt={rel.title}
                            className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
                              rel.sensitive ? 'scale-110 blur-lg' : ''
                            }`}
                          />
                        )}
                        <span
                          className={`absolute left-2 top-2 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white ${
                            rel.status === 'lost'
                              ? 'bg-red-500/85'
                              : rel.status === 'found'
                                ? 'bg-emerald-500/85'
                                : 'bg-violet-500/85'
                          }`}
                        >
                          {rel.status}
                        </span>
                      </div>
                      <div className="px-1 pt-2.5">
                        <div className="truncate font-display text-sm font-bold">{rel.title}</div>
                        <div className="mt-0.5 truncate font-mono text-[10px] text-[var(--text-muted)]">
                          {rel.location} · {rel.category}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
