interface SignedInUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}
import {
  BlindDateMessageItem,
  BlindDateRoomItem,
  BlindDateStatus,
  PublicProfile,
  SparkItem,
  SparkStatus,
  VALIDATION_LIMITS,
  WingmanVouchItem,
} from '../types';

/**
 * Auth-only local storage persistence layer (zero paid Firestore calls, zero fake profiles).
 * Stores only real Firebase-authenticated accounts and syncs live across open tabs.
 */

const STORAGE_KEYS = {
  PROFILES: 'lovebirds_auth_profiles_v1',
  SPARKS: 'lovebirds_auth_sparks_v1',
  ROOMS: 'lovebirds_auth_rooms_v1',
  MESSAGES: 'lovebirds_auth_messages_v1',
  VOUCHES: 'lovebirds_auth_vouches_v1',
} as const;

type StoreEventKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

const listeners = new Map<StoreEventKey, Set<() => void>>();

function notify(key: StoreEventKey) {
  listeners.get(key)?.forEach((cb) => cb());
}

function subscribeKey(key: StoreEventKey, cb: () => void): () => void {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(cb);

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === key) cb();
  };
  window.addEventListener('storage', onStorage);

  return () => {
    set?.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

function readJson<T>(key: StoreEventKey, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: StoreEventKey, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
  notify(key);
}

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export function generateWingmanCode(uid: string, name: string): string {
  const prefix =
    name
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 5) || 'BIRDS';
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) % 9000;
  }
  return `${prefix}-${1000 + hash}`;
}

export async function ensureUserDocuments(
  user: SignedInUser
): Promise<PublicProfile> {
  const uid = user.uid;
  const profiles = readJson<Record<string, PublicProfile>>(STORAGE_KEYS.PROFILES, {});
  const existing = profiles[uid];
  if (existing) {
    return existing;
  }

  const rawName = clampStr(
    user.displayName || 'LoveBirds Member',
    VALIDATION_LIMITS.DISPLAY_NAME_MAX
  );
  const displayName = rawName.length >= 2 ? rawName : 'LoveBirds Member';
  const wingmanCode = generateWingmanCode(uid, displayName);
  const photoUrl =
    user.photoURL && user.photoURL.startsWith('https://')
      ? user.photoURL.slice(0, 400)
      : '';

  const initialProfile: PublicProfile = {
    uid,
    displayName,
    age: 25,
    city: 'Your City',
    profession: 'LoveBirds Member',
    bio: '',
    voicePromptTitle: '',
    voiceTranscript: '',
    interests: [],
    portraitKey: 'member',
    photoUrl,
    wingmanCode,
    isDiscoverable: true,
  };

  profiles[uid] = initialProfile;
  writeJson(STORAGE_KEYS.PROFILES, profiles);
  return initialProfile;
}

export async function updateUserPublicProfile(
  uid: string,
  updates: {
    displayName: string;
    age: number;
    city: string;
    profession: string;
    bio: string;
    voicePromptTitle: string;
    voiceTranscript: string;
    interests: string[];
    isDiscoverable: boolean;
  }
): Promise<void> {
  const profiles = readJson<Record<string, PublicProfile>>(STORAGE_KEYS.PROFILES, {});
  const current = profiles[uid];
  if (!current) return;

  const cleanInterests = updates.interests
    .map((item) => clampStr(item, VALIDATION_LIMITS.INTEREST_MAX))
    .filter((item) => item.length > 0)
    .slice(0, VALIDATION_LIMITS.MAX_INTERESTS);

  const safeAge = Math.max(18, Math.min(99, Math.round(updates.age || 25)));
  const cleanName = clampStr(updates.displayName, VALIDATION_LIMITS.DISPLAY_NAME_MAX);
  const cleanCity = clampStr(updates.city, VALIDATION_LIMITS.CITY_MAX);
  const cleanProfession = clampStr(updates.profession, VALIDATION_LIMITS.PROFESSION_MAX);

  profiles[uid] = {
    ...current,
    displayName: cleanName.length >= 2 ? cleanName : 'LoveBirds Member',
    age: safeAge,
    city: cleanCity.length >= 2 ? cleanCity : 'Your City',
    profession: cleanProfession.length >= 2 ? cleanProfession : 'Member',
    bio: clampStr(updates.bio, VALIDATION_LIMITS.BIO_MAX),
    voicePromptTitle: clampStr(updates.voicePromptTitle, VALIDATION_LIMITS.VOICE_TITLE_MAX),
    voiceTranscript: clampStr(updates.voiceTranscript, VALIDATION_LIMITS.VOICE_TRANSCRIPT_MAX),
    interests: cleanInterests,
    portraitKey: 'member',
    isDiscoverable: Boolean(updates.isDiscoverable),
  };

  writeJson(STORAGE_KEYS.PROFILES, profiles);
}

