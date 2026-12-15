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
import { ensureRealtimeAuth, supabase } from './supabaseClient';

/**
 * Shared Supabase persistence layer.
 *
 * Auth is Clerk only. Every request carries a Clerk session token, and the
 * database rules (row level security) use the Clerk user id from that token.
 * Data is shared between all users, so two different accounts can see the
 * same room and exchange messages.
 */

interface SignedInUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

type ProfileRow = {
  uid: string;
  display_name: string;
  age: number;
  city: string;
  profession: string;
  bio: string;
  voice_prompt_title: string;
  voice_transcript: string;
  interests: string[] | null;
  portrait_key: string;
  photo_url: string;
  wingman_code: string;
  is_discoverable: boolean;
};

type SparkRow = {
  id: string;
  owner_id: string;
  participant_ids: string[] | null;
  target_id: string;
  target_name: string;
  target_city: string;
  target_portrait_key: string;
  is_community_profile: boolean;
  status: string;
  reveal_progress: number;
  extended_once: boolean;
  expires_at_ms: number;
  created_at_ms: number;
};

type RoomRow = {
  id: string;
  owner_id: string;
  participant_ids: string[] | null;
  partner_id: string;
  partner_name: string;
  partner_portrait_key: string;
  is_community_profile: boolean;
  spark_id: string;
  status: string;
  reveal_level: number;
  dilemmas_completed: number;
  message_count: number;
  created_at_ms: number;
};

type MessageRow = {
  id: string;
  room_id: string;
  author_uid: string;
  sender_role: string;
  sender_name: string;
  text: string;
  kind: string;
  created_at_ms: number;
};

type VouchRow = {
  id: string;
  author_id: string;
  author_name: string;
  target_user_id: string;
  target_wingman_code: string;
  relationship: string;
  endorsement_tag: string;
  note: string;
  is_public: boolean;
  created_at_ms: number;
};

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function toPublicProfile(row: ProfileRow): PublicProfile {
  return {
    uid: row.uid,
    displayName: row.display_name,
    age: row.age,
    city: row.city,
    profession: row.profession,
    bio: row.bio,
    voicePromptTitle: row.voice_prompt_title,
    voiceTranscript: row.voice_transcript,
    interests: Array.isArray(row.interests) ? row.interests : [],
    portraitKey: row.portrait_key,
    photoUrl: row.photo_url,
    wingmanCode: row.wingman_code,
    isDiscoverable: row.is_discoverable,
  };
}

function toSparkItem(row: SparkRow): SparkItem {
  return {
    id: row.id,
    ownerId: row.owner_id,
    participantIds: Array.isArray(row.participant_ids) ? row.participant_ids : [],
    targetId: row.target_id,
    targetName: row.target_name,
    targetCity: row.target_city,
    targetPortraitKey: row.target_portrait_key,
    isCommunityProfile: row.is_community_profile,
    status: row.status as SparkStatus,
    revealProgress: row.reveal_progress,
    extendedOnce: row.extended_once,
    expiresAtMs: Number(row.expires_at_ms),
    createdAtMs: Number(row.created_at_ms),
  };
}

function toRoomItem(row: RoomRow): BlindDateRoomItem {
  return {
    id: row.id,
    ownerId: row.owner_id,
    participantIds: Array.isArray(row.participant_ids) ? row.participant_ids : [],
    partnerId: row.partner_id,
    partnerName: row.partner_name,
    partnerPortraitKey: row.partner_portrait_key,
    isCommunityProfile: row.is_community_profile,
    sparkId: row.spark_id,
    status: row.status as BlindDateStatus,
    revealLevel: row.reveal_level,
    dilemmasCompleted: row.dilemmas_completed,
    messageCount: row.message_count,
    createdAtMs: Number(row.created_at_ms),
  };
}

function toMessageItem(row: MessageRow): BlindDateMessageItem {
  return {
    id: row.id,
    roomId: row.room_id,
    authorUid: row.author_uid,
    senderRole: row.sender_role === 'system' ? 'system' : 'user',
    senderName: row.sender_name,
    text: row.text,
    kind: row.kind as 'chat' | 'dilemma' | 'system',
    createdAtMs: Number(row.created_at_ms),
  };
}

