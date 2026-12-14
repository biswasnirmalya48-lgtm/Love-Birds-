import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Heart,
  MessageCircleHeart,
  Send,
  ShieldCheck,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import { COMPATIBILITY_DILEMMAS } from '../data/dilemmas';
import {
  BlindDateMessageItem,
  BlindDateRoomItem,
  CompatibilityDilemma,
  PublicProfile,
  VALIDATION_LIMITS,
  WingmanVouchItem,
} from '../types';
import { LoveBirdsHeroCartoon } from './PlayfulArtwork';
import { VeiledPortrait } from './VeiledPortrait';
import { VoiceVibePlayer } from './VoiceVibePlayer';

interface BlindDateStudioProps {
  activeRoom: BlindDateRoomItem | null;
  partnerProfile: PublicProfile | null;
  currentUserProfile: PublicProfile | null;
  discoverableProfiles: PublicProfile[];
  messages: BlindDateMessageItem[];
  rooms: BlindDateRoomItem[];
  vouches: WingmanVouchItem[];
  currentUid: string | null;
  isSignedIn: boolean;
  onSelectRoom: (roomId: string) => void;
  onStartBlindDateWith: (profile: PublicProfile) => Promise<void>;
  onStartBlindDateByCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  onSendMessage: (text: string) => Promise<void>;
  onCompleteDilemma: (
    dilemma: CompatibilityDilemma,
    userPick: 'A' | 'B'
  ) => Promise<void>;
  onKeepSpark: () => Promise<void>;
  onPassGracefully: () => Promise<void>;
  onPromptSignIn: () => void;
  onNavigateDiscover: () => void;
}

const CONVERSATION_PROMPTS = [
  'Favorite weekend ritual?',
  'Best coffee spot near you?',
  'Song you never skip?',
];

