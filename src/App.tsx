import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  Lock,
  KeyRound,
  SlidersHorizontal,
  X,
  RotateCcw,
  Bookmark,
} from 'lucide-react';
import {
  CATEGORIES,
  CampusLocation,
  CampusUser,
  ClaimRequest,
  ItemCategory,
  ItemReport,
  ItemStatus,
  LostFoundItem,
} from './types';
import { SEED_ITEMS } from './data/seedData';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  createClaimInSupabase,
  createItemInSupabase,
  createReportInSupabase,
  deleteItemInSupabase,
  fetchClaimsFromSupabase,
  fetchItemsFromSupabase,
  markItemReturnedInSupabase,
  updateClaimStatusInSupabase,
} from './lib/backend';
import { AmbientBackdrop } from './components/MotionPrimitives';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { CampusRadarMap } from './components/CampusRadarMap';
import { ItemCard } from './components/ItemCard';
import { SearchPalette } from './components/SearchPalette';
import { ItemDetailOverlay } from './components/ItemDetailOverlay';
import { PostItemModal } from './components/PostItemModal';
import { AuthModal } from './components/AuthModal';
import { MyHubDrawer } from './components/MyHubDrawer';
import { ToastMessage, ToastStack } from './components/Toast';

const STORAGE_KEY = 'manit_lnf_v2_state';