function toVouchItem(row: VouchRow): WingmanVouchItem {
  return {
    id: row.id,
    authorId: row.author_id,
    authorName: row.author_name,
    targetUserId: row.target_user_id,
    targetWingmanCode: row.target_wingman_code,
    relationship: row.relationship,
    endorsementTag: row.endorsement_tag,
    note: row.note,
    isPublic: row.is_public,
    createdAtMs: Number(row.created_at_ms),
  };
}

/**
 * Subscribe to live table changes. Returns an unsubscribe function.
 *
 * Realtime messages are the fast path. A short poll runs as a fallback, so a
 * new message always shows up even if the realtime socket is not authorised
 * (the Clerk token is short lived).
 */
function watchTable(
  name: string,
  table: string,
  filter: string | undefined,
  onChange: () => void
): () => void {
  let stopped = false;
  let channel: ReturnType<typeof supabase.channel> | null = null;

  void (async () => {
    await ensureRealtimeAuth();
    if (stopped) return;
    channel = supabase
      .channel(name)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table, ...(filter ? { filter } : {}) },
        () => onChange()
      )
      .subscribe();
  })();

  const timer = window.setInterval(() => {
    if (stopped) return;
    void ensureRealtimeAuth();
    onChange();
  }, 4000);

  return () => {
    stopped = true;
    window.clearInterval(timer);
    if (channel) void supabase.removeChannel(channel);
  };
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

  const existing = await supabase
    .from('profiles')
    .select('*')
    .eq('uid', uid)
    .maybeSingle<ProfileRow>();

  if (existing.data) return toPublicProfile(existing.data);

  const rawName = clampStr(
    user.displayName || 'LoveBirds Member',
    VALIDATION_LIMITS.DISPLAY_NAME_MAX
  );
  const displayName = rawName.length >= 2 ? rawName : 'LoveBirds Member';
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
    wingmanCode: generateWingmanCode(uid, displayName),
    isDiscoverable: true,
  };

  const inserted = await supabase
    .from('profiles')
    .upsert(
      {
        uid,
        display_name: initialProfile.displayName,
        age: initialProfile.age,
        city: initialProfile.city,
        profession: initialProfile.profession,
        bio: initialProfile.bio,
        voice_prompt_title: initialProfile.voicePromptTitle,
        voice_transcript: initialProfile.voiceTranscript,
        interests: initialProfile.interests,
        portrait_key: initialProfile.portraitKey,
        photo_url: initialProfile.photoUrl ?? '',
        wingman_code: initialProfile.wingmanCode,
        is_discoverable: initialProfile.isDiscoverable,
      },
      { onConflict: 'uid', ignoreDuplicates: true }
    )
    .select('*')
    .maybeSingle<ProfileRow>();

  if (inserted.data) return toPublicProfile(inserted.data);

  const fallback = await supabase
    .from('profiles')
    .select('*')
    .eq('uid', uid)
    .maybeSingle<ProfileRow>();
  return fallback.data ? toPublicProfile(fallback.data) : initialProfile;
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
  const cleanInterests = updates.interests
    .map((item) => clampStr(item, VALIDATION_LIMITS.INTEREST_MAX))
    .filter((item) => item.length > 0)
    .slice(0, VALIDATION_LIMITS.MAX_INTERESTS);

  const safeAge = Math.max(18, Math.min(99, Math.round(updates.age || 25)));
  const cleanName = clampStr(updates.displayName, VALIDATION_LIMITS.DISPLAY_NAME_MAX);
  const cleanCity = clampStr(updates.city, VALIDATION_LIMITS.CITY_MAX);
  const cleanProfession = clampStr(updates.profession, VALIDATION_LIMITS.PROFESSION_MAX);

  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: cleanName.length >= 2 ? cleanName : 'LoveBirds Member',
      age: safeAge,
      city: cleanCity.length >= 2 ? cleanCity : 'Your City',
      profession: cleanProfession.length >= 2 ? cleanProfession : 'Member',
      bio: clampStr(updates.bio, VALIDATION_LIMITS.BIO_MAX),
      voice_prompt_title: clampStr(
        updates.voicePromptTitle,
        VALIDATION_LIMITS.VOICE_TITLE_MAX
      ),
      voice_transcript: clampStr(
        updates.voiceTranscript,
        VALIDATION_LIMITS.VOICE_TRANSCRIPT_MAX
      ),
      interests: cleanInterests,
      portrait_key: 'member',
      is_discoverable: Boolean(updates.isDiscoverable),
      updated_at: new Date().toISOString(),
    })
    .eq('uid', uid);

  if (error) console.error('Failed saving profile:', error.message);
}

