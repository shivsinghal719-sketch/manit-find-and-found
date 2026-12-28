import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, X, Sparkles, Lock, AlertCircle, MailCheck } from 'lucide-react';
import { CampusUser } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onVerified: (user: CampusUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, onVerified }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.endsWith('@stu.manit.ac.in')) {
      setError('Only official @stu.manit.ac.in student emails are allowed.');
      return;
    }
    const localPart = cleanEmail.split('@')[0];
    if (localPart.length < 4) {
      setError('Please enter a valid student scholar email.');
      return;
    }

    if (isSupabaseConfigured && supabase) {
      setSending(true);
      setError('');
      const { error: authErr } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: name.trim() || 'MANIT Student',
            roll_no: localPart.toUpperCase(),
          },
        },
      });
      setSending(false);
      if (authErr) {
        setError(authErr.message);
        return;
      }
      setMagicLinkSent(true);
      return;
    }

    onVerified({
      email: cleanEmail,
      name: name.trim() || 'MANIT Student',
      rollNo: localPart.toUpperCase(),
      verified: true,
      joinedAt: new Date().toISOString(),
    });
    setError('');
    onClose();
  };

  const handleDemoLogin = () => {
    onVerified({
      email: '231112099@stu.manit.ac.in',
      name: 'Riya Deshmukh',
      rollNo: '231112099',
      verified: true,
      joinedAt: new Date().toISOString(),
    });
    setError('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Verify MANIT Student ID"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <button
                onClick={onClose}
                className="glass-pill rounded-full p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h2 className="mt-4 font-display text-2xl font-black tracking-tight">
              Verify Student ID
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Unlike open boards that allow spam posts, posting, revealing blurred IDs, and
              claiming items require a verified <strong>@stu.manit.ac.in</strong> identity.
            </p>

            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-300">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>Your email is masked publicly and never exposed to scrapers.</span>
            </div>

            {magicLinkSent ? (
              <div className="mt-5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-center">
                <MailCheck className="mx-auto h-7 w-7 text-emerald-400" />
                <h3 className="mt-2 font-display text-base font-bold">
                  Check your MANIT inbox
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  We sent a one-click sign-in link to{' '}
                  <strong className="font-mono">{email}</strong>. Click it to verify your
                  account across devices.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMagicLinkSent(false);
                    onClose();
                  }}
                  className="glass-pill mt-4 rounded-full px-4 py-1.5 text-xs font-semibold"
                >
                  Done
                </button>
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Full Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g. Riya Deshmukh"
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Student Email (@stu.manit.ac.in)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError('');
                  }}
                  required
                  placeholder="231112099@stu.manit.ac.in"
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 font-mono text-sm outline-none focus:border-violet-400"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="btn-bevel mt-2 w-full rounded-full py-2.5 text-sm font-bold disabled:opacity-60"
              >
                {sending
                  ? 'Sending Magic Link…'
                  : isSupabaseConfigured
                    ? 'Send Verification Link'
                    : 'Verify & Continue'}
              </button>
            </form>
            )}

            <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              <div className="h-px flex-1 bg-[var(--border)]" />
              <span>or quick preview</span>
              <div className="h-px flex-1 bg-[var(--border)]" />
            </div>

            <button
              type="button"
              onClick={handleDemoLogin}
              className="glass-pill flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-violet-300 transition hover:border-violet-400/50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Try Demo Student (231112099@stu.manit.ac.in)</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