export function subscribeDiscoverableProfiles(
  currentUid: string,
  onUpdate: (profiles: PublicProfile[]) => void
): () => void {
  const emit = () => {
    const profiles = readJson<Record<string, PublicProfile>>(STORAGE_KEYS.PROFILES, {});
    const list = Object.values(profiles).filter(
      (p) => p.isDiscoverable && p.uid !== currentUid
    );
    onUpdate(list);
  };
  emit();
  return subscribeKey(STORAGE_KEYS.PROFILES, emit);
}

export async function lookupProfileByWingmanCode(
  code: string
): Promise<PublicProfile | null> {
  const normalized = code.trim().toUpperCase();
  if (!VALIDATION_LIMITS.WINGMAN_CODE_REGEX.test(normalized)) {
    return null;
  }
  const profiles = readJson<Record<string, PublicProfile>>(STORAGE_KEYS.PROFILES, {});
  const found = Object.values(profiles).find(
    (p) => p.isDiscoverable && p.wingmanCode.toUpperCase() === normalized
  );
  return found || null;
}

export function subscribeUserSparks(
  uid: string,
  onUpdate: (sparks: SparkItem[]) => void
): () => void {
  const emit = () => {
    const all = readJson<SparkItem[]>(STORAGE_KEYS.SPARKS, []);
    const mine = all
      .filter((s) => s.participantIds.includes(uid) && !s.isCommunityProfile)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    onUpdate(mine);
  };
  emit();
  return subscribeKey(STORAGE_KEYS.SPARKS, emit);
}

export async function createSparkDoc(
  ownerId: string,
  target: PublicProfile
): Promise<SparkItem> {
  const sparkId = `spark_${ownerId.slice(0, 10)}_${target.uid.slice(0, 14)}_${Date.now().toString(36)}`;
  const item: SparkItem = {
    id: sparkId,
    ownerId,
    participantIds: [ownerId, target.uid],
    targetId: target.uid,
    targetName: clampStr(target.displayName, 60),
    targetCity: clampStr(target.city, 60),
    targetPortraitKey: 'member',
    isCommunityProfile: false,
    status: 'active',
    revealProgress: 10,
    extendedOnce: false,
    expiresAtMs: Date.now() + 24 * 60 * 60 * 1000,
    createdAtMs: Date.now(),
  };

  const all = readJson<SparkItem[]>(STORAGE_KEYS.SPARKS, []);
  all.unshift(item);
  writeJson(STORAGE_KEYS.SPARKS, all);
  return item;
}

export async function extendSparkOnce(spark: SparkItem): Promise<void> {
  if (spark.extendedOnce || spark.status !== 'active') return;
  const all = readJson<SparkItem[]>(STORAGE_KEYS.SPARKS, []);
  const next = all.map((s) =>
    s.id === spark.id
      ? {
          ...s,
          extendedOnce: true,
          expiresAtMs: s.expiresAtMs + 6 * 60 * 60 * 1000,
        }
      : s
  );
  writeJson(STORAGE_KEYS.SPARKS, next);
}

export async function updateSparkProgressOrStatus(
  sparkId: string,
  revealProgress: number,
  status: SparkStatus
): Promise<void> {
  const all = readJson<SparkItem[]>(STORAGE_KEYS.SPARKS, []);
  const next = all.map((s) =>
    s.id === sparkId
      ? {
          ...s,
          revealProgress: Math.max(0, Math.min(100, Math.round(revealProgress))),
          status,
        }
      : s
  );
  writeJson(STORAGE_KEYS.SPARKS, next);
}

export function subscribeUserBlindDates(
  uid: string,
  onUpdate: (rooms: BlindDateRoomItem[]) => void
): () => void {
  const emit = () => {
    const all = readJson<BlindDateRoomItem[]>(STORAGE_KEYS.ROOMS, []);
    const mine = all
      .filter((r) => r.participantIds.includes(uid) && !r.isCommunityProfile)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    onUpdate(mine);
  };
  emit();
  return subscribeKey(STORAGE_KEYS.ROOMS, emit);
}

export async function createBlindDateRoomDoc(
  ownerId: string,
  partner: PublicProfile,
  sparkId = ''
): Promise<BlindDateRoomItem> {
  const roomId = `room_${ownerId.slice(0, 10)}_${partner.uid.slice(0, 14)}_${Date.now().toString(36)}`;
  const cleanSparkId = VALIDATION_LIMITS.ID_REGEX.test(sparkId) ? sparkId : '';

  const room: BlindDateRoomItem = {
    id: roomId,
    ownerId,
    participantIds: [ownerId, partner.uid],
    partnerId: partner.uid,
    partnerName: clampStr(partner.displayName, 60),
    partnerPortraitKey: 'member',
    isCommunityProfile: false,
    sparkId: cleanSparkId,
    status: 'live',
    revealLevel: 10,
    dilemmasCompleted: 0,
    messageCount: 0,
    createdAtMs: Date.now(),
  };

  const all = readJson<BlindDateRoomItem[]>(STORAGE_KEYS.ROOMS, []);
  all.unshift(room);
  writeJson(STORAGE_KEYS.ROOMS, all);
  return room;
}

