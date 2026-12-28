export type ItemStatus = 'lost' | 'found' | 'returned';

export type ItemCategory =
  | 'Electronics'
  | 'ID / Cards'
  | 'Keys'
  | 'Books & Notes'
  | 'Bags'
  | 'Clothing'
  | 'Bottles'
  | 'Wallets'
  | 'Other';

export type CampusLocation =
  | 'Library (LRC)'
  | 'Hostel Block'
  | 'Canteen / SAC'
  | 'Academic Block'
  | 'Sports Complex'
  | 'Main Gate'
  | 'Auditorium'
  | 'Other';

export interface CampusUser {
  id?: string;
  email: string;
  name: string;
  rollNo: string;
  verified: boolean;
  joinedAt: string;
}

export interface ClaimRequest {
  id: string;
  itemId: string;
  claimantName: string;
  claimantEmail: string;
  answer: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  otpCode?: string;
  createdAt: string;
}

export interface ItemReport {
  id: string;
  itemId: string;
  reason: 'Spam / Fake' | 'Contains Exposed PII' | 'Wrong Location / Info' | 'Already Returned';
  reportedBy: string;
  createdAt: string;
}

export interface LostFoundItem {
  id: string;
  status: ItemStatus;
  title: string;
  description: string;
  category: ItemCategory;
  location: CampusLocation;
  specificSpot: string;
  datePosted: string;
  relativeTime?: string;
  imageUrl?: string;
  imageAspect?: 'portrait' | 'landscape' | 'square';
  sensitive?: boolean; // auto-blur for ID cards / wallets
  posterName: string;
  posterEmail: string; // NEVER shown publicly unmasked
  posterVerified: boolean;
  verificationQuestion?: string; // Challenge question for FOUND items
  verificationHint?: string; // Optional hidden reminder shown only to owner
  safeHandoverZone: string;
  urgency?: 'high' | 'normal';
  savedCount: number;
  handoverOtp?: string;
  flagCount: number;
  isMine?: boolean;
  gradientFallback: string;
}

export const CATEGORIES: ItemCategory[] = [
  'Electronics',
  'ID / Cards',
  'Keys',
  'Wallets',
  'Books & Notes',
  'Bags',
  'Clothing',
  'Bottles',
  'Other',
];

export const CAMPUS_LOCATIONS: {
  name: CampusLocation;
  short: string;
  x: number;
  y: number;
  safeDesk: string;
}[] = [
  { name: 'Library (LRC)', short: 'LRC', x: 52, y: 36, safeDesk: 'LRC Security Front Desk' },
  { name: 'Academic Block', short: 'NTB/Acad', x: 34, y: 42, safeDesk: 'Student Affairs Office' },
  { name: 'Hostel Block', short: 'Hostels', x: 76, y: 66, safeDesk: 'Hostel Warden Office' },
  { name: 'Canteen / SAC', short: 'SAC', x: 58, y: 58, safeDesk: 'SAC Reception Counter' },
  { name: 'Sports Complex', short: 'Sports', x: 24, y: 70, safeDesk: 'Sports Complex Guard Post' },
  { name: 'Auditorium', short: 'Audi', x: 44, y: 24, safeDesk: 'Auditorium Main Lobby' },
  { name: 'Main Gate', short: 'Gate', x: 16, y: 24, safeDesk: 'Main Gate Security Booth' },
  { name: 'Other', short: 'Campus', x: 82, y: 30, safeDesk: 'Student Affairs Office' },
];

export const SAFE_HANDOVER_ZONES = [
  'Student Affairs Office (Admin Block)',
  'LRC Main Library Security Desk',
  'Main Gate Security Booth (CCTV)',
  'SAC Reception Counter',
  'Hostel Warden / Caretaker Desk',
];
