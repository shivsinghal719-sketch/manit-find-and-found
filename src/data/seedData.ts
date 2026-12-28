import { LostFoundItem } from '../types';

export const SEED_ITEMS: LostFoundItem[] = [
  {
    id: 'item-1',
    status: 'lost',
    title: 'Black boAt Airdopes 141',
    description:
      'Matte black charging case with a tiny hairline scratch near the hinge. Left them on the 2nd floor reading table near the window sockets during evening study.',
    category: 'Electronics',
    location: 'Library (LRC)',
    specificSpot: '2nd Floor, Silent Reading Zone',
    datePosted: '2026-12-28T10:15:00Z',
    imageUrl:
      'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?auto=format&fit=crop&w=900&q=80',
    imageAspect: 'square',
    posterName: 'Aarav Sharma',
    posterEmail: '231112045@stu.manit.ac.in',
    posterVerified: true,
    safeHandoverZone: 'LRC Main Library Security Desk',
    urgency: 'high',
    savedCount: 7,
    flagCount: 0,
    gradientFallback: 'from-violet-600/30 via-zinc-900 to-fuchsia-900/20',
  },
  {
    id: 'item-2',
    status: 'found',
    title: 'MANIT Student ID Card (CSE)',
    description:
      'Found dropped near the stairs outside the main canteen right after lunch rush. Photo is blurred automatically to protect the student’s personal information.',
    category: 'ID / Cards',
    location: 'Canteen / SAC',
    specificSpot: 'Outside Nescafe Stairs',
    datePosted: '2026-12-28T08:40:00Z',
    imageUrl:
      'https://images.unsplash.com/photo-1578662996442-48f60103fc96?auto=format&fit=crop&w=900&q=80',
    imageAspect: 'landscape',
    sensitive: true,
    posterName: 'Priya Verma',
    posterEmail: '221114089@stu.manit.ac.in',
    posterVerified: true,
    verificationQuestion: 'What is the last 4 digits of your Scholar Number and the color of your lanyard?',
    safeHandoverZone: 'Student Affairs Office (Admin Block)',
    urgency: 'high',
    savedCount: 12,
    flagCount: 0,
    gradientFallback: 'from-emerald-600/30 via-zinc-900 to-teal-900/20',
  },
  {
    id: 'item-3',
    status: 'found',
    title: 'Silver Cycle & Hostel Keyring',
    description:
      'Set of 3 keys attached to a blue silicone loop and a small metallic token. Picked up from the parking lane near Hostel 4.',
    category: 'Keys',
    location: 'Hostel Block',
    specificSpot: 'Hostel 4 Cycle Stand',
    datePosted: '2026-12-27T17:20:00Z',
    imageUrl:
      'https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=900&q=80',
    imageAspect: 'portrait',
    posterName: 'Rohan Kulkarni',
    posterEmail: '241116012@stu.manit.ac.in',
    posterVerified: true,
    verificationQuestion: 'What brand/text is engraved on the largest key or metallic token?',
    safeHandoverZone: 'Hostel Warden / Caretaker Desk',
    savedCount: 4,
    flagCount: 0,
    gradientFallback: 'from-amber-600/25 via-zinc-900 to-orange-900/20',
  },
  {
    id: 'item-4',
    status: 'lost',
    title: 'Casio FX-991CW Scientific Calculator',
    description:
      'Left behind after the Engineering Mathematics quiz in NTB-204. Has a small neon green tape strip on the back slide cover.',
    category: 'Electronics',
    location: 'Academic Block',
    specificSpot: 'NTB-204, Back Row',
    datePosted: '2026-12-27T12:05:00Z',
    imageUrl:
      'https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&w=900&q=80',
    imageAspect: 'landscape',
    posterName: 'Ananya Gupta',
    posterEmail: '241113077@stu.manit.ac.in',
    posterVerified: true,
    safeHandoverZone: 'Student Affairs Office (Admin Block)',
    savedCount: 9,
    flagCount: 0,
    gradientFallback: 'from-sky-600/30 via-zinc-900 to-indigo-900/20',
  },
  {
    id: 'item-5',
    status: 'found',
    title: 'Matte Steel Milton Thermosteel Bottle',
    description:
      '1L insulated water bottle with a matte slate finish. Has two stickers near the base. Found near the badminton court benches.',
    category: 'Bottles',
    location: 'Sports Complex',
    specificSpot: 'Indoor Badminton Court',
    datePosted: '2026-12-26T18:50:00Z',
    imageUrl:
      'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80',
    imageAspect: 'portrait',
    posterName: 'Kabir Mehta',
    posterEmail: '221118034@stu.manit.ac.in',
    posterVerified: true,
    verificationQuestion: 'Describe the two stickers on the bottom half of the bottle.',
    safeHandoverZone: 'Sports Complex Guard Post',
    savedCount: 3,
    flagCount: 0,
    gradientFallback: 'from-teal-600/30 via-zinc-900 to-cyan-900/20',
  },
  {
    id: 'item-6',
    status: 'returned',
    title: 'Brown Leather Bifold Wallet',
    description:
      'Safely returned to the owner via Main Gate Security Booth after matching the handover OTP and verifying the cards inside.',
    category: 'Wallets',
    location: 'Main Gate',
    specificSpot: 'Auto Stand Walkway',
    datePosted: '2026-12-25T15:10:00Z',
    imageUrl:
      'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80',
    imageAspect: 'landscape',
    sensitive: true,
    posterName: 'Siddharth Joshi',
    posterEmail: '211112018@stu.manit.ac.in',
    posterVerified: true,
    safeHandoverZone: 'Main Gate Security Booth (CCTV)',
    savedCount: 19,
    flagCount: 0,
    gradientFallback: 'from-emerald-600/25 via-zinc-900 to-green-900/20',
  },
  {
    id: 'item-7',
    status: 'lost',
    title: 'Navy Wildcraft Laptop Backpack',
    description:
      'Contains handwritten DSA spiral notebook and a blue folder. Forgot near the back exit after the tech club orientation.',
    category: 'Bags',
    location: 'Auditorium',
    specificSpot: 'Main Hall Row G',
    datePosted: '2026-12-26T16:30:00Z',
    imageUrl:
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
    imageAspect: 'portrait',
    posterName: 'Neha Patel',
    posterEmail: '231115022@stu.manit.ac.in',
    posterVerified: true,
    safeHandoverZone: 'Auditorium Main Lobby',
    urgency: 'high',
    savedCount: 6,
    flagCount: 0,
    gradientFallback: 'from-indigo-600/30 via-zinc-900 to-violet-900/20',
  },
  {
    id: 'item-8',
    status: 'found',
    title: 'Handwritten Operating Systems Notes',
    description:
      'Black ring-bound notebook filled with neat OS scheduling & deadlock diagrams. Found on the wooden bench near the library lawn.',
    category: 'Books & Notes',
    location: 'Library (LRC)',
    specificSpot: 'Library Front Lawn Bench',
    datePosted: '2026-12-24T11:45:00Z',
    imageUrl:
      'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80',
    imageAspect: 'square',
    posterName: 'Devansh Singh',
    posterEmail: '221112091@stu.manit.ac.in',
    posterVerified: true,
    verificationQuestion: 'Whose initials or quote is written on the inside front cover?',
    safeHandoverZone: 'LRC Main Library Security Desk',
    savedCount: 8,
    flagCount: 0,
    gradientFallback: 'from-rose-600/25 via-zinc-900 to-amber-900/20',
  },
];

export function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!user || !domain) return 'Verified student';
  const prefix = user.slice(0, Math.min(2, user.length));
  return `${prefix}${'•'.repeat(Math.max(3, Math.min(6, user.length - 2)))}@${domain}`;
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return '1d ago';
  if (days < 30) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
}

export function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}