export async function updateBlindDateRoomDoc(
  roomId: string,
  updates: {
    revealLevel: number;
    dilemmasCompleted: number;
    messageCount: number;
    status: BlindDateStatus;
  }
): Promise<void> {
  const all = readJson<BlindDateRoomItem[]>(STORAGE_KEYS.ROOMS, []);
  const next = all.map((r) =>
    r.id === roomId
      ? {
          ...r,
          revealLevel: Math.max(0, Math.min(100, Math.round(updates.revealLevel))),
          dilemmasCompleted: Math.max(0, Math.min(20, Math.round(updates.dilemmasCompleted))),
          messageCount: Math.max(0, Math.min(500, Math.round(updates.messageCount))),
          status: updates.status,
        }
      : r
  );
  writeJson(STORAGE_KEYS.ROOMS, next);
}

export function subscribeRoomMessages(
  roomId: string,
  onUpdate: (messages: BlindDateMessageItem[]) => void
): () => void {
  const emit = () => {
    const map = readJson<Record<string, BlindDateMessageItem[]>>(STORAGE_KEYS.MESSAGES, {});
    const list = (map[roomId] || []).slice().sort((a, b) => a.createdAtMs - b.createdAtMs);
    onUpdate(list);
  };
  emit();
  return subscribeKey(STORAGE_KEYS.MESSAGES, emit);
}

export async function addBlindDateMessageDoc(
  roomId: string,
  authorUid: string,
  senderRole: 'user' | 'system',
  senderName: string,
  text: string,
  kind: 'chat' | 'dilemma' | 'system'
): Promise<void> {
  const cleanText = clampStr(text, VALIDATION_LIMITS.MESSAGE_MAX);
  if (!cleanText) return;

  const message: BlindDateMessageItem = {
    id: `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    roomId,
    authorUid,
    senderRole,
    senderName: clampStr(senderName, 60) || 'Member',
    text: cleanText,
    kind,
    createdAtMs: Date.now(),
  };

  const map = readJson<Record<string, BlindDateMessageItem[]>>(STORAGE_KEYS.MESSAGES, {});
  const list = map[roomId] || [];
  list.push(message);
  map[roomId] = list.slice(-100);
  writeJson(STORAGE_KEYS.MESSAGES, map);
}

export function subscribePublicVouches(
  onUpdate: (vouches: WingmanVouchItem[]) => void
): () => void {
  const emit = () => {
    const all = readJson<WingmanVouchItem[]>(STORAGE_KEYS.VOUCHES, []);
    const sorted = all
      .filter((v) => v.isPublic)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    onUpdate(sorted);
  };
  emit();
  return subscribeKey(STORAGE_KEYS.VOUCHES, emit);
}

export async function createWingmanVouchDoc(params: {
  authorId: string;
  authorName: string;
  targetUserId: string;
  targetWingmanCode: string;
  relationship: string;
  endorsementTag: string;
  note: string;
}): Promise<void> {
  const vouch: WingmanVouchItem = {
    id: `vouch_${params.authorId.slice(0, 10)}_${Date.now().toString(36)}`,
    authorId: params.authorId,
    authorName: clampStr(params.authorName, VALIDATION_LIMITS.DISPLAY_NAME_MAX),
    targetUserId: params.targetUserId,
    targetWingmanCode: params.targetWingmanCode.trim().toUpperCase(),
    relationship: clampStr(params.relationship, VALIDATION_LIMITS.VOUCH_RELATIONSHIP_MAX),
    endorsementTag: clampStr(params.endorsementTag, VALIDATION_LIMITS.VOUCH_TAG_MAX),
    note: clampStr(params.note, VALIDATION_LIMITS.VOUCH_NOTE_MAX),
    isPublic: true,
    createdAtMs: Date.now(),
  };

  const all = readJson<WingmanVouchItem[]>(STORAGE_KEYS.VOUCHES, []);
  all.unshift(vouch);
  writeJson(STORAGE_KEYS.VOUCHES, all);
}

export async function deleteWingmanVouchDoc(vouchId: string): Promise<void> {
  const all = readJson<WingmanVouchItem[]>(STORAGE_KEYS.VOUCHES, []);
  writeJson(
    STORAGE_KEYS.VOUCHES,
    all.filter((v) => v.id !== vouchId)
  );
}