export function BlindDateStudio({
  activeRoom,
  partnerProfile,
  currentUserProfile,
  discoverableProfiles,
  messages,
  rooms,
  vouches,
  currentUid,
  isSignedIn,
  onSelectRoom,
  onStartBlindDateWith,
  onStartBlindDateByCode,
  onSendMessage,
  onCompleteDilemma,
  onKeepSpark,
  onPassGracefully,
  onPromptSignIn,
  onNavigateDiscover,
}: BlindDateStudioProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [dilemmaOpen, setDilemmaOpen] = useState(false);
  const [playedDilemmaIds, setPlayedDilemmaIds] = useState<string[]>([]);
  const [currentDilemmaIndex, setCurrentDilemmaIndex] = useState(0);

  const [inviteCode, setInviteCode] = useState('');
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeFeedback, setCodeFeedback] = useState<string | null>(null);
  const [launchingUid, setLaunchingUid] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeRoom) {
      setSecondsLeft(300);
      return;
    }
    if (activeRoom.status === 'kept' || activeRoom.status === 'passed') {
      setSecondsLeft(0);
    } else {
      const elapsedSec = Math.floor((Date.now() - activeRoom.createdAtMs) / 1000);
      setSecondsLeft(Math.max(0, 300 - Math.max(0, elapsedSec)));
    }
    setDilemmaOpen(false);
  }, [activeRoom?.id, activeRoom?.status, activeRoom?.createdAtMs]);

  useEffect(() => {
    if (!activeRoom || activeRoom.status !== 'live' || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeRoom?.status, secondsLeft]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const partnerVouches = useMemo(() => {
    if (!partnerProfile) return [];
    return vouches.filter((v) => v.targetUserId === partnerProfile.uid);
  }, [vouches, partnerProfile]);

  const nextDilemma = useMemo(() => {
    const unplayed = COMPATIBILITY_DILEMMAS.filter(
      (d) => !playedDilemmaIds.includes(d.id)
    );
    if (unplayed.length > 0) return unplayed[0];
    return COMPATIBILITY_DILEMMAS[currentDilemmaIndex % COMPATIBILITY_DILEMMAS.length];
  }, [playedDilemmaIds, currentDilemmaIndex]);

  const handleStartByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inviteCode.trim().toUpperCase();
    if (!clean) return;
    setCodeBusy(true);
    setCodeFeedback(null);
    try {
      const res = await onStartBlindDateByCode(clean);
      if (res.ok) {
        setInviteCode('');
      } else {
        setCodeFeedback(res.message);
      }
    } finally {
      setCodeBusy(false);
    }
  };

  const handleCopyMyCode = async () => {
    const code = currentUserProfile?.wingmanCode;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore clipboard errors
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyAppLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // ignore clipboard errors
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleQuickBlindMatch = async () => {
    if (discoverableProfiles.length === 0) {
      onNavigateDiscover();
      return;
    }
    const randomPick =
      discoverableProfiles[Math.floor(Math.random() * discoverableProfiles.length)];
    setLaunchingUid(randomPick.uid);
    try {
      await onStartBlindDateWith(randomPick);
    } finally {
      setLaunchingUid(null);
    }
  };

  // =========================================================================
  // 1. SIGNED-OUT: ONE CLEAN, CLASSY SECTION (ZERO BOTTOM CLUTTER)
  // =========================================================================
  if (!isSignedIn) {
    return (
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[calc(100vh-144px)] flex items-center py-12 pb-28 md:py-16">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-[#C4D0C5]">
              Real people · Conversation before photos
            </p>
            <h1 className="mt-3 font-cartoon text-5xl sm:text-6xl font-bold leading-[1.04] text-white">
              5-Minute Blind Dates
            </h1>
            <p className="mt-4 text-lg text-white/75 leading-relaxed max-w-lg">
              Photos start blurred. Chat for five minutes, answer a quick question together, and unlock each other’s photo when the vibe is right.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onPromptSignIn}
                className="min-h-[52px] px-8 py-3 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-base font-bold inline-flex items-center gap-2 hover:bg-[#FF7F68] whitespace-nowrap"
              >
                Sign In with Google
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-sm text-white/55">
                Zero bots · Live accounts only
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <LoveBirdsHeroCartoon className="w-72 h-56 sm:w-80 sm:h-64" />
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 2. SIGNED-IN LOBBY: ONE CLEAN, CLASSY SECTION (ZERO BOTTOM SETS)
  // =========================================================================
  if (!activeRoom || !partnerProfile) {
    const myCode = currentUserProfile?.wingmanCode || '';

    return (
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[calc(100vh-144px)] flex items-center py-10 pb-28 md:py-14">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: Clean Headline + Primary Action + Direct Code Input */}
          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-[#F9D45C]">
              5-Minute Blind Date
            </p>
            <h1 className="mt-2 font-cartoon text-4xl sm:text-5xl font-bold leading-[1.06] text-white">
              Talk first. Watch the photo clear.
            </h1>
            <p className="mt-3 text-base text-white/70 max-w-lg leading-relaxed">
              {discoverableProfiles.length > 0
                ? 'Jump into a 5-minute blind date with a real member or enter a Friend Code below.'
                : 'Share your invite link or enter a friend’s code below to start a live 5-minute room.'}
            </p>

            {/* Primary Actions */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {discoverableProfiles.length > 0 ? (
                <>
                  <button
                    type="button"
                    disabled={Boolean(launchingUid)}
                    onClick={() => void handleQuickBlindMatch()}
                    className="min-h-[50px] px-7 py-3 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-base font-bold inline-flex items-center gap-2 hover:bg-[#FF7F68] whitespace-nowrap"
                  >
                    <Shuffle className="w-4 h-4" />
                    {launchingUid ? 'Opening...' : 'Surprise Blind Match'}
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateDiscover}
                    className="min-h-[50px] px-6 py-3 rounded-full bg-[#F9D45C] text-[#141416] cartoon-btn text-sm font-bold inline-flex items-center gap-2 hover:bg-[#FFE07A] whitespace-nowrap"
                  >
                    Open Discover
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void handleCopyAppLink()}
                    className="min-h-[50px] px-7 py-3 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-base font-bold inline-flex items-center gap-2 hover:bg-[#FF7F68] whitespace-nowrap"
                  >
                    {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedLink ? 'Invite Link Copied' : 'Copy Invite Link'}
                  </button>
                  {myCode && (
                    <button
                      type="button"
                      onClick={() => void handleCopyMyCode()}
                      className="min-h-[50px] px-6 py-3 rounded-full bg-[#F9D45C] text-[#141416] cartoon-btn text-sm font-bold inline-flex items-center gap-2 hover:bg-[#FFE07A] whitespace-nowrap"
                    >
                      {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span className="tabular-timer">
                        {copiedCode ? 'Copied' : myCode}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Direct Friend Code Form (Single Clean Inline Bar) */}
            <form
              onSubmit={handleStartByCode}
              className="mt-7 pt-7 border-t border-white/12 flex flex-col sm:flex-row gap-3 max-w-md"
            >
              <input
                id="direct-code"
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                maxLength={20}
                placeholder="Enter a member’s Friend Code"
                aria-label="Member Friend Code"
                className="flex-1 min-h-[46px] px-5 py-2.5 rounded-full bg-[#222226] border-2 border-white/15 text-white text-sm font-bold tabular-timer placeholder:text-white/40 focus:outline-none focus:border-[#F9D45C]"
              />
              <button
                type="submit"
                disabled={codeBusy || !inviteCode.trim()}
                className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#B8E6FE] text-[#141416] cartoon-btn text-sm font-bold hover:bg-white disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                {codeBusy ? 'Opening...' : 'Join Room'}
              </button>
            </form>

            {codeFeedback && (
              <p className="mt-2.5 text-sm font-semibold text-[#F9D45C]">
                {codeFeedback}
              </p>
            )}
          </div>

          {/* Right: Either Live Real Members Ready OR Clean Cartoon Illustration */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-stretch">
            {discoverableProfiles.length > 0 ? (
              <div className="w-full lg:pl-10 lg:border-l lg:border-white/12">
                <p className="text-xs font-bold uppercase tracking-wider text-white/50 mb-3">
                  Ready for a blind date
                </p>
                <div className="divide-y divide-white/12">
                  {discoverableProfiles.slice(0, 4).map((member) => {
                    const first = member.displayName.split(' ')[0];
                    return (
                      <div
                        key={member.uid}
                        className="py-4 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/20 bg-[#6D7BFF] shrink-0 flex items-center justify-center">
                            {member.photoUrl && member.photoUrl.startsWith('https://') ? (
                              <img
                                src={member.photoUrl}
                                alt={first}
                                referrerPolicy="no-referrer"
                                style={{ filter: 'blur(6px)' }}
                                className="w-full h-full object-cover scale-110"
                              />
                            ) : (
                              <span className="font-cartoon text-lg font-bold text-white">
                                {first[0].toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-cartoon text-lg font-bold text-white truncate">
                              {first}, {member.age}
                            </p>
                            <p className="text-xs text-white/60 truncate">
                              {member.city}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={launchingUid === member.uid}
                          onClick={async () => {
                            setLaunchingUid(member.uid);
                            try {
                              await onStartBlindDateWith(member);
                            } finally {
                              setLaunchingUid(null);
                            }
                          }}
                          className="min-h-[40px] px-4 py-1.5 rounded-full bg-[#B8E6FE] text-[#141416] cartoon-btn text-xs font-bold inline-flex items-center gap-1.5 hover:bg-white whitespace-nowrap shrink-0"
                        >
                          <MessageCircleHeart className="w-3.5 h-3.5" />
                          {launchingUid === member.uid ? '...' : 'Start'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex justify-center lg:justify-end">
                <LoveBirdsHeroCartoon className="w-72 h-56 sm:w-80 sm:h-64" />
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 3. ACTIVE LIVE ROOM: ONE SINGLE CLASSY SPLIT SECTION
  // =========================================================================
  const isRevealReady =
    activeRoom.status === 'reveal_ready' ||
    (activeRoom.status === 'live' && (secondsLeft === 0 || activeRoom.revealLevel >= 100));

  const isClosedPassed = activeRoom.status === 'passed';
  const isKept = activeRoom.status === 'kept';
  const effectiveClarity = isKept ? 100 : activeRoom.revealLevel;
  const firstName = partnerProfile.displayName.split(' ')[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending || isClosedPassed) return;
    setSending(true);
    setDraft('');
    try {
      await onSendMessage(trimmed.slice(0, VALIDATION_LIMITS.MESSAGE_MAX));
    } finally {
      setSending(false);
    }
  };

  const handlePickDilemmaOption = async (choice: 'A' | 'B') => {
    setPlayedDilemmaIds((prev) =>
      prev.includes(nextDilemma.id) ? prev : [...prev, nextDilemma.id]
    );
    setCurrentDilemmaIndex((prev) => prev + 1);
    await onCompleteDilemma(nextDilemma, choice);
    setDilemmaOpen(false);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 md:pb-12">
      {/* Compact Single Top Header Line */}
      <div className="pb-5 border-b border-white/12 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <h1 className="font-cartoon text-3xl font-bold text-white leading-none">
            {firstName}, {partnerProfile.age}
          </h1>
          <span
            className={`tabular-timer text-xl font-bold ${
              isKept ? 'text-[#C4D0C5]' : secondsLeft <= 60 ? 'text-[#FA664B]' : 'text-[#F9D45C]'
            }`}
          >
            {isKept ? 'Unlocked' : formattedClock}
          </span>
          <span className="tabular-timer text-sm font-bold text-[#B8E6FE]">
            {effectiveClarity}% clear
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {rooms.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {rooms.slice(0, 4).map((room) => {
                const selected = room.id === activeRoom.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => onSelectRoom(room.id)}
                    className={`min-h-[38px] px-3.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                      selected
                        ? 'bg-[#B8E6FE] text-[#141416] cartoon-btn'
                        : 'bg-[#222226] text-white/70 hover:text-white'
                    }`}
                  >
                    {room.partnerName.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          )}

          {!isClosedPassed && (
            <button
              type="button"
              onClick={() => setDilemmaOpen((prev) => !prev)}
              className={`min-h-[42px] px-4 py-2 rounded-full text-sm font-bold cartoon-btn whitespace-nowrap shrink-0 ${
                dilemmaOpen
                  ? 'bg-white text-[#141416]'
                  : 'bg-[#F9D45C] text-[#141416] hover:bg-[#FFE07A]'
              }`}
            >
              {dilemmaOpen ? 'Close Game' : 'Play Game +20%'}
            </button>
          )}
        </div>
      </div>

      {/* Single Open 2-Column Stage */}
      <div className="pt-7 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Portrait + Optional Voice & Vouch (Clean, No Extra Sets) */}
        <div className="lg:col-span-4 space-y-5">
          <VeiledPortrait
            photoUrl={partnerProfile.photoUrl}
            name={partnerProfile.displayName}
            revealLevel={effectiveClarity}
            aspectClassName="aspect-[4/4.2]"
            overlayCaption={
              effectiveClarity >= 60
                ? `${partnerProfile.displayName}, ${partnerProfile.age}`
                : `${firstName}, ${partnerProfile.age}`
            }
            overlaySubtext={`${partnerProfile.profession} · ${partnerProfile.city}`}
          />

          {partnerProfile.voiceTranscript && (
            <VoiceVibePlayer
              clipId={`studio_${partnerProfile.uid}`}
              promptTitle={partnerProfile.voicePromptTitle || 'Voice intro'}
              transcript={partnerProfile.voiceTranscript}
              compact
            />
          )}

          {partnerVouches[0] && (
            <div className="pt-3 border-t border-white/12">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F9D45C]">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                {partnerVouches[0].endorsementTag}
              </p>
              <p className="mt-1 text-sm text-white/85 leading-relaxed">
                “{partnerVouches[0].note}” — {partnerVouches[0].authorName}
              </p>
            </div>
          )}
        </div>

        {/* Right: Clean Open Chat + Inline Game / Unlock */}
        <div className="lg:col-span-8 lg:pl-10 lg:border-l lg:border-white/12 flex flex-col min-h-[540px]">
          {dilemmaOpen && !isClosedPassed && (
            <div className="mb-5 p-5 rounded-2xl bg-[#F9D45C] text-[#141416] border-2 border-[#141416]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase text-[#141416]/70">
                    {nextDilemma.category} · +20% clarity
                  </p>
                  <h2 className="mt-1 font-cartoon text-2xl font-bold text-[#141416]">
                    {nextDilemma.prompt}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDilemmaOpen(false)}
                  aria-label="Close game"
                  className="w-9 h-9 rounded-full bg-[#141416] text-white flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => void handlePickDilemmaOption('A')}
                  className="text-left min-h-[58px] p-3.5 rounded-2xl bg-white text-[#141416] cartoon-btn hover:bg-[#B8E6FE]"
                >
                  <span className="text-xs font-bold uppercase text-[#FA664B]">Choice A</span>
                  <p className="mt-0.5 text-sm font-bold">{nextDilemma.optionA}</p>
                </button>
                <button
                  type="button"
                  onClick={() => void handlePickDilemmaOption('B')}
                  className="text-left min-h-[58px] p-3.5 rounded-2xl bg-white text-[#141416] cartoon-btn hover:bg-[#B8E6FE]"
                >
                  <span className="text-xs font-bold uppercase text-[#6D7BFF]">Choice B</span>
                  <p className="mt-0.5 text-sm font-bold">{nextDilemma.optionB}</p>
                </button>
              </div>
            </div>
          )}

          {isRevealReady && !isKept && !isClosedPassed && (
            <div className="mb-5 p-4 rounded-2xl bg-[#FA664B] text-[#141416] border-2 border-[#141416] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="font-cartoon text-xl font-bold inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Unlock {firstName}’s full photo?
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void onPassGracefully()}
                  className="min-h-[40px] px-4 py-1.5 rounded-full bg-white text-[#141416] cartoon-btn text-xs font-bold whitespace-nowrap"
                >
                  Pass Kindly
                </button>
                <button
                  type="button"
                  onClick={() => void onKeepSpark()}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-full bg-[#F9D45C] text-[#141416] cartoon-btn text-xs font-bold whitespace-nowrap"
                >
                  <Heart className="w-3.5 h-3.5" />
                  Keep & Unlock
                </button>
              </div>
            </div>
          )}

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto pb-5 space-y-4 max-h-[440px]">
            {messages.length === 0 ? (
              <p className="py-12 text-center text-base text-white/55">
                Say hi to {firstName} to start clearing the photo.
              </p>
            ) : (
              messages.map((msg) => {
                if (msg.kind === 'system' || msg.kind === 'dilemma') {
                  return (
                    <p
                      key={msg.id}
                      className="text-center py-1.5 text-xs font-bold text-[#F9D45C]"
                    >
                      {msg.text}
                    </p>
                  );
                }

                const isOwn = msg.authorUid === currentUid;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[11px] font-semibold text-white/45 mb-1 px-1">
                      {isOwn ? 'You' : msg.senderName}
                    </span>
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-3 text-base font-medium leading-relaxed ${
                        isOwn
                          ? 'bg-[#B8E6FE] text-[#141416] border-2 border-[#141416] rounded-br-xs'
                          : 'bg-[#242429] text-white rounded-bl-xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Simple Bottom Composer */}
          {!isClosedPassed ? (
            <div className="pt-4 border-t border-white/12">
              {messages.length <= 2 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-3">
                  {CONVERSATION_PROMPTS.map((hook) => (
                    <button
                      key={hook}
                      type="button"
                      onClick={() => setDraft(hook)}
                      className="min-h-[34px] text-xs font-bold text-[#141416] bg-[#C4D0C5] rounded-full px-3.5 py-1 hover:bg-white transition-colors whitespace-nowrap shrink-0"
                    >
                      {hook}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={VALIDATION_LIMITS.MESSAGE_MAX}
                  placeholder={`Message ${firstName}...`}
                  className="flex-1 min-h-[46px] px-5 py-2.5 rounded-full bg-[#222226] border-2 border-white/15 text-base text-white placeholder:text-white/45 focus:outline-none focus:border-[#F9D45C]"
                />

                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  aria-label="Send message"
                  className="w-11 h-11 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn flex items-center justify-center hover:bg-[#FF7F68] disabled:opacity-40 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            <div className="pt-4 border-t border-white/12 flex items-center justify-between gap-4">
              <p className="text-sm text-white/70">Chat closed kindly.</p>
              <button
                type="button"
                onClick={onNavigateDiscover}
                className="min-h-[42px] px-5 py-2 rounded-full bg-[#F9D45C] text-[#141416] cartoon-btn text-sm font-bold whitespace-nowrap"
              >
                Open Discover
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
