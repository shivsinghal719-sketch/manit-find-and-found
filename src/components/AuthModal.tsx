import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  X,
  Sparkles,
  Lock,
  AlertCircle,
  MailCheck,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { CampusUser } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { generateOtp } from '../data/seedData';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onVerified: (user: CampusUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, onVerified }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [localOtp, setLocalOtp] = useState<string | null>(null);
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (!open) {
      setStep('email');
      setOtpInput('');
      setLocalOtp(null);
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

    setSending(true);
    setError('');

    if (isSupabaseConfigured && supabase) {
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
      setLocalOtp(null);
    } else {
      // Local fallback mode: generate & preview 6-digit email OTP
      const code = generateOtp();
      setLocalOtp(code);
      setSending(false);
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
      setError('Please enter the 6-digit OTP sent to your student email.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const localPart = cleanEmail.split('@')[0];

    setVerifying(true);
    setError('');

    if (isSupabaseConfigured && supabase) {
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
      return;
    }

    // Local verification
    setVerifying(false);
    if (cleanToken !== localOtp) {
      setError('Incorrect OTP code. Please check and try again.');
      return;
    }

    onVerified({
      email: cleanEmail,
      name: name.trim() || 'MANIT Student',
      rollNo: localPart.toUpperCase(),
      verified: true,
      joinedAt: new Date().toISOString(),
    });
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
                  We sent a 6-digit verification code to{' '}
                  <strong className="font-mono text-[var(--text-primary)]">{email}</strong>.
                </>
              ) : (
                <>
                  Verify your <strong>@stu.manit.ac.in</strong> email with a 6-digit OTP to
                  post, reveal blurred IDs, and claim items safely.
                </>
              )}
            </p>

            {step === 'email' && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-300">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Your email is masked publicly and never exposed to scrapers.</span>
              </div>
            )}

            {step === 'otp' ? (
              <form onSubmit={handleVerifyOtp} className="mt-4 space-y-3.5">
                {error && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {localOtp && (
                  <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                    <span className="flex items-center gap-1.5">
                      <MailCheck className="h-4 w-4 shrink-0" />
                      <span>Local mode OTP:</span>
                    </span>
                    <strong className="font-mono text-sm tracking-[0.25em] text-white">
                      {localOtp}
                    </strong>
                  </div>
                )}

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    6-Digit Verification Code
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
                  {verifying ? 'Verifying OTP…' : 'Verify Email & Sign In'}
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
                  {sending ? 'Sending Email OTP…' : 'Send 6-Digit Email OTP'}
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