export function subscribeDiscoverableProfiles(
  currentUid: string,
  onUpdate: (profiles: PublicProfile[]) => void
): () => void {
  let alive = true;

  const fetchProfiles = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('is_discoverable', true)
      .neq('uid', currentUid)
      .order('created_at', { ascending: false });
    if (!alive) return;
    if (error) {
      console.error('Failed loading profiles:', error.message);
      onUpdate([]);
      return;
    }
    onUpdate((data as ProfileRow[]).map(toPublicProfile));
  };

  void fetchProfiles();
  const unwatch = watchTable(
    `profiles-${currentUid}`,
    'profiles',
    undefined,
    () => void fetchProfiles()
  );

  return () => {
    alive = false;
    unwatch();
  };
}

export async function lookupProfileByWingmanCode(
  code: string
): Promise<PublicProfile | null> {
  const normalized = code.trim().toUpperCase();
  if (!VALIDATION_LIMITS.WINGMAN_CODE_REGEX.test(normalized)) {
    return null;
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('wingman_code', normalized)
    .eq('is_discoverable', true)
    .maybeSingle<ProfileRow>();
  if (error || !data) return null;
  return toPublicProfile(data);
}

export function subscribeUserSparks(
  uid: string,
  onUpdate: (sparks: SparkItem[]) => void
): () => void {
  let alive = true;

  const fetchSparks = async () => {
    const { data, error } = await supabase
      .from('sparks')
      .select('*')
      .contains('participant_ids', [uid])
      .order('created_at_ms', { ascending: false });
    if (!alive) return;
    if (error) {
      console.error('Failed loading sparks:', error.message);
      onUpdate([]);
      return;
    }
    onUpdate(
      (data as SparkRow[])
        .map(toSparkItem)
        .filter((s) => !s.isCommunityProfile)
    );
  };

  void fetchSparks();
  const unwatch = watchTable(`sparks-${uid}`, 'sparks', undefined, () => void fetchSparks());

  return () => {
    alive = false;
    unwatch();
  };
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

  const { error } = await supabase.from('sparks').insert({
    id: item.id,
    owner_id: item.ownerId,
    participant_ids: item.participantIds,
    target_id: item.targetId,
    target_name: item.targetName,
    target_city: item.targetCity,
    target_portrait_key: item.targetPortraitKey,
    is_community_profile: item.isCommunityProfile,
    status: item.status,
    reveal_progress: item.revealProgress,
    extended_once: item.extendedOnce,
    expires_at_ms: item.expiresAtMs,
    created_at_ms: item.createdAtMs,
  });

  if (error) throw new Error(error.message);
  return item;
}

export async function extendSparkOnce(spark: SparkItem): Promise<void> {
  if (spark.extendedOnce || spark.status !== 'active') return;
  const { error } = await supabase
    .from('sparks')
    .update({
      extended_once: true,
      expires_at_ms: Number(spark.expiresAtMs) + 6 * 60 * 60 * 1000,
    })
    .eq('id', spark.id);
  if (error) console.error('Failed extending spark:', error.message);
}

export async function updateSparkProgressOrStatus(
  sparkId: string,
  revealProgress: number,
  status: SparkStatus
): Promise<void> {
  const { error } = await supabase
    .from('sparks')
    .update({
      reveal_progress: Math.max(0, Math.min(100, Math.round(revealProgress))),
      status,
    })
    .eq('id', sparkId);
  if (error) console.error('Failed updating spark:', error.message);
}

export function subscribeUserBlindDates(
  uid: string,
  onUpdate: (rooms: BlindDateRoomItem[]) => void
): () => void {
  let alive = true;

  const fetchRooms = async () => {
    const { data, error } = await supabase
      .from('blind_date_rooms')
      .select('*')
      .contains('participant_ids', [uid])
      .order('created_at_ms', { ascending: false });
    if (!alive) return;
    if (error) {
      console.error('Failed loading rooms:', error.message);
      onUpdate([]);
      return;
    }
    onUpdate(
      (data as RoomRow[])
        .map(toRoomItem)
        .filter((r) => !r.isCommunityProfile)
    );
  };

  void fetchRooms();
  const unwatch = watchTable(
    `rooms-${uid}`,
    'blind_date_rooms',
    undefined,
    () => void fetchRooms()
  );

  return () => {
    alive = false;
    unwatch();
  };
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

  const { error } = await supabase.from('blind_date_rooms').insert({
    id: room.id,
    owner_id: room.ownerId,
    participant_ids: room.participantIds,
    partner_id: room.partnerId,
    partner_name: room.partnerName,
    partner_portrait_key: room.partnerPortraitKey,
    is_community_profile: room.isCommunityProfile,
    spark_id: room.sparkId,
    status: room.status,
    reveal_level: room.revealLevel,
    dilemmas_completed: room.dilemmasCompleted,
    message_count: room.messageCount,
    created_at_ms: room.createdAtMs,
  });

  if (error) throw new Error(error.message);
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
  const { error } = await supabase
    .from('blind_date_rooms')
    .update({
      reveal_level: Math.max(0, Math.min(100, Math.round(updates.revealLevel))),
      dilemmas_completed: Math.max(0, Math.min(20, Math.round(updates.dilemmasCompleted))),
      message_count: Math.max(0, Math.min(500, Math.round(updates.messageCount))),
      status: updates.status,
    })
    .eq('id', roomId);

  if (error) console.error('Failed updating room:', error.message);
}

export async function closeBlindDateRoomDoc(
  roomId: string
): Promise<void> {
  const { error } = await supabase
    .from('blind_date_rooms')
    .update({
      status: 'passed',
      updated_at: new Date().toISOString(),
    })
    .eq('id', roomId);

  if (error) console.error('Failed closing room:', error.message);
}

export function subscribeRoomMessages(
  roomId: string,
  onUpdate: (messages: BlindDateMessageItem[]) => void
): () => void {
  let alive = true;

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from('blind_date_messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at_ms', { ascending: true })
      .limit(100);
    if (!alive) return;
    if (error) {
      console.error('Failed loading messages:', error.message);
      onUpdate([]);
      return;
    }
    onUpdate((data as MessageRow[]).map(toMessageItem));
  };

  void fetchMessages();
  const unwatch = watchTable(
    `messages-${roomId}`,
    'blind_date_messages',
    `room_id=eq.${roomId}`,
    () => void fetchMessages()
  );

  return () => {
    alive = false;
    unwatch();
  };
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

  const { error } = await supabase.from('blind_date_messages').insert({
    id: message.id,
    room_id: message.roomId,
    author_uid: message.authorUid,
    sender_role: message.senderRole,
    sender_name: message.senderName,
    text: message.text,
    kind: message.kind,
    created_at_ms: message.createdAtMs,
  });

  if (error) throw new Error(error.message);
}

