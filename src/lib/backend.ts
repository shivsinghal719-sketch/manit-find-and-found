import {
  ClaimRequest,
  ItemReport,
  LostFoundItem,
} from '../types';
import { maskEmail } from '../data/seedData';
import { supabase } from './supabase';

export interface DbItemRow {
  id: string;
  status: LostFoundItem['status'];
  title: string;
  description: string;
  category: LostFoundItem['category'];
  location: LostFoundItem['location'];
  specific_spot: string;
  image_url: string | null;
  image_aspect: LostFoundItem['imageAspect'];
  sensitive: boolean;
  poster_id: string | null;
  poster_name: string;
  poster_email_masked: string;
  poster_verified: boolean;
  verification_question: string | null;
  safe_handover_zone: string;
  urgency: LostFoundItem['urgency'];
  saved_count: number;
  flag_count: number;
  lat?: number | null;
  lng?: number | null;
  gps_accuracy?: number | null;
  gradient_fallback: string;
  created_at: string;
}

export interface DbClaimRow {
  id: string;
  item_id: string;
  claimant_id: string;
  claimant_name: string;
  claimant_email_masked: string;
  answer: string;
  note: string;
  status: ClaimRequest['status'];
  otp_code: string | null;
  created_at: string;
}

export function mapDbItem(row: DbItemRow, currentUserId?: string | null): LostFoundItem {
  return {
    id: row.id,
    status: row.status,
    title: row.title,
    description: row.description,
    category: row.category,
    location: row.location,
    specificSpot: row.specific_spot,
    datePosted: row.created_at,
    imageUrl: row.image_url ?? undefined,
    imageAspect: row.image_aspect ?? 'landscape',
    sensitive: row.sensitive,
    posterName: row.poster_name,
    posterEmail: row.poster_email_masked,
    posterVerified: row.poster_verified,
    verificationQuestion: row.verification_question ?? undefined,
    safeHandoverZone: row.safe_handover_zone,
    urgency: row.urgency ?? 'normal',
    savedCount: row.saved_count,
    flagCount: row.flag_count,
    isMine: Boolean(currentUserId && row.poster_id === currentUserId),
    lat: row.lat ?? undefined,
    lng: row.lng ?? undefined,
    gpsAccuracy: row.gps_accuracy ?? undefined,
    gradientFallback:
      row.gradient_fallback || 'from-violet-600/30 via-zinc-900 to-fuchsia-900/20',
  };
}

export function mapDbClaim(row: DbClaimRow): ClaimRequest {
  return {
    id: row.id,
    itemId: row.item_id,
    claimantName: row.claimant_name,
    claimantEmail: row.claimant_email_masked,
    answer: row.answer,
    note: row.note,
    status: row.status,
    otpCode: row.otp_code ?? undefined,
    createdAt: row.created_at,
  };
}

/**
 * Convert a base64 dataURL (from local photo picker) into a Blob and upload
 * it to Supabase Storage bucket `item-photos`. Returns the public URL.
 */
export async function uploadDataUrlPhoto(dataUrl: string, userId: string): Promise<string | null> {
  if (!supabase || !dataUrl.startsWith('data:')) return dataUrl || null;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const ext = blob.type.split('/')[1] || 'jpg';
    const path = `${userId}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('item-photos')
      .upload(path, blob, { contentType: blob.type, upsert: false });
    if (error) {
      console.error('Photo upload error:', error.message);
      return null;
    }
    const { data } = supabase.storage.from('item-photos').getPublicUrl(path);
    return data.publicUrl;
  } catch (err) {
    console.error('Photo conversion failed:', err);
    return null;
  }
}

export async function fetchItemsFromSupabase(userId?: string | null): Promise<LostFoundItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as DbItemRow[]).map((row) => mapDbItem(row, userId));
}

export async function createItemInSupabase(
  item: LostFoundItem,
  userId: string,
  userEmail: string,
): Promise<LostFoundItem> {
  if (!supabase) throw new Error('Supabase not configured');
  const uploadedUrl = item.imageUrl
    ? await uploadDataUrlPhoto(item.imageUrl, userId)
    : null;

  const payload = {
    status: item.status,
    title: item.title,
    description: item.description,
    category: item.category,
    location: item.location,
    specific_spot: item.specificSpot,
    image_url: uploadedUrl,
    image_aspect: item.imageAspect ?? 'landscape',
    sensitive: Boolean(item.sensitive),
    poster_id: userId,
    poster_name: item.posterName,
    poster_email_masked: maskEmail(userEmail),
    poster_verified: true,
    verification_question: item.verificationQuestion ?? null,
    safe_handover_zone: item.safeHandoverZone,
    urgency: item.urgency ?? 'normal',
    gradient_fallback: item.gradientFallback,
  };

  const { data, error } = await supabase
    .from('items')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw error;
  return mapDbItem(data as DbItemRow, userId);
}

export async function markItemReturnedInSupabase(itemId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('items')
    .update({ status: 'returned', urgency: 'normal' })
    .eq('id', itemId);
  if (error) throw error;
}

export async function deleteItemInSupabase(itemId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('items').delete().eq('id', itemId);
  if (error) throw error;
}

export async function fetchClaimsFromSupabase(): Promise<ClaimRequest[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('claims')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as DbClaimRow[]).map(mapDbClaim);
}

export async function createClaimInSupabase(
  itemId: string,
  userId: string,
  userName: string,
  userEmail: string,
  answer: string,
  note: string,
): Promise<ClaimRequest> {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('claims')
    .insert({
      item_id: itemId,
      claimant_id: userId,
      claimant_name: userName,
      claimant_email_masked: maskEmail(userEmail),
      answer,
      note,
      status: 'pending',
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapDbClaim(data as DbClaimRow);
}

export async function updateClaimStatusInSupabase(
  claimId: string,
  status: 'approved' | 'rejected',
  otpCode?: string,
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('claims')
    .update({ status, otp_code: otpCode ?? null })
    .eq('id', claimId);
  if (error) throw error;
}

export async function createReportInSupabase(
  itemId: string,
  reason: ItemReport['reason'],
  reportedBy: string,
): Promise<void> {
  if (!supabase) return;
  await supabase.from('reports').insert({
    item_id: itemId,
    reason,
    reported_by: reportedBy,
  });
  await supabase.rpc('increment_item_flag', { target_item_id: itemId });
}
