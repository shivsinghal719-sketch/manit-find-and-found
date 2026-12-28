import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  CheckCircle2,
  Trash2,
  KeyRound,
  Inbox,
  ShieldAlert,
  FileText,
} from 'lucide-react';
import { CampusUser, ClaimRequest, ItemReport, LostFoundItem } from '../types';

interface MyHubDrawerProps {
  open: boolean;
  user: CampusUser | null;
  items: LostFoundItem[];
  claims: ClaimRequest[];
  reports: ItemReport[];
  onClose: () => void;
  onApproveClaim: (claimId: string) => void;
  onRejectClaim: (claimId: string) => void;
  onMarkReturned: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
}

export const MyHubDrawer: React.FC<MyHubDrawerProps> = ({
  open,
  user,
  items,
  claims,
  reports,
  onClose,
  onApproveClaim,
  onRejectClaim,
  onMarkReturned,
  onDeleteItem,
}) => {
  const [tab, setTab] = useState<'claims' | 'posts' | 'flags'>('claims');

  const myPosts = items.filter((i) => i.isMine || (user && i.posterEmail === user.email));
  const relevantClaims = claims;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="My Hub"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-black">My Safety Hub</h2>
                <p className="font-mono text-[11px] text-emerald-400">
                  {user ? `${user.name} · ${user.rollNo}` : 'Guest view'}
                </p>
              </div>
              <button
                onClick={onClose}
                className="glass-pill rounded-full p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-3 gap-1 border-b border-[var(--border)] p-2">
              <button
                onClick={() => setTab('claims')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                  tab === 'claims'
                    ? 'bg-violet-500/15 text-violet-400'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Inbox className="h-3.5 w-3.5" />
                Claims ({relevantClaims.length})
              </button>
              <button
                onClick={() => setTab('posts')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                  tab === 'posts'
                    ? 'bg-violet-500/15 text-violet-400'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Posts ({myPosts.length})
              </button>
              <button
                onClick={() => setTab('flags')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                  tab === 'flags'
                    ? 'bg-violet-500/15 text-violet-400'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Flags ({reports.length})
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {tab === 'claims' &&
                (relevantClaims.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                    No verification claims submitted yet. Open any found item to test the OTP claim flow!
                  </div>
                ) : (
                  relevantClaims.map((claim) => {
                    const item = items.find((i) => i.id === claim.itemId);
                    return (
                      <div
                        key={claim.id}
                        className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-sm font-bold">
                              {item?.title || 'Campus Item'}
                            </div>
                            <div className="font-mono text-[10px] text-[var(--text-muted)]">
                              By {claim.claimantName}
                            </div>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                              claim.status === 'approved'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : claim.status === 'rejected'
                                  ? 'bg-red-500/15 text-red-400'
                                  : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {claim.status}
                          </span>
                        </div>

                        <div className="mt-2.5 rounded-xl bg-[var(--bg)]/70 p-2.5 text-xs">
                          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                            Answer:
                          </span>{' '}
                          {claim.answer}
                        </div>

                        {claim.status === 'approved' && claim.otpCode && (
                          <div className="mt-2.5 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                            <span className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-400">
                              <KeyRound className="h-3.5 w-3.5" />
                              Handover OTP
                            </span>
                            <span className="font-mono text-sm font-bold tracking-[0.2em] text-emerald-300">
                              {claim.otpCode}
                            </span>
                          </div>
                        )}

                        {claim.status === 'pending' && (
                          <div className="mt-3 flex gap-2">
                            <button
                              onClick={() => onApproveClaim(claim.id)}
                              className="flex-1 rounded-full bg-emerald-600 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500"
                            >
                              Approve &amp; Issue OTP
                            </button>
                            <button
                              onClick={() => onRejectClaim(claim.id)}
                              className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:border-red-500/40 hover:text-red-400"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                ))}

              {tab === 'posts' &&
                (myPosts.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                    You haven&apos;t posted any items yet.
                  </div>
                ) : (
                  myPosts.map((post) => (
                    <div
                      key={post.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-bold">{post.title}</div>
                          <div className="font-mono text-[10px] text-[var(--text-muted)]">
                            {post.location} · {post.status.toUpperCase()}
                          </div>
                        </div>
                        <button
                          onClick={() => onDeleteItem(post.id)}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-400"
                          title="Delete post"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {post.status !== 'returned' && (
                        <button
                          onClick={() => onMarkReturned(post.id)}
                          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/15 py-1.5 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/25"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Safely Returned
                        </button>
                      )}
                    </div>
                  ))
                ))}

              {tab === 'flags' &&
                (reports.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                    No moderation flags logged. Community feed is clean!
                  </div>
                ) : (
                  reports.map((rep) => {
                    const item = items.find((i) => i.id === rep.itemId);
                    return (
                      <div
                        key={rep.id}
                        className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-3.5 text-xs"
                      >
                        <div className="font-bold text-amber-300">{rep.reason}</div>
                        <div className="mt-1 text-[var(--text-secondary)]">
                          Item: {item?.title || rep.itemId}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          Flagged by {rep.reportedBy}
                        </div>
                      </div>
                    );
                  })
                ))}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
