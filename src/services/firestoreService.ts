import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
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

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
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

export async function ensureUserDocuments(user: User): Promise<PublicProfile> {
  const uid = user.uid;
  const publicPath = `publicProfiles/${uid}`;
  const privatePath = `privateAccounts/${uid}`;

  try {
    const privateRef = doc(db, 'privateAccounts', uid);
    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        uid,
        email: clampStr(user.email || 'member@lovebirds.app', 160),
        completedOnboarding: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  try {
    const publicRef = doc(db, 'publicProfiles', uid);
    const publicSnap = await getDoc(publicRef);
    if (publicSnap.exists()) {
      const data = publicSnap.data();
      return {
        uid: data.uid,
        displayName: data.displayName,
        age: data.age,
        city: data.city,
        profession: data.profession,
        bio: data.bio,
        voicePromptTitle: data.voicePromptTitle,
        voiceTranscript: data.voiceTranscript,
        interests: Array.isArray(data.interests) ? data.interests : [],
        portraitKey: data.portraitKey || 'member',
        photoUrl: data.photoUrl || '',
        wingmanCode: data.wingmanCode,
        isDiscoverable: Boolean(data.isDiscoverable),
      };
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

    await setDoc(publicRef, {
      ...initialProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return initialProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }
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
  const path = `publicProfiles/${uid}`;
  const cleanInterests = updates.interests
    .map((item) => clampStr(item, VALIDATION_LIMITS.INTEREST_MAX))
    .filter((item) => item.length > 0)
    .slice(0, VALIDATION_LIMITS.MAX_INTERESTS);

  const safeAge = Math.max(18, Math.min(99, Math.round(updates.age || 25)));
  const cleanName = clampStr(updates.displayName, VALIDATION_LIMITS.DISPLAY_NAME_MAX);
  const cleanCity = clampStr(updates.city, VALIDATION_LIMITS.CITY_MAX);
  const cleanProfession = clampStr(updates.profession, VALIDATION_LIMITS.PROFESSION_MAX);

  try {
    await updateDoc(doc(db, 'publicProfiles', uid), {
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
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeDiscoverableProfiles(
  currentUid: string,
  onUpdate: (profiles: PublicProfile[]) => void
): () => void {
  const path = 'publicProfiles';
  const q = query(
    collection(db, path),
    where('isDiscoverable', '==', true),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const profiles = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            uid: data.uid,
            displayName: data.displayName,
            age: data.age,
            city: data.city,
            profession: data.profession,
            bio: data.bio,
            voicePromptTitle: data.voicePromptTitle,
            voiceTranscript: data.voiceTranscript,
            interests: Array.isArray(data.interests) ? data.interests : [],
            portraitKey: data.portraitKey || 'member',
            photoUrl: data.photoUrl || '',
            wingmanCode: data.wingmanCode,
            isDiscoverable: Boolean(data.isDiscoverable),
          } as PublicProfile;
        })
        .filter((p) => p.uid !== currentUid);
      onUpdate(profiles);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function lookupProfileByWingmanCode(code: string): Promise<PublicProfile | null> {
  const normalized = code.trim().toUpperCase();
  if (!VALIDATION_LIMITS.WINGMAN_CODE_REGEX.test(normalized)) {
    return null;
  }
  const path = 'publicProfiles';
  try {
    const q = query(
      collection(db, path),
      where('isDiscoverable', '==', true),
      where('wingmanCode', '==', normalized),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const data = snap.docs[0].data();
    return {
      uid: data.uid,
      displayName: data.displayName,
      age: data.age,
      city: data.city,
      profession: data.profession,
      bio: data.bio,
      voicePromptTitle: data.voicePromptTitle,
      voiceTranscript: data.voiceTranscript,
      interests: Array.isArray(data.interests) ? data.interests : [],
      portraitKey: data.portraitKey || 'member',
      photoUrl: data.photoUrl || '',
      wingmanCode: data.wingmanCode,
      isDiscoverable: Boolean(data.isDiscoverable),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeUserSparks(
  uid: string,
  onUpdate: (sparks: SparkItem[]) => void
): () => void {
  const path = 'sparks';
  const q = query(
    collection(db, path),
    where('participantIds', 'array-contains', uid),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: SparkItem[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            participantIds: data.participantIds || [],
            targetId: data.targetId,
            targetName: data.targetName,
            targetCity: data.targetCity,
            targetPortraitKey: data.targetPortraitKey,
            isCommunityProfile: Boolean(data.isCommunityProfile),
            status: data.status as SparkStatus,
            revealProgress: Number(data.revealProgress || 0),
            extendedOnce: Boolean(data.extendedOnce),
            expiresAtMs: Number(data.expiresAtMs || Date.now() + 86400000),
            createdAtMs: timestampToMs(data.createdAt),
          };
        })
        .filter((item) => !item.isCommunityProfile);
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createSparkDoc(
  ownerId: string,
  target: PublicProfile
): Promise<SparkItem> {
  const sparkId = `spark_${ownerId.slice(0, 10)}_${target.uid.slice(0, 14)}_${Date.now().toString(36)}`;
  const path = `sparks/${sparkId}`;
  const expiresAtMs = Date.now() + 24 * 60 * 60 * 1000;

  const payload = {
    ownerId,
    participantIds: [ownerId, target.uid],
    targetId: target.uid,
    targetName: clampStr(target.displayName, 60),
    targetCity: clampStr(target.city, 60),
    targetPortraitKey: 'member',
    isCommunityProfile: false,
    status: 'active' as SparkStatus,
    revealProgress: 10,
    extendedOnce: false,
    expiresAtMs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'sparks', sparkId), payload);
    return {
      id: sparkId,
      ownerId,
      participantIds: [ownerId, target.uid],
      targetId: target.uid,
      targetName: payload.targetName,
      targetCity: payload.targetCity,
      targetPortraitKey: 'member',
      isCommunityProfile: false,
      status: 'active',
      revealProgress: 10,
      extendedOnce: false,
      expiresAtMs,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function extendSparkOnce(spark: SparkItem): Promise<void> {
  if (spark.extendedOnce || spark.status !== 'active') return;
  const path = `sparks/${spark.id}`;
  const nextExpiry = spark.expiresAtMs + 6 * 60 * 60 * 1000;
  try {
    await updateDoc(doc(db, 'sparks', spark.id), {
      extendedOnce: true,
      expiresAtMs: nextExpiry,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSparkProgressOrStatus(
  sparkId: string,
  revealProgress: number,
  status: SparkStatus
): Promise<void> {
  const path = `sparks/${sparkId}`;
  try {
    await updateDoc(doc(db, 'sparks', sparkId), {
      revealProgress: Math.max(0, Math.min(100, Math.round(revealProgress))),
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserBlindDates(
  uid: string,
  onUpdate: (rooms: BlindDateRoomItem[]) => void
): () => void {
  const path = 'blindDates';
  const q = query(
    collection(db, path),
    where('participantIds', 'array-contains', uid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rooms: BlindDateRoomItem[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            participantIds: data.participantIds || [],
            partnerId: data.partnerId,
            partnerName: data.partnerName,
            partnerPortraitKey: data.partnerPortraitKey,
            isCommunityProfile: Boolean(data.isCommunityProfile),
            sparkId: data.sparkId || '',
            status: data.status as BlindDateStatus,
            revealLevel: Number(data.revealLevel || 0),
            dilemmasCompleted: Number(data.dilemmasCompleted || 0),
            messageCount: Number(data.messageCount || 0),
            createdAtMs: timestampToMs(data.createdAt),
          };
        })
        .filter((room) => !room.isCommunityProfile);
      rooms.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(rooms);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createBlindDateRoomDoc(
  ownerId: string,
  partner: PublicProfile,
  sparkId = ''
): Promise<BlindDateRoomItem> {
  const roomId = `room_${ownerId.slice(0, 10)}_${partner.uid.slice(0, 14)}_${Date.now().toString(36)}`;
  const path = `blindDates/${roomId}`;
  const cleanSparkId = VALIDATION_LIMITS.ID_REGEX.test(sparkId) ? sparkId : '';

  const payload = {
    ownerId,
    participantIds: [ownerId, partner.uid],
    partnerId: partner.uid,
    partnerName: clampStr(partner.displayName, 60),
    partnerPortraitKey: 'member',
    isCommunityProfile: false,
    sparkId: cleanSparkId,
    status: 'live' as BlindDateStatus,
    revealLevel: 10,
    dilemmasCompleted: 0,
    messageCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'blindDates', roomId), payload);
    return {
      id: roomId,
      ownerId,
      participantIds: [ownerId, partner.uid],
      partnerId: partner.uid,
      partnerName: payload.partnerName,
      partnerPortraitKey: 'member',
      isCommunityProfile: false,
      sparkId: cleanSparkId,
      status: 'live',
      revealLevel: 10,
      dilemmasCompleted: 0,
      messageCount: 0,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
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
  const path = `blindDates/${roomId}`;
  try {
    await updateDoc(doc(db, 'blindDates', roomId), {
      revealLevel: Math.max(0, Math.min(100, Math.round(updates.revealLevel))),
      dilemmasCompleted: Math.max(0, Math.min(20, Math.round(updates.dilemmasCompleted))),
      messageCount: Math.max(0, Math.min(500, Math.round(updates.messageCount))),
      status: updates.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeRoomMessages(
  roomId: string,
  onUpdate: (messages: BlindDateMessageItem[]) => void
): () => void {
  const path = `blindDates/${roomId}/messages`;
  const q = query(
    collection(db, 'blindDates', roomId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: BlindDateMessageItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          roomId: data.roomId,
          authorUid: data.authorUid,
          senderRole: data.senderRole === 'system' ? 'system' : 'user',
          senderName: data.senderName,
          text: data.text,
          kind: data.kind,
          createdAtMs: timestampToMs(data.createdAt),
        };
      });
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addBlindDateMessageDoc(
  roomId: string,
  authorUid: string,
  senderRole: 'user' | 'system',
  senderName: string,
  text: string,
  kind: 'chat' | 'dilemma' | 'system'
): Promise<void> {
  const messageId = `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `blindDates/${roomId}/messages/${messageId}`;
  const cleanText = clampStr(text, VALIDATION_LIMITS.MESSAGE_MAX);
  if (!cleanText) return;

  try {
    await setDoc(doc(db, 'blindDates', roomId, 'messages', messageId), {
      roomId,
      authorUid,
      senderRole,
      senderName: clampStr(senderName, 60) || 'Member',
      text: cleanText,
      kind,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribePublicVouches(
  onUpdate: (vouches: WingmanVouchItem[]) => void
): () => void {
  const path = 'vouches';
  const q = query(
    collection(db, path),
    where('isPublic', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: WingmanVouchItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: data.authorId,
          authorName: data.authorName,
          targetUserId: data.targetUserId,
          targetWingmanCode: data.targetWingmanCode,
          relationship: data.relationship,
          endorsementTag: data.endorsementTag,
          note: data.note,
          isPublic: Boolean(data.isPublic),
          createdAtMs: timestampToMs(data.createdAt),
        };
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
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
  const vouchId = `vouch_${params.authorId.slice(0, 10)}_${Date.now().toString(36)}`;
  const path = `vouches/${vouchId}`;

  try {
    await setDoc(doc(db, 'vouches', vouchId), {
      authorId: params.authorId,
      authorName: clampStr(params.authorName, VALIDATION_LIMITS.DISPLAY_NAME_MAX),
      targetUserId: params.targetUserId,
      targetWingmanCode: params.targetWingmanCode.trim().toUpperCase(),
      relationship: clampStr(params.relationship, VALIDATION_LIMITS.VOUCH_RELATIONSHIP_MAX),
      endorsementTag: clampStr(params.endorsementTag, VALIDATION_LIMITS.VOUCH_TAG_MAX),
      note: clampStr(params.note, VALIDATION_LIMITS.VOUCH_NOTE_MAX),
      isPublic: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteWingmanVouchDoc(vouchId: string): Promise<void> {
  const path = `vouches/${vouchId}`;
  try {
    await deleteDoc(doc(db, 'vouches', vouchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
