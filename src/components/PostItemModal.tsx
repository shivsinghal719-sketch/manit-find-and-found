import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Upload,
  ShieldCheck,
  EyeOff,
  Lock,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldBan,
  AlertTriangle,
  Crosshair,
  Copy,
  Check,
  Mail,
} from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  CATEGORIES,
  CampusLocation,
  CampusUser,
  ItemCategory,
  LostFoundItem,
  SAFE_HANDOVER_ZONES,
  findNearestCampusLocation,
} from '../types';
import {
  MAX_STRIKES,
  UserModerationRecord,
  getModerationRecord,
  getRemainingCooldownSeconds,
  recordPostTimestamp,
  recordStrike,
  validatePostContent,
} from '../lib/moderation';

interface PostItemModalProps {
  open: boolean;
  initialType: 'lost' | 'found';
  user: CampusUser | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onCreateItem: (item: LostFoundItem) => void;
  onModerationEvent?: (message: string, tone?: 'info' | 'safety') => void;
}

export const PostItemModal: React.FC<PostItemModalProps> = ({
  open,
  initialType,
  user,
  onClose,
  onRequireAuth,
  onCreateItem,
  onModerationEvent,
}) => {
  const [postType, setPostType] = useState<'lost' | 'found'>(initialType);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [location, setLocation] = useState<CampusLocation>('Library (LRC)');
  const [specificSpot, setSpecificSpot] = useState('');
  const [safeHandoverZone, setSafeHandoverZone] = useState(SAFE_HANDOVER_ZONES[1]);
  const [verificationQuestion, setVerificationQuestion] = useState('');
  const [sensitive, setSensitive] = useState(false);
  const [urgency, setUrgency] = useState<'high' | 'normal'>('normal');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [modRecord, setModRecord] = useState<UserModerationRecord>({
    strikes: 0,
    banned: false,
  });
  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
  } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [copiedAppealEmail, setCopiedAppealEmail] = useState(false);

  const ADMIN_APPEAL_EMAIL = 'shivsinghal72@gmail.com';

  useEffect(() => {
    setPostType(initialType);
    if (open && user?.email) {
      setModRecord(getModerationRecord(user.email));
      setCooldownLeft(getRemainingCooldownSeconds(user.email));
      setError('');
    }
  }, [initialType, open, user?.email]);

  useEffect(() => {
    if (!open || !user?.email) return;
    const tick = () => {
      setCooldownLeft(getRemainingCooldownSeconds(user.email));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [open, user?.email]);

  useEffect(() => {
    if (category === 'ID / Cards' || category === 'Wallets') {
      setSensitive(true);
    }
  }, [category]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      setImageUrl(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const handlePinGps = () => {
    if (!navigator.geolocation) {
      setGpsError('GPS geolocation is not supported by your browser.');
      return;
    }
    setGpsLoading(true);
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = pos.coords.accuracy;
        setGpsCoords({ lat, lng, accuracy });
        const nearest = findNearestCampusLocation(lat, lng);
        setLocation(nearest);
        if (!specificSpot.trim()) {
          setSpecificSpot(`GPS pinned near ${nearest}`);
        }
        setGpsLoading(false);
      },
      (err) => {
        setGpsLoading(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Enable GPS access to pinpoint the spot.'
            : 'Unable to fetch GPS location. Try again outdoors or near a window.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }

    const latestMod = getModerationRecord(user.email);
    setModRecord(latestMod);
    if (latestMod.banned) {
      setError('Your account is banned from posting due to repeated spam/gibberish warnings.');
      return;
    }

    const remaining = getRemainingCooldownSeconds(user.email);
    if (remaining > 0) {
      setCooldownLeft(remaining);
      setError(`Anti-spam cooldown active. Please wait ${remaining}s before posting again.`);
      return;
    }

    const check = validatePostContent(
      title,
      description,
      postType,
      postType === 'found' ? verificationQuestion : undefined,
    );

    if (!check.valid) {
      if (check.isStrikeWorthy) {
        const updated = recordStrike(user.email, check.reason || 'Random/low-quality content');
        setModRecord(updated);
        if (updated.banned) {
          const banMsg = `Strike ${updated.strikes}/${MAX_STRIKES}: Account banned from posting due to repeated random/spam submissions.`;
          setError(banMsg);
          onModerationEvent?.(banMsg, 'info');
        } else {
          const warnMsg = `Warning ${updated.strikes}/${MAX_STRIKES}: ${check.reason} (${MAX_STRIKES - updated.strikes} warning${MAX_STRIKES - updated.strikes === 1 ? '' : 's'} left before ban)`;
          setError(warnMsg);
          onModerationEvent?.(warnMsg, 'info');
        }
      } else {
        setError(check.reason || 'Please provide valid item details.');
      }
      return;
    }

    const newItem: LostFoundItem = {
      id: `item-${Date.now()}`,
      status: postType,
      title: title.trim(),
      description: description.trim(),
      category,
      location,
      specificSpot: specificSpot.trim() || location,
      datePosted: new Date().toISOString(),
      imageUrl,
      imageAspect: 'landscape',
      sensitive,
      posterName: user.name,
      posterEmail: user.email,
      posterVerified: true,
      verificationQuestion:
        postType === 'found' ? verificationQuestion.trim() : undefined,
      safeHandoverZone,
      urgency,
      savedCount: 0,
      flagCount: 0,
      isMine: true,
      lat: gpsCoords?.lat,
      lng: gpsCoords?.lng,
      gpsAccuracy: gpsCoords?.accuracy,
      gradientFallback:
        postType === 'lost'
          ? 'from-red-600/25 via-zinc-900 to-orange-900/20'
          : 'from-emerald-600/25 via-zinc-900 to-teal-900/20',
    };

    recordPostTimestamp(user.email);
    setCooldownLeft(getRemainingCooldownSeconds(user.email));
    onCreateItem(newItem);
    // Reset form
    setTitle('');
    setDescription('');
    setSpecificSpot('');
    setVerificationQuestion('');
    setImageUrl(undefined);
    setSensitive(false);
    setUrgency('normal');
    setGpsCoords(null);
    setGpsError('');
    setError('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Report lost or found item"
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative my-8 w-full max-w-xl overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
              <div>
                <h2 className="font-display text-xl font-black tracking-tight">
                  Post to MANIT Board
                </h2>
                <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                  Protected posting · Zero public PII exposure
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modRecord.banned ? (
              <div className="p-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/40 bg-red-500/15 text-red-400">
                  <ShieldBan className="h-7 w-7" />
                </div>
                <h3 className="mt-4 font-display text-xl font-black text-red-400">
                  Posting Access Banned
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Your account (<strong>{user?.rollNo}</strong>) received{' '}
                  <strong>
                    {modRecord.strikes}/{MAX_STRIKES} warnings
                  </strong>{' '}
                  for submitting random/gibberish or spam content and has been banned from posting.
                </p>
                {modRecord.lastStrikeReason && (
                  <div className="mt-3 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-3 py-2 font-mono text-[11px] text-red-300">
                    Last reason: {modRecord.lastStrikeReason}
                  </div>
                )}
                <div className="mt-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/70 p-3.5 text-left">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    To appeal this ban, contact the admin:
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={`mailto:${ADMIN_APPEAL_EMAIL}?subject=${encodeURIComponent(`MANIT L&F Ban Appeal - ${user?.rollNo || 'Student'}`)}&body=${encodeURIComponent(`Hi Admin,\n\nMy MANIT Find & Found account (${user?.email || ''}) was banned after ${modRecord.strikes}/${MAX_STRIKES} warnings.\nLast reason: ${modRecord.lastStrikeReason || 'N/A'}\n\nPlease review my account.\nThanks!`)}`}
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-violet-400 underline-offset-2 hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>{ADMIN_APPEAL_EMAIL}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(ADMIN_APPEAL_EMAIL).catch(() => {});
                        setCopiedAppealEmail(true);
                        setTimeout(() => setCopiedAppealEmail(false), 1800);
                      }}
                      className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold"
                    >
                      {copiedAppealEmail ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="glass-pill mt-5 rounded-full px-6 py-2 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="max-h-[78vh] space-y-4 overflow-y-auto p-5 sm:p-6">
              {/* Active strike warning badge */}
              {user && modRecord.strikes > 0 && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div>
                    <strong className="text-amber-300">
                      Warning {modRecord.strikes}/{MAX_STRIKES} on your account.
                    </strong>{' '}
                    Please write clear, genuine item details — {MAX_STRIKES - modRecord.strikes}{' '}
                    more strike{MAX_STRIKES - modRecord.strikes === 1 ? '' : 's'} will ban you from posting.
                  </div>
                </div>
              )}

              {/* Cooldown active banner */}
              {user && cooldownLeft > 0 && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-violet-500/35 bg-violet-500/10 p-3 text-xs text-violet-200">
                  <Clock className="h-4 w-4 shrink-0 text-violet-400" />
                  <span>
                    Anti-spam cooldown active — please wait{' '}
                    <strong className="font-mono">{cooldownLeft}s</strong> before submitting another post.
                  </span>
                </div>
              )}

              {!user && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>Verify your @stu.manit.ac.in ID to prevent spam posts.</span>
                  </div>
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="shrink-0 rounded-full bg-amber-400 px-3 py-1 font-mono text-[10px] font-bold text-black"
                  >
                    Verify
                  </button>
                </div>
              )}

              {/* Animated Lost / Found Switcher */}
              <div className="grid grid-cols-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-1">
                {(['lost', 'found'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setPostType(t)}
                    className={`relative rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                      postType === t
                        ? 'text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {postType === t && (
                      <motion.div
                        layoutId="postTypePill"
                        className={`absolute inset-0 rounded-xl ${
                          t === 'lost' ? 'bg-red-500' : 'bg-emerald-600'
                        }`}
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">
                      {t === 'lost' ? 'I Lost Something' : 'I Found Something'}
                    </span>
                  </button>
                ))}
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Title */}
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Item Name *
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  maxLength={100}
                  placeholder="e.g. Black boAt Airdopes 141, Casio FX-991CW"
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none transition focus:border-violet-400"
                />
              </div>

              {/* Category + Location */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ItemCategory)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none transition focus:border-violet-400"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Campus Zone *
                  </label>
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value as CampusLocation)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none transition focus:border-violet-400"
                  >
                    {CAMPUS_LOCATIONS.map((l) => (
                      <option key={l.name} value={l.name}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Specific Spot + Safe Handover Desk */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Specific Spot
                  </label>
                  <input
                    value={specificSpot}
                    onChange={(e) => setSpecificSpot(e.target.value)}
                    placeholder="e.g. NTB-204, 2nd floor table"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none transition focus:border-violet-400"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Safe Handover Desk
                  </label>
                  <select
                    value={safeHandoverZone}
                    onChange={(e) => setSafeHandoverZone(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none transition focus:border-violet-400"
                  >
                    {SAFE_HANDOVER_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* GPS Pinpoint Location */}
              <div className="rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Crosshair className="h-4 w-4 shrink-0 text-sky-400" />
                    <span className="font-semibold text-[var(--text-primary)]">
                      {gpsCoords
                        ? 'Exact GPS Location Pinned'
                        : 'Pinpoint exact spot with GPS (optional)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {gpsCoords && (
                      <button
                        type="button"
                        onClick={() => setGpsCoords(null)}
                        className="rounded-full border border-[var(--border)] px-2.5 py-1 font-mono text-[10px] text-[var(--text-muted)] hover:text-red-400"
                      >
                        Clear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handlePinGps}
                      disabled={gpsLoading}
                      className="rounded-full bg-sky-500/20 px-3 py-1 font-mono text-[10px] font-bold text-sky-400 transition hover:bg-sky-500/30 disabled:opacity-60"
                    >
                      {gpsLoading
                        ? 'Locating…'
                        : gpsCoords
                          ? 'Update GPS'
                          : 'Use My GPS'}
                    </button>
                  </div>
                </div>
                {gpsCoords && (
                  <p className="mt-1.5 font-mono text-[10px] text-sky-300">
                    {gpsCoords.lat.toFixed(5)}° N, {gpsCoords.lng.toFixed(5)}° E (±
                    {Math.round(gpsCoords.accuracy)}m) · Auto-matched to {location}
                  </p>
                )}
                {gpsError && (
                  <p className="mt-1.5 text-[11px] text-red-400">{gpsError}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Description * (min 2 meaningful words)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  required
                  maxLength={1000}
                  placeholder="Color, brand, scratches (don’t reveal secret marks if you found it!)"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none transition focus:border-violet-400"
                />
              </div>

              {/* Challenge Question for FOUND items */}
              {postType === 'found' && (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3.5">
                  <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    <Lock className="h-3.5 w-3.5" />
                    Ownership Verification Question *
                  </label>
                  <input
                    value={verificationQuestion}
                    onChange={(e) => setVerificationQuestion(e.target.value)}
                    required
                    placeholder="e.g. What sticker is on the back? / Last 4 digits of ID?"
                    className="w-full rounded-xl border border-emerald-500/30 bg-[var(--bg)] px-3.5 py-2 text-sm outline-none transition focus:border-emerald-400"
                  />
                  <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                    Claimants must answer this before you approve handover &amp; arrange pickup.
                  </p>
                </div>
              )}

              {/* Photo Upload */}
              <div>
                <label className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg)]/60 p-3.5 transition hover:border-violet-400/60">
                  <div className="flex items-center gap-3">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt="Preview"
                        className={`h-12 w-12 rounded-xl object-cover ${
                          sensitive ? 'blur-sm' : ''
                        }`}
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                        <Upload className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <div className="text-xs font-semibold">
                        {imageUrl ? 'Photo attached (click to change)' : 'Attach photo (optional)'}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Max 5 MB · Stored locally without public contact tags
                      </div>
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Privacy & Urgency Toggles */}
              <div className="flex flex-wrap items-center gap-3">
                <label className="glass-pill flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-xs">
                  <input
                    type="checkbox"
                    checked={sensitive}
                    onChange={(e) => setSensitive(e.target.checked)}
                    className="accent-violet-500"
                  />
                  <EyeOff className="h-3.5 w-3.5 text-violet-400" />
                  <span>Auto-blur photo (ID / Wallet)</span>
                </label>

                <label className="glass-pill flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-xs">
                  <input
                    type="checkbox"
                    checked={urgency === 'high'}
                    onChange={(e) => setUrgency(e.target.checked ? 'high' : 'normal')}
                    className="accent-amber-400"
                  />
                  <span className="text-amber-400">Mark as Urgent</span>
                </label>
              </div>

              {/* Submit */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="glass-pill rounded-full px-5 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(user && cooldownLeft > 0)}
                  className="btn-bevel flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {user && cooldownLeft > 0 ? (
                    <>
                      <Clock className="h-4 w-4" />
                      <span>Wait {cooldownLeft}s</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{user ? 'Publish Safely' : 'Verify & Publish'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
