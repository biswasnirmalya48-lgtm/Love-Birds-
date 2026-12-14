export const VALIDATION_LIMITS = {
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 60,
  CITY_MIN: 2,
  CITY_MAX: 60,
  PROFESSION_MIN: 2,
  PROFESSION_MAX: 80,
  BIO_MAX: 320,
  VOICE_TITLE_MAX: 100,
  VOICE_TRANSCRIPT_MAX: 280,
  MAX_INTERESTS: 5,
  INTEREST_MAX: 32,
  MESSAGE_MAX: 500,
  VOUCH_RELATIONSHIP_MIN: 2,
  VOUCH_RELATIONSHIP_MAX: 50,
  VOUCH_TAG_MIN: 2,
  VOUCH_TAG_MAX: 50,
  VOUCH_NOTE_MIN: 10,
  VOUCH_NOTE_MAX: 200,
  WINGMAN_CODE_REGEX: /^[A-Z0-9-]+$/,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
} as const;

export type AppTab = 'blind-date' | 'discover' | 'sparks' | 'wingman';

export type SparkStatus = 'active' | 'revealed' | 'passed' | 'expired';
export type BlindDateStatus = 'live' | 'reveal_ready' | 'kept' | 'passed';

export interface PublicProfile {
  uid: string;
  displayName: string;
  age: number;
  city: string;
  profession: string;
  bio: string;
  voicePromptTitle: string;
  voiceTranscript: string;
  interests: string[];
  portraitKey: string;
  photoUrl?: string;
  wingmanCode: string;
  isDiscoverable: boolean;
}

export interface SparkItem {
  id: string;
  ownerId: string;
  participantIds: string[];
  targetId: string;
  targetName: string;
  targetCity: string;
  targetPortraitKey: string;
  isCommunityProfile: boolean;
  status: SparkStatus;
  revealProgress: number;
  extendedOnce: boolean;
  expiresAtMs: number;
  createdAtMs: number;
}

export interface BlindDateRoomItem {
  id: string;
  ownerId: string;
  participantIds: string[];
  partnerId: string;
  partnerName: string;
  partnerPortraitKey: string;
  isCommunityProfile: boolean;
  sparkId: string;
  status: BlindDateStatus;
  revealLevel: number;
  dilemmasCompleted: number;
  messageCount: number;
  createdAtMs: number;
}

export interface BlindDateMessageItem {
  id: string;
  roomId: string;
  authorUid: string;
  senderRole: 'user' | 'system';
  senderName: string;
  text: string;
  kind: 'chat' | 'dilemma' | 'system';
  createdAtMs: number;
}

export interface WingmanVouchItem {
  id: string;
  authorId: string;
  authorName: string;
  targetUserId: string;
  targetWingmanCode: string;
  relationship: string;
  endorsementTag: string;
  note: string;
  isPublic: boolean;
  createdAtMs: number;
}

export interface CompatibilityDilemma {
  id: string;
  category: 'Would You Rather' | 'Unpopular Opinion' | 'First-Date Scenario';
  prompt: string;
  optionA: string;
  optionB: string;
  sparkNoteA: string;
  sparkNoteB: string;
}
