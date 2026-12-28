// Anti-spam cooldown, gibberish / random-BS detector, and 3-strike ban system

export const POST_COOLDOWN_SECONDS = 60;
export const MAX_STRIKES = 3;

const MODERATION_STORAGE_KEY = 'manit_lnf_moderation_v1';

export interface UserModerationRecord {
  strikes: number;
  banned: boolean;
  lastStrikeReason?: string;
  lastPostAt?: number; // epoch ms
  bannedAt?: number;
}

type ModerationMap = Record<string, UserModerationRecord>;

function readModerationMap(): ModerationMap {
  try {
    const raw = localStorage.getItem(MODERATION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ModerationMap) : {};
  } catch {
    return {};
  }
}

function writeModerationMap(map: ModerationMap): void {
  try {
    localStorage.setItem(MODERATION_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getModerationRecord(email: string): UserModerationRecord {
  const map = readModerationMap();
  return (
    map[normalizeEmail(email)] ?? {
      strikes: 0,
      banned: false,
    }
  );
}

export function recordPostTimestamp(email: string, nowMs = Date.now()): void {
  const key = normalizeEmail(email);
  const map = readModerationMap();
  const prev = map[key] ?? { strikes: 0, banned: false };
  map[key] = { ...prev, lastPostAt: nowMs };
  writeModerationMap(map);
}

export function getRemainingCooldownSeconds(email: string, nowMs = Date.now()): number {
  const record = getModerationRecord(email);
  if (!record.lastPostAt) return 0;
  const elapsedSec = Math.floor((nowMs - record.lastPostAt) / 1000);
  return Math.max(0, POST_COOLDOWN_SECONDS - elapsedSec);
}

export function recordStrike(email: string, reason: string): UserModerationRecord {
  const key = normalizeEmail(email);
  const map = readModerationMap();
  const prev = map[key] ?? { strikes: 0, banned: false };
  const nextStrikes = prev.strikes + 1;
  const isNowBanned = nextStrikes >= MAX_STRIKES;
  const updated: UserModerationRecord = {
    ...prev,
    strikes: nextStrikes,
    banned: isNowBanned,
    lastStrikeReason: reason,
    bannedAt: isNowBanned ? Date.now() : prev.bannedAt,
  };
  map[key] = updated;
  writeModerationMap(map);
  return updated;
}

const KEYBOARD_MASH_PATTERNS = [
  'asdf',
  'sdfg',
  'dfgh',
  'fghj',
  'ghjk',
  'hjkl',
  'qwer',
  'wert',
  'erty',
  'rtyu',
  'tyui',
  'yuio',
  'uiop',
  'zxcv',
  'xcvb',
  'cvbn',
  'vbnm',
  'lkjh',
  'kjhg',
  'jhgf',
  'hgfd',
  'gfds',
  'fdsa',
  'poiu',
  'oiuy',
  'iuyt',
  'uytr',
  'ytre',
  'trew',
  'rewq',
  'mnbv',
  'nbvc',
  'bvcx',
  'vcxz',
  '12345',
  '23456',
  '34567',
  '45678',
  '56789',
  '09876',
];

const JUNK_EXACT_WORDS = new Set([
  'abc',
  'abcd',
  'abcde',
  'xyz',
  'test',
  'testing',
  'asdf',
  'qwer',
  'qwerty',
  'zxcv',
  'hjkl',
  'blah',
  'bla',
  'lorem',
  'ipsum',
  'random',
  'nothing',
  'none',
  'idk',
  'hi',
  'hello',
  'hey',
  'bruh',
  'lol',
  'lmao',
  'xd',
  'spam',
  'fake',
  'bs',
  'wtf',
  'nah',
  'yes',
  'no',
  'ok',
  'okay',
  'aaa',
  'bbb',
  'ccc',
  'xxx',
]);

// Known campus/brand acronyms allowed without vowels
const ALLOWED_ACRONYMS = new Set([
  'lrc',
  'ntb',
  'sac',
  'cse',
  'ece',
  'eee',
  'mech',
  'btech',
  'mtech',
  'dsa',
  'dbms',
  'usb',
  'hp',
  'jbl',
  'id',
  'otp',
  'pdf',
  'lcd',
  'led',
  'tv',
  'ac',
  'pc',
  'hdd',
  'ssd',
  'hdmi',
  'nfc',
  'sim',
  'atm',
  'gps',
  'manit',
  'bhopal',
  'ctrl',
  'std',
  'gym',
  'pkg',
  'blk',
  'flr',
  'qty',
]);

function isGibberishWord(rawWord: string): boolean {
  const word = rawWord.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length < 3) return false;
  if (ALLOWED_ACRONYMS.has(word)) return false;

  // Repeated same character 4+ times (e.g. aaaa, xxxxxx)
  if (/(.)\1{3,}/.test(word)) return true;

  // Keyboard mashing substrings
  if (KEYBOARD_MASH_PATTERNS.some((p) => word.includes(p))) return true;

  // Alternating 2-char mash like "adadad" or "lklklk"
  if (word.length >= 6 && /^([a-z]{2})\1{2,}$/.test(word)) return true;

  // 6+ consecutive consonants in a row
  if (/[bcdfghjklmnpqrstvwxyz]{6,}/.test(word)) return true;

  // Long word (7+ letters) with zero vowels (a,e,i,o,u,y)
  if (word.length >= 7 && !/[aeiouy]/.test(word)) return true;

  // Very low unique character diversity in a long word (e.g., "ababaaba")
  if (word.length >= 8 && new Set(word).size <= 2) return true;

  return false;
}

function checkTextQuality(
  text: string,
  fieldLabel: 'Title' | 'Description' | 'Verification question',
  minChars: number,
  minWords: number,
): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  if (trimmed.length < minChars) {
    return `${fieldLabel} is too short. Please write meaningful details (at least ${minChars} characters).`;
  }

  // Only numbers / punctuation / symbols
  const lettersOnly = trimmed.replace(/[^a-zA-Z]/g, '');
  if (lettersOnly.length < 3) {
    return `${fieldLabel} cannot be just numbers or symbols. Describe the item clearly.`;
  }

  // Exact junk / placeholder phrase
  const lower = trimmed.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
  if (JUNK_EXACT_WORDS.has(lower)) {
    return `${fieldLabel} "${trimmed}" looks like placeholder or random text.`;
  }

  // Keyboard mash anywhere in the full string
  const collapsed = lower.replace(/\s+/g, '');
  if (KEYBOARD_MASH_PATTERNS.some((p) => collapsed.includes(p))) {
    return `${fieldLabel} contains random keyboard mashing.`;
  }

  // Repeated character flood anywhere (e.g. "helloooooo" or "xxxxxxxx")
  if (/(.)\1{4,}/i.test(trimmed)) {
    return `${fieldLabel} contains excessive repeated characters.`;
  }

  const words = trimmed
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);

  if (words.length < minWords) {
    return `${fieldLabel} needs at least ${minWords} words so students can identify the item.`;
  }

  // Repeated single word spam (e.g. "lost lost lost" or "abc abc")
  if (words.length >= 2) {
    const uniqueLowerWords = new Set(words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')));
    if (uniqueLowerWords.size === 1) {
      return `${fieldLabel} is just repeating the same word.`;
    }
  }

  // Check individual words for gibberish
  const gibberishWords = words.filter((w) => isGibberishWord(w));
  if (
    gibberishWords.length > 0 &&
    gibberishWords.length / Math.max(1, words.length) >= 0.4
  ) {
    return `${fieldLabel} looks like random gibberish ("${gibberishWords[0]}"). Please describe the item clearly.`;
  }

  // Overall letter diversity sanity check
  if (lettersOnly.length >= 10 && new Set(lettersOnly.toLowerCase()).size <= 3) {
    return `${fieldLabel} lacks real words or meaningful variation.`;
  }

  return null;
}

export interface ContentValidationResult {
  valid: boolean;
  isStrikeWorthy: boolean;
  reason?: string;
}

export function validatePostContent(
  title: string,
  description: string,
  postType: 'lost' | 'found',
  verificationQuestion?: string,
): ContentValidationResult {
  const trimmedTitle = title.trim();
  const titleErr = checkTextQuality(trimmedTitle, 'Title', 3, 1);
  if (titleErr) {
    return { valid: false, isStrikeWorthy: true, reason: titleErr };
  }

  // Require description to make sense if entered (and encourage meaningful details)
  const trimmedDesc = description.trim();
  if (trimmedDesc.length > 0) {
    const descErr = checkTextQuality(trimmedDesc, 'Description', 10, 2);
    if (descErr) {
      return { valid: false, isStrikeWorthy: true, reason: descErr };
    }
  } else {
    return {
      valid: false,
      isStrikeWorthy: false,
      reason: 'Please add a short description (at least 10 characters & 2 words) so others can recognize the item.',
    };
  }

  if (postType === 'found' && verificationQuestion !== undefined) {
    const qErr = checkTextQuality(
      verificationQuestion,
      'Verification question',
      8,
      2,
    );
    if (qErr) {
      return { valid: false, isStrikeWorthy: true, reason: qErr };
    }
  }

  return { valid: true, isStrikeWorthy: false };
}