export function subscribePublicVouches(
  onUpdate: (vouches: WingmanVouchItem[]) => void
): () => void {
  let alive = true;

  const fetchVouches = async () => {
    const { data, error } = await supabase
      .from('wingman_vouches')
      .select('*')
      .eq('is_public', true)
      .order('created_at_ms', { ascending: false });
    if (!alive) return;
    if (error) {
      console.error('Failed loading vouches:', error.message);
      onUpdate([]);
      return;
    }
    onUpdate((data as VouchRow[]).map(toVouchItem));
  };

  void fetchVouches();
  const unwatch = watchTable('vouches', 'wingman_vouches', undefined, () => void fetchVouches());

  return () => {
    alive = false;
    unwatch();
  };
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

  const { error } = await supabase.from('wingman_vouches').insert({
    id: vouch.id,
    author_id: vouch.authorId,
    author_name: vouch.authorName,
    target_user_id: vouch.targetUserId,
    target_wingman_code: vouch.targetWingmanCode,
    relationship: vouch.relationship,
    endorsement_tag: vouch.endorsementTag,
    note: vouch.note,
    is_public: vouch.isPublic,
    created_at_ms: vouch.createdAtMs,
  });

  if (error) throw new Error(error.message);
}

export async function deleteWingmanVouchDoc(vouchId: string): Promise<void> {
  const { error } = await supabase
    .from('wingman_vouches')
    .delete()
    .eq('id', vouchId);
  if (error) console.error('Failed deleting vouch:', error.message);
}