function loadState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [dark, setDark] = useState<boolean>(() => loadState('dark', true));
  const [items, setItems] = useState<LostFoundItem[]>(() => loadState('items', SEED_ITEMS));
  const [savedIds, setSavedIds] = useState<string[]>(() => loadState('saved', []));
  const [user, setUser] = useState<CampusUser | null>(() => loadState('user', null));
  const [claims, setClaims] = useState<ClaimRequest[]>(() => loadState('claims', []));
  const [reports, setReports] = useState<ItemReport[]>(() => loadState('reports', []));

  // Filters
  const [statusFilter, setStatusFilter] = useState<ItemStatus | 'all' | 'saved'>('all');
  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | 'All'>('All');
  const [locationFilter, setLocationFilter] = useState<CampusLocation | 'All'>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'urgent' | 'saved'>('newest');

  // UI Overlays
  const [mapOpen, setMapOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [postInitialType, setPostInitialType] = useState<'lost' | 'found'>('lost');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist state
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem(`${STORAGE_KEY}_dark`, JSON.stringify(dark));
  }, [dark]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_items`, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_saved`, JSON.stringify(savedIds));
  }, [savedIds]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_user`, JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_claims`, JSON.stringify(claims));
  }, [claims]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_reports`, JSON.stringify(reports));
  }, [reports]);

  // Connect to Supabase Auth, Postgres, and Realtime when configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const loadSessionAndData = async () => {
      try {
        const { data: sessionData } = await supabase!.auth.getSession();
        const sessionUser = sessionData.session?.user;
        if (sessionUser?.email) {
          if (!sessionUser.email.toLowerCase().endsWith('@stu.manit.ac.in')) {
            await supabase!.auth.signOut().catch(() => {});
            setUser(null);
            pushToast('Only @stu.manit.ac.in student Google accounts are allowed.', 'info');
          } else {
            setUser({
              id: sessionUser.id,
              email: sessionUser.email,
              name:
                (sessionUser.user_metadata?.full_name as string) ||
                sessionUser.email.split('@')[0],
              rollNo:
                (sessionUser.user_metadata?.roll_no as string) ||
                sessionUser.email.split('@')[0].toUpperCase(),
              verified: true,
              joinedAt: sessionUser.created_at,
            });
          }
        }
        const remoteItems = await fetchItemsFromSupabase(sessionUser?.id);
        setItems(remoteItems);
        if (sessionUser) {
          const remoteClaims = await fetchClaimsFromSupabase();
          setClaims(remoteClaims);
        }
      } catch (err) {
        console.error('Supabase sync failed:', err);
      }
    };

    loadSessionAndData();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const sessionUser = session?.user;
        if (sessionUser?.email) {
          if (!sessionUser.email.toLowerCase().endsWith('@stu.manit.ac.in')) {
            await supabase?.auth.signOut().catch(() => {});
            setUser(null);
            pushToast('Only @stu.manit.ac.in student Google accounts are allowed.', 'info');
            return;
          }
          setUser({
            id: sessionUser.id,
            email: sessionUser.email,
            name:
              (sessionUser.user_metadata?.full_name as string) ||
              sessionUser.email.split('@')[0],
            rollNo:
              (sessionUser.user_metadata?.roll_no as string) ||
              sessionUser.email.split('@')[0].toUpperCase(),
            verified: true,
            joinedAt: sessionUser.created_at,
          });
          fetchClaimsFromSupabase().then(setClaims).catch(() => {});
        }
      },
    );

    const channel = supabase
      .channel('manit-lnf-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'items' },
        () => {
          fetchItemsFromSupabase(user?.id).then(setItems).catch(() => {});
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'claims' },
        () => {
          fetchClaimsFromSupabase().then(setClaims).catch(() => {});
        },
      )
      .subscribe();

    return () => {
      authListener.subscription.unsubscribe();
      supabase?.removeChannel(channel);
    };
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for search palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pushToast = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  const stats = useMemo(
    () => ({
      total: items.length,
      lost: items.filter((i) => i.status === 'lost').length,
      found: items.filter((i) => i.status === 'found').length,
      returned: items.filter((i) => i.status === 'returned').length,
    }),
    [items],
  );

  const filteredItems = useMemo(() => {
    const list = items.filter((item) => {
      if (statusFilter === 'saved' && !savedIds.includes(item.id)) return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'saved' &&
        item.status !== statusFilter
      ) {
        return false;
      }
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (locationFilter !== 'All' && item.location !== locationFilter) return false;
      return true;
    });

    if (sortBy === 'urgent') {
      return [...list].sort((a, b) => {
        const scoreA = a.urgency === 'high' && a.status !== 'returned' ? 1 : 0;
        const scoreB = b.urgency === 'high' && b.status !== 'returned' ? 1 : 0;
        return scoreB - scoreA || b.datePosted.localeCompare(a.datePosted);
      });
    }
    if (sortBy === 'saved') {
      return [...list].sort((a, b) => b.savedCount - a.savedCount);
    }
    return [...list].sort((a, b) => b.datePosted.localeCompare(a.datePosted));
  }, [items, savedIds, statusFilter, categoryFilter, locationFilter, sortBy]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) ?? null,
    [items, selectedItemId],
  );

  const handleToggleSave = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        pushToast('Removed from saved bookmarks', 'info');
        return prev.filter((x) => x !== id);
      }
      pushToast('Item bookmarked safely', 'success');
      return [...prev, id];
    });
  };

  const handleOpenPost = (initialType: 'lost' | 'found' = 'lost') => {
    setPostInitialType(initialType);
    setPostModalOpen(true);
  };

  const handleCreateItem = async (newItem: LostFoundItem) => {
    if (isSupabaseConfigured && user?.id) {
      try {
        const saved = await createItemInSupabase(newItem, user.id, user.email);
        setItems((prev) => [saved, ...prev.filter((i) => i.id !== saved.id)]);
        pushToast(`Published "${saved.title}" live to Supabase!`, 'safety');
        return;
      } catch (err) {
        console.error('Supabase insert failed:', err);
        pushToast('Cloud publish failed — saved locally instead', 'info');
      }
    }
    setItems((prev) => [newItem, ...prev]);
    pushToast(`Published "${newItem.title}" with protected identity`, 'safety');
  };

  const handleSubmitClaim = async (itemId: string, answer: string, note: string) => {
    if (!user) return;
    if (isSupabaseConfigured && user.id) {
      try {
        const savedClaim = await createClaimInSupabase(
          itemId,
          user.id,
          user.name,
          user.email,
          answer,
          note,
        );
        setClaims((prev) => [savedClaim, ...prev]);
        pushToast('Verification answer sent to item owner!', 'safety');
        return;
      } catch (err) {
        console.error('Claim submit failed:', err);
      }
    }
    const newClaim: ClaimRequest = {
      id: `claim-${Date.now()}`,
      itemId,
      claimantName: user.name,
      claimantEmail: user.email,
      answer,
      note,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setClaims((prev) => [newClaim, ...prev]);
    pushToast('Verification answer sent. Review in My Hub!', 'safety');
  };

  const handleApproveClaim = async (claimId: string) => {
    if (isSupabaseConfigured) {
      await updateClaimStatusInSupabase(claimId, 'approved').catch(() => {});
    }
    setClaims((prev) =>
      prev.map((c) => (c.id === claimId ? { ...c, status: 'approved', otpCode: undefined } : c)),
    );
    pushToast('Claim approved! Ready for safe desk handover.', 'safety');
  };

  const handleRejectClaim = async (claimId: string) => {
    if (isSupabaseConfigured) {
      await updateClaimStatusInSupabase(claimId, 'rejected').catch(() => {});
    }
    setClaims((prev) =>
      prev.map((c) => (c.id === claimId ? { ...c, status: 'rejected' } : c)),
    );
    pushToast('Claim request rejected', 'info');
  };

  const handleMarkReturned = async (itemId: string) => {
    if (isSupabaseConfigured) {
      await markItemReturnedInSupabase(itemId).catch(() => {});
    }
    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, status: 'returned', urgency: 'normal' } : i)),
    );
    pushToast('Awesome! Item marked as safely returned.', 'success');
  };

  const handleDeleteItem = async (itemId: string) => {
    if (isSupabaseConfigured) {
      await deleteItemInSupabase(itemId).catch(() => {});
    }
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    if (selectedItemId === itemId) setSelectedItemId(null);
    pushToast('Post removed from campus board', 'info');
  };

  const handleFlagItem = async (itemId: string, reason: ItemReport['reason']) => {
    if (isSupabaseConfigured) {
      await createReportInSupabase(
        itemId,
        reason,
        user?.rollNo || 'Anonymous student',
      ).catch(() => {});
    }
    const rep: ItemReport = {
      id: `rep-${Date.now()}`,
      itemId,
      reason,
      reportedBy: user?.rollNo || 'Anonymous student',
      createdAt: new Date().toISOString(),
    };
    setReports((prev) => [rep, ...prev]);
    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, flagCount: i.flagCount + 1 } : i)),
    );
    pushToast(`Flagged for moderation (${reason})`, 'safety');
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('All');
    setLocationFilter('All');
    setSortBy('newest');
  };

  const hasActiveFilters =
    statusFilter !== 'all' || categoryFilter !== 'All' || locationFilter !== 'All';

  const pendingClaimsCount = claims.filter((c) => c.status === 'pending').length;

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <AmbientBackdrop />

      <Navbar
        dark={dark}
        onToggleTheme={() => setDark((d) => !d)}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={() => {
          if (isSupabaseConfigured && supabase) {
            supabase.auth.signOut().catch(() => {});
          }
          setUser(null);
          pushToast('Signed out of verified session', 'info');
        }}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenPost={handleOpenPost}
        onOpenDashboard={() => setHubOpen(true)}
        pendingClaimsCount={pendingClaimsCount}
      />

      <main className="relative">
        <HeroSection
          stats={stats}
          onReportLost={() => handleOpenPost('lost')}
          onReportFound={() => handleOpenPost('found')}
          onToggleMap={() => setMapOpen((v) => !v)}
          mapOpen={mapOpen}
        />

        {/* Expandable Interactive Campus Radar Map */}
        <AnimatePresence>
          {mapOpen && (
            <CampusRadarMap
              items={items}
              selectedLocation={locationFilter}
              onSelectLocation={setLocationFilter}
              onSelectItem={(it) => setSelectedItemId(it.id)}
              onClose={() => setMapOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Filter & Category Toolbar */}
        <section id="campus-feed" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-5 pt-2 sm:px-6">
          <div className="flex flex-col gap-3 rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)]/75 p-3 backdrop-blur-xl sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Segmented Status Pill with layoutId (horizontally scrollable on small phones) */}
              <div className="flex max-w-full items-center overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--bg)] p-1 no-scrollbar">
                {(['all', 'lost', 'found', 'returned', 'saved'] as const).map((tab) => {
                  const active = statusFilter === tab;
                  return (
                    <button
                      key={tab}
                      onClick={() => setStatusFilter(tab)}
                      className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition sm:px-4 ${
                        active
                          ? 'text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="statusTabPill"
                          className={`absolute inset-0 rounded-full ${
                            tab === 'lost'
                              ? 'bg-red-500'
                              : tab === 'found'
                                ? 'bg-emerald-600'
                                : tab === 'returned'
                                  ? 'bg-violet-600'
                                  : 'bg-zinc-900 dark:bg-zinc-700'
                          }`}
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-1">
                        {tab === 'saved' && <Bookmark className="h-3 w-3" />}
                        {tab}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right controls: location badge + sort + reset */}
              <div className="flex items-center gap-2">
                {locationFilter !== 'All' && (
                  <button
                    onClick={() => setLocationFilter('All')}
                    className="flex items-center gap-1 rounded-full border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 font-mono text-[11px] font-medium text-violet-300"
                  >
                    <span>{locationFilter}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}

                <div className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as 'newest' | 'urgent' | 'saved')
                    }
                    className="bg-transparent text-xs font-medium outline-none"
                    aria-label="Sort items"
                  >
                    <option value="newest" className="bg-zinc-900 text-white">
                      Newest First
                    </option>
                    <option value="urgent" className="bg-zinc-900 text-white">
                      Urgent First
                    </option>
                    <option value="saved" className="bg-zinc-900 text-white">
                      Most Saved
                    </option>
                  </select>
                </div>

                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="glass-pill flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    title="Reset filters"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* Category Chip Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {(['All', ...CATEGORIES] as const).map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`shrink-0 rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition ${
                      active
                        ? 'border-violet-500/50 bg-violet-500/15 text-violet-700 dark:border-violet-400/60 dark:bg-violet-500/20 dark:text-violet-300'
                        : 'border-[var(--border)] bg-transparent text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Masonry Media-First Feed */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="mb-4 flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="font-mono">
              Showing <strong className="text-[var(--text-primary)]">{filteredItems.length}</strong>{' '}
              campus {filteredItems.length === 1 ? 'report' : 'reports'}
            </span>
            <span className="hidden font-mono sm:inline">
              Tip: Press ⌘K to search visually
            </span>
          </div>

          {filteredItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/50 px-6 py-20 text-center"
            >
              <ShieldCheck className="h-10 w-10 text-violet-400/70" />
              <h3 className="mt-3 font-display text-lg font-bold">
                Nothing matches these filters
              </h3>
              <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
                Try clearing a category/location filter or post a new lost &amp; found alert for the campus.
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="glass-pill rounded-full px-4 py-2 text-xs font-semibold"
                  >
                    Clear Filters
                  </button>
                )}
                <button
                  onClick={() => handleOpenPost('lost')}
                  className="btn-bevel rounded-full px-5 py-2 text-xs font-bold"
                >
                  + Post an Item
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3 xl:columns-4">
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item, idx) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    index={idx}
                    saved={savedIds.includes(item.id)}
                    onToggleSave={handleToggleSave}
                    onSelect={(selected) => setSelectedItemId(selected.id)}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* How Safe Handover Works */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)]/80 p-6 backdrop-blur-xl sm:p-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-violet-400">
                  Built-In Safety Protocol
                </span>
                <h2 className="mt-1 font-display text-2xl font-black uppercase tracking-tight sm:text-3xl">
                  Zero Doxxing. Zero Fake Claims.
                </h2>
              </div>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                Upgraded from the open campus board
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: ShieldCheck,
                  step: '01',
                  title: 'Email OTP Verified Students',
                  desc: 'Only @stu.manit.ac.in accounts verified via 6-digit email OTP can publish, stopping spam. Emails stay masked publicly.',
                  color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
                },
                {
                  icon: Lock,
                  step: '02',
                  title: 'Auto-Blur & Challenge Q&A',
                  desc: 'ID cards and wallets blur automatically on the public feed. Found items require answering a proof-of-ownership question.',
                  color: 'text-violet-400 bg-violet-500/10 border-violet-500/25',
                },
                {
                  icon: KeyRound,
                  step: '03',
                  title: 'Safe Desk Handover',
                  desc: 'Approve genuine claims in My Hub and meet safely at CCTV-covered spots like Student Affairs, LRC, or Main Gate.',
                  color: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
                },
              ].map((card) => (
                <div
                  key={card.step}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/50 p-5"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${card.color}`}
                    >
                      <card.icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                      {card.step}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold">{card.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {card.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-center font-mono text-[11px] text-[var(--text-muted)] sm:flex-row sm:px-6 sm:text-left">
          <span>
            MANIT/L&amp;F · Maulana Azad National Institute of Technology, Bhopal
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] ${
              isSupabaseConfigured
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSupabaseConfigured ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {isSupabaseConfigured
              ? 'Live Cloud Sync (Supabase)'
              : 'Local Mode · Ready for Supabase'}
          </span>
          <span>
            Found something valuable? Also hand it to the{' '}
            <strong className="text-amber-400">Student Affairs Office</strong>.
          </span>
        </div>
      </footer>

      {/* Overlays & Modals */}
      <SearchPalette
        open={searchOpen}
        items={items}
        onClose={() => setSearchOpen(false)}
        onSelectItem={(item) => setSelectedItemId(item.id)}
      />

      <ItemDetailOverlay
        item={selectedItem}
        allItems={items}
        saved={selectedItem ? savedIds.includes(selectedItem.id) : false}
        user={user}
        existingClaims={claims}
        onClose={() => setSelectedItemId(null)}
        onToggleSave={handleToggleSave}
        onRequireAuth={() => setAuthModalOpen(true)}
        onSubmitClaim={handleSubmitClaim}
        onMarkReturned={handleMarkReturned}
        onDeleteItem={handleDeleteItem}
        onFlagItem={handleFlagItem}
        onSelectRelated={(rel) => setSelectedItemId(rel.id)}
      />

      <PostItemModal
        open={postModalOpen}
        initialType={postInitialType}
        user={user}
        onClose={() => setPostModalOpen(false)}
        onRequireAuth={() => setAuthModalOpen(true)}
        onCreateItem={handleCreateItem}
        onModerationEvent={pushToast}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onVerified={(verifiedUser) => {
          setUser(verifiedUser);
          pushToast(`Verified as ${verifiedUser.name} (${verifiedUser.rollNo})`, 'safety');
        }}
      />

      <MyHubDrawer
        open={hubOpen}
        user={user}
        items={items}
        claims={claims}
        reports={reports}
        onClose={() => setHubOpen(false)}
        onApproveClaim={handleApproveClaim}
        onRejectClaim={handleRejectClaim}
        onMarkReturned={handleMarkReturned}
        onDeleteItem={handleDeleteItem}
      />

      <ToastStack toasts={toasts} />
    </div>
  );
}
