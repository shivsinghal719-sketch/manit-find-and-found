import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  X,
  Lock,
  AlertCircle,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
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
  const [otpInput, setOtpInput] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const handleGoogleLogin = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError('Google Sign-In requires Supabase to be configured.');
      return;
    }
    setGoogleLoading(true);
    setError('');
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          hd: 'stu.manit.ac.in',
          prompt: 'select_account',
        },
      },
    });
    if (oauthErr) {
      setGoogleLoading(false);
      setError(oauthErr.message);
    }
  };

  useEffect(() => {
    if (!open) {
      setStep('email');
      setOtpInput('');
      setError('');
      setResendTimer(0);
    }
  }, [open]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = window.setTimeout(() => setResendTimer((r) => r - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendTimer]);

  const sendOtpCode = async () => {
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

    if (!isSupabaseConfigured || !supabase) {
      setError('Email OTP service is not configured. Please check Supabase environment variables.');
      return;
    }

    setSending(true);
    setError('');

    const { error: authErr } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: true,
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

    setOtpInput('');
    setStep('otp');
    setResendTimer(30);
  };

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendOtpCode();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanToken = otpInput.replace(/\D/g, '').slice(0, 6);
    if (cleanToken.length !== 6) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError('Email OTP service is not configured.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const localPart = cleanEmail.split('@')[0];

    setVerifying(true);
    setError('');

    const { data, error: verifyErr } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'email',
    });

    setVerifying(false);
    if (verifyErr) {
      setError(verifyErr.message || 'Invalid or expired OTP. Please try again.');
      return;
    }

    const userObj = data.user;
    onVerified({
      id: userObj?.id,
      email: cleanEmail,
      name:
        (userObj?.user_metadata?.full_name as string) ||
        name.trim() ||
        'MANIT Student',
      rollNo:
        (userObj?.user_metadata?.roll_no as string) || localPart.toUpperCase(),
      verified: true,
      joinedAt: userObj?.created_at || new Date().toISOString(),
    });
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
                {step === 'otp' ? (
                  <KeyRound className="h-5 w-5" />
                ) : (
                  <ShieldCheck className="h-6 w-6" />
                )}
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
              {step === 'otp' ? 'Enter Email OTP' : 'Verify Student ID'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {step === 'otp' ? (
                <>
                  Check your inbox at{' '}
                  <strong className="font-mono text-[var(--text-primary)]">{email}</strong> and
                  enter the 6-digit OTP code.
                </>
              ) : (
                <>
                  We&apos;ll send a 6-digit OTP to your <strong>@stu.manit.ac.in</strong> email
                  to verify your identity.
                </>
              )}
            </p>

            {step === 'email' && (
              <>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={googleLoading}
                  className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-white px-4 py-2.5 text-sm font-bold text-zinc-900 shadow-sm transition hover:bg-zinc-100 disabled:opacity-60"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>
                    {googleLoading ? 'Opening Google…' : 'Continue with Google (@stu.manit.ac.in)'}
                  </span>
                </button>

                <div className="my-3.5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                  <div className="h-px flex-1 bg-[var(--border)]" />
                  <span>or use email OTP</span>
                  <div className="h-px flex-1 bg-[var(--border)]" />
                </div>

                <div className="flex items-center gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-300">
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>Your email is masked publicly and never exposed to scrapers.</span>
                </div>
              </>
            )}

            {step === 'otp' ? (
              <form onSubmit={handleVerifyOtp} className="mt-4 space-y-3.5">
                {error && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    6-Digit OTP from Email
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setError('');
                    }}
                    required
                    placeholder="• • • • • •"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.4em] outline-none focus:border-violet-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={verifying || otpInput.length !== 6}
                  className="btn-bevel w-full rounded-full py-2.5 text-sm font-bold disabled:opacity-55"
                >
                  {verifying ? 'Verifying OTP…' : 'Verify & Sign In'}
                </button>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('email');
                      setError('');
                    }}
                    className="flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Change email</span>
                  </button>

                  <button
                    type="button"
                    disabled={resendTimer > 0 || sending}
                    onClick={sendOtpCode}
                    className="font-mono text-[11px] font-semibold text-violet-400 disabled:opacity-50"
                  >
                    {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSendSubmit} className="mt-4 space-y-3">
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
                  {sending ? 'Sending OTP…' : 'Send OTP'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
