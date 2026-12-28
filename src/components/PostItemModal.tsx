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
} from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  CATEGORIES,
  CampusLocation,
  CampusUser,
  ItemCategory,
  LostFoundItem,
  SAFE_HANDOVER_ZONES,
} from '../types';

interface PostItemModalProps {
  open: boolean;
  initialType: 'lost' | 'found';
  user: CampusUser | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onCreateItem: (item: LostFoundItem) => void;
}

export const PostItemModal: React.FC<PostItemModalProps> = ({
  open,
  initialType,
  user,
  onClose,
  onRequireAuth,
  onCreateItem,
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

  useEffect(() => {
    setPostType(initialType);
  }, [initialType, open]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (title.trim().length < 2) {
      setError('Please enter a clear item title (at least 2 characters).');
      return;
    }
    if (postType === 'found' && verificationQuestion.trim().length < 6) {
      setError(
        'Please add a verification question so false claimants cannot steal this item.',
      );
      return;
    }

    const newItem: LostFoundItem = {
      id: `item-${Date.now()}`,
      status: postType,
      title: title.trim(),
      description:
        description.trim() ||
        'No extra description provided. Reach out through verified claim flow.',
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
      gradientFallback:
        postType === 'lost'
          ? 'from-red-600/25 via-zinc-900 to-orange-900/20'
          : 'from-emerald-600/25 via-zinc-900 to-teal-900/20',
    };

    onCreateItem(newItem);
    // Reset form
    setTitle('');
    setDescription('');
    setSpecificSpot('');
    setVerificationQuestion('');
    setImageUrl(undefined);
    setSensitive(false);
    setUrgency('normal');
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

            <form onSubmit={handleSubmit} className="max-h-[78vh] space-y-4 overflow-y-auto p-6">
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

              {/* Description */}
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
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
                    Claimants must answer this before you approve handover &amp; share an OTP.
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
                  className="btn-bevel flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{user ? 'Publish Safely' : 'Verify & Publish'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
