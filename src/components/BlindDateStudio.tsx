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
import {
  PosterRoseArch,
  ReachingHandLeft,
  ReachingHandRight,
  WhiteStarburst,
} from './PlayfulArtwork';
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
  // 1. SIGNED-OUT: EXACT 4K ROMANIZTER POSTER COMPOSITION (ONE SINGLE SECTION)
  // =========================================================================
  if (!isSignedIn) {
    return (
      <section className="relative w-full min-h-[calc(100vh-128px)] flex flex-col justify-center py-8 sm:py-10 pb-24 md:pb-12 overflow-hidden">
        {/* Top Interactive White Stamps + Center Arch + Reaching Hands */}
        <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start justify-between gap-4 mb-5 lg:mb-0">
            <button
              type="button"
              onClick={onPromptSignIn}
              className="stamp-box px-4 py-2.5 sm:px-6 sm:py-3.5 text-center leading-tight lg:absolute lg:left-8 lg:top-2 z-10"
            >
              <span className="block font-poster text-sm sm:text-lg uppercase tracking-wide">
                5-MINUTE
                <br />
                BLIND DATES
              </span>
              <span className="mt-1 block text-[10px] sm:text-xs font-bold italic uppercase tracking-wider opacity-95">
                TAP TO SIGN IN
              </span>
            </button>

            <button
              type="button"
              onClick={onNavigateDiscover}
              className="stamp-box px-4 py-2.5 sm:px-6 sm:py-3.5 text-center leading-tight lg:absolute lg:right-8 lg:top-2 z-10"
            >
              <span className="block font-poster text-sm sm:text-lg uppercase tracking-wide">
                VOICE FIRST
                <br />
                &amp; VOUCHES
              </span>
              <span className="mt-1 block text-[10px] sm:text-xs font-bold italic uppercase tracking-wider opacity-95">
                REAL PEOPLE ONLY
              </span>
            </button>
          </div>
        </div>

        {/* Edge-to-Edge Reaching Hands + Centerpiece Sky-Blue Rose Arch */}
        <div className="relative w-full flex items-center justify-center my-1 sm:my-2">
          <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/4 pointer-events-none">
            <ReachingHandLeft className="w-40 lg:w-56 xl:w-64" />
          </div>

          <PosterRoseArch className="w-60 sm:w-72 lg:w-84 relative z-10" />

          <div className="hidden md:block absolute right-0 top-1/2 -translate-y-1/4 pointer-events-none">
            <ReachingHandRight className="w-40 lg:w-56 xl:w-64" />
          </div>
        </div>

        {/* Giant Chunky Charcoal Poster Title + Flanking Starbursts & 05 / 00 */}
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 text-center mt-2">
          <h1 className="font-poster text-6xl sm:text-8xl lg:text-[6.75rem] uppercase tracking-[0.06em] text-[#353334] leading-[0.88]">
            LOVEBIRDS
          </h1>

          <div className="mt-3 sm:mt-4 flex items-center justify-between gap-3 sm:gap-6">
            {/* Left Starburst + 05 */}
            <div className="hidden sm:flex items-center gap-4 lg:gap-7 shrink-0">
              <WhiteStarburst className="w-20 h-20 lg:w-28 lg:h-28" />
              <span className="font-poster text-2xl lg:text-4xl text-[#353334] tabular-timer">
                05
              </span>
            </div>

            {/* Center Minimal Big Poster Copy + Purposeful Sign-In CTA */}
            <div className="flex-1 flex flex-col items-center">
              <p className="font-poster text-xl sm:text-2xl lg:text-3xl uppercase tracking-wide text-[#353334] leading-tight">
                TALK FIRST. PHOTOS UNBLUR AS YOU CHAT.
              </p>
              <p className="mt-1.5 text-sm sm:text-base font-bold uppercase tracking-widest text-[#353334]">
                5-MIN ROOMS &nbsp;·&nbsp; <span className="italic">VOICE FIRST</span> &nbsp;·&nbsp; 24H SPARKS
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onPromptSignIn}
                  className="ink-btn min-h-[52px] px-8 py-3 rounded-[10px] font-poster text-lg sm:text-xl uppercase tracking-wider inline-flex items-center gap-2.5 whitespace-nowrap"
                >
                  SIGN IN WITH GOOGLE
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Right 00 + Starburst */}
            <div className="hidden sm:flex items-center gap-4 lg:gap-7 shrink-0">
              <span className="font-poster text-2xl lg:text-4xl text-[#353334] tabular-timer">
                00
              </span>
              <WhiteStarburst className="w-20 h-20 lg:w-28 lg:h-28" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 2. SIGNED-IN LOBBY: EXACT 4K ROMANIZTER POSTER STAGE (ONE SINGLE SECTION)
  // =========================================================================
  if (!activeRoom || !partnerProfile) {
    const myCode = currentUserProfile?.wingmanCode || '';

    return (
      <section className="relative w-full min-h-[calc(100vh-128px)] flex flex-col justify-center py-8 sm:py-10 pb-28 md:pb-12 overflow-hidden">
        {/* Top Interactive Stamps: Copy Own Code & Copy Invite Link */}
        <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start justify-between gap-4 mb-5 lg:mb-0">
            <button
              type="button"
              onClick={() => void handleCopyMyCode()}
              disabled={!myCode}
              className="stamp-box px-4 py-2.5 sm:px-6 sm:py-3.5 text-center leading-tight lg:absolute lg:left-8 lg:top-2 z-10 disabled:opacity-50"
            >
              <span className="block font-poster text-sm sm:text-lg uppercase tracking-wide tabular-timer">
                {myCode || 'YOUR CODE'}
              </span>
              <span className="mt-1 inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold italic uppercase tracking-wider">
                {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedCode ? 'CODE COPIED' : 'TAP TO COPY CODE'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyAppLink()}
              className="stamp-box px-4 py-2.5 sm:px-6 sm:py-3.5 text-center leading-tight lg:absolute lg:right-8 lg:top-2 z-10"
            >
              <span className="block font-poster text-sm sm:text-lg uppercase tracking-wide">
                INVITE
                <br />
                A FRIEND
              </span>
              <span className="mt-1 inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold italic uppercase tracking-wider">
                {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedLink ? 'LINK COPIED' : 'COPY APP LINK'}
              </span>
            </button>
          </div>
        </div>

        {/* Center Sky-Blue Arch & Reaching Charcoal Hands */}
        <div className="relative w-full flex items-center justify-center my-1">
          <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/4 pointer-events-none">
            <ReachingHandLeft className="w-36 lg:w-52 xl:w-60" />
          </div>

          <PosterRoseArch className="w-52 sm:w-64 lg:w-72 relative z-10" />

          <div className="hidden md:block absolute right-0 top-1/2 -translate-y-1/4 pointer-events-none">
            <ReachingHandRight className="w-36 lg:w-52 xl:w-60" />
          </div>
        </div>

        {/* Giant Charcoal Display Title + Starbursts + Minimal Big Actions */}
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 text-center mt-1">
          <h1 className="font-poster text-5xl sm:text-7xl lg:text-[6rem] uppercase tracking-[0.06em] text-[#353334] leading-[0.9]">
            BLIND DATE
          </h1>

          <div className="mt-3 sm:mt-4 flex items-center justify-between gap-4">
            <div className="hidden sm:flex items-center gap-4 lg:gap-6 shrink-0">
              <WhiteStarburst className="w-18 h-18 lg:w-24 lg:h-24" />
              <span className="font-poster text-2xl lg:text-3xl text-[#353334] tabular-timer">
                05
              </span>
            </div>

            <div className="flex-1 flex flex-col items-center">
              <p className="font-poster text-lg sm:text-2xl uppercase tracking-wide text-[#353334]">
                {discoverableProfiles.length > 0
                  ? 'START A 5-MINUTE ROOM OR JOIN BY CODE'
                  : 'ENTER A FRIEND CODE TO START A LIVE ROOM'}
              </p>

              {/* Purposeful Action Buttons */}
              {discoverableProfiles.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={Boolean(launchingUid)}
                    onClick={() => void handleQuickBlindMatch()}
                    className="ink-btn min-h-[50px] px-7 py-2.5 rounded-[10px] font-poster text-lg uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <Shuffle className="w-4 h-4" />
                    {launchingUid ? 'OPENING...' : 'SURPRISE MATCH'}
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateDiscover}
                    className="white-btn min-h-[50px] px-6 py-2.5 rounded-[10px] font-poster text-lg uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    DISCOVER ({discoverableProfiles.length})
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Direct Friend Code Input Bar */}
              <form
                onSubmit={handleStartByCode}
                className="mt-5 w-full max-w-md flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  id="direct-code"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  maxLength={20}
                  placeholder="ENTER FRIEND CODE"
                  aria-label="Member Friend Code"
                  className="flex-1 min-h-[48px] px-4 py-2.5 rounded-[10px] bg-white border-2 border-[#353334] text-[#353334] text-sm font-bold uppercase tracking-wider tabular-timer placeholder:text-[#353334]/45 focus:outline-none focus:ring-2 focus:ring-white"
                />
                <button
                  type="submit"
                  disabled={codeBusy || !inviteCode.trim()}
                  className="ink-btn min-h-[48px] px-6 py-2.5 rounded-[10px] font-poster text-base uppercase tracking-wider disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  {codeBusy ? 'JOINING...' : 'JOIN ROOM'}
                </button>
              </form>

              {codeFeedback && (
                <p className="mt-2.5 text-sm font-bold uppercase tracking-wide text-white">
                  {codeFeedback}
                </p>
              )}

              {/* Compact Inline Ready Members (Only Shown When Real Members Exist) */}
              {discoverableProfiles.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {discoverableProfiles.slice(0, 4).map((member) => {
                    const first = member.displayName.split(' ')[0];
                    return (
                      <button
                        key={member.uid}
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
                        className="stamp-box min-h-[42px] px-4 py-1.5 text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap"
                      >
                        <MessageCircleHeart className="w-4 h-4" />
                        <span>
                          {first}, {member.age}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-4 lg:gap-6 shrink-0">
              <span className="font-poster text-2xl lg:text-3xl text-[#353334] tabular-timer">
                00
              </span>
              <WhiteStarburst className="w-18 h-18 lg:w-24 lg:h-24" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 3. ACTIVE LIVE ROOM: ONE SINGLE POSTER-STYLED SPLIT STAGE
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
      {/* Compact Live Poster Top Strip */}
      <div className="pb-5 border-b-2 border-[#353334]/20 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-5 flex-wrap">
          <h1 className="font-poster text-4xl sm:text-5xl uppercase text-[#353334] leading-none">
            {firstName}, {partnerProfile.age}
          </h1>
          <span className="tabular-timer text-2xl sm:text-3xl font-bold text-white leading-none">
            {isKept ? 'UNLOCKED' : formattedClock}
          </span>
          <span className="tabular-timer text-sm font-bold uppercase tracking-wider text-[#353334]">
            {effectiveClarity}% CLEAR
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {rooms.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {rooms.slice(0, 4).map((room) => {
                const selected = room.id === activeRoom.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => onSelectRoom(room.id)}
                    className={`min-h-[38px] px-3.5 py-1 rounded-[10px] text-xs font-bold uppercase tracking-wider whitespace-nowrap ${
                      selected ? 'ink-btn' : 'stamp-box'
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
              className={`min-h-[42px] px-5 py-2 rounded-[10px] font-poster text-sm sm:text-base uppercase tracking-wider whitespace-nowrap shrink-0 ${
                dilemmaOpen ? 'ink-btn' : 'white-btn'
              }`}
            >
              {dilemmaOpen ? 'CLOSE GAME' : 'PLAY GAME +20%'}
            </button>
          )}
        </div>
      </div>

      {/* Open 2-Column Poster Stage */}
      <div className="pt-7 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Sky-Blue Arched Portrait + Optional Voice & Vouch */}
        <div className="lg:col-span-4 space-y-5">
          <VeiledPortrait
            photoUrl={partnerProfile.photoUrl}
            name={partnerProfile.displayName}
            revealLevel={effectiveClarity}
            aspectClassName="aspect-[4/4.3]"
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
            <div className="pt-3 border-t-2 border-[#353334]/20">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                {partnerVouches[0].endorsementTag}
              </p>
              <p className="mt-1 text-sm italic font-medium text-[#353334] leading-relaxed">
                “{partnerVouches[0].note}” — {partnerVouches[0].authorName}
              </p>
            </div>
          )}
        </div>

        {/* Right: Clean Open Chat + Inline Game / Unlock */}
        <div className="lg:col-span-8 lg:pl-10 lg:border-l-2 lg:border-[#353334]/20 flex flex-col min-h-[520px]">
          {dilemmaOpen && !isClosedPassed && (
            <div className="mb-5 p-5 rounded-[14px] bg-[#353334] text-white border-2 border-white">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#F67772]">
                    {nextDilemma.category} · +20% CLARITY
                  </p>
                  <h2 className="mt-1 font-poster text-2xl sm:text-3xl uppercase text-white leading-tight">
                    {nextDilemma.prompt}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDilemmaOpen(false)}
                  aria-label="Close game"
                  className="w-9 h-9 rounded-[10px] border-2 border-white text-white hover:bg-white hover:text-[#353334] flex items-center justify-center shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => void handlePickDilemmaOption('A')}
                  className="text-left min-h-[60px] p-4 rounded-[10px] bg-white text-[#353334] hover:bg-[#79A9F6] hover:text-white transition-colors"
                >
                  <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                    CHOICE A
                  </span>
                  <p className="mt-0.5 text-sm font-bold">{nextDilemma.optionA}</p>
                </button>
                <button
                  type="button"
                  onClick={() => void handlePickDilemmaOption('B')}
                  className="text-left min-h-[60px] p-4 rounded-[10px] bg-white text-[#353334] hover:bg-[#79A9F6] hover:text-white transition-colors"
                >
                  <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                    CHOICE B
                  </span>
                  <p className="mt-0.5 text-sm font-bold">{nextDilemma.optionB}</p>
                </button>
              </div>
            </div>
          )}

          {isRevealReady && !isKept && !isClosedPassed && (
            <div className="mb-5 p-4 rounded-[14px] bg-[#353334] text-white border-2 border-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="font-poster text-xl sm:text-2xl uppercase inline-flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#F67772]" />
                UNLOCK {firstName}’S PHOTO?
              </p>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void onPassGracefully()}
                  className="stamp-box min-h-[42px] px-4 py-1.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap"
                >
                  PASS
                </button>
                <button
                  type="button"
                  onClick={() => void onKeepSpark()}
                  className="white-btn inline-flex items-center gap-1.5 min-h-[42px] px-5 py-1.5 rounded-[10px] text-xs font-bold uppercase tracking-wider whitespace-nowrap"
                >
                  <Heart className="w-4 h-4 text-[#F67772]" />
                  KEEP &amp; UNLOCK
                </button>
              </div>
            </div>
          )}

          {/* Open Messages Stream */}
          <div className="flex-1 overflow-y-auto pb-5 space-y-4 max-h-[430px]">
            {messages.length === 0 ? (
              <p className="py-12 text-center font-poster text-xl uppercase text-[#353334]/75">
                SAY HI TO {firstName} TO START CLEARING THE PHOTO.
              </p>
            ) : (
              messages.map((msg) => {
                if (msg.kind === 'system' || msg.kind === 'dilemma') {
                  return (
                    <p
                      key={msg.id}
                      className="text-center py-1.5 text-xs font-bold uppercase tracking-wider text-white"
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
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#353334]/70 mb-1 px-1">
                      {isOwn ? 'You' : msg.senderName}
                    </span>
                    <div
                      className={`max-w-[82%] rounded-[14px] px-4 py-3 text-base font-medium leading-relaxed ${
                        isOwn
                          ? 'bg-white text-[#353334] rounded-br-xs'
                          : 'bg-[#353334] text-white rounded-bl-xs'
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

          {/* Crisp Minimal Composer */}
          {!isClosedPassed ? (
            <div className="pt-4 border-t-2 border-[#353334]/20">
              {messages.length <= 2 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-3">
                  {CONVERSATION_PROMPTS.map((hook) => (
                    <button
                      key={hook}
                      type="button"
                      onClick={() => setDraft(hook)}
                      className="stamp-box min-h-[34px] text-xs font-bold uppercase tracking-wide px-3.5 py-1 whitespace-nowrap shrink-0"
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
                  className="flex-1 min-h-[48px] px-4 py-2.5 rounded-[10px] bg-white border-2 border-[#353334] text-base font-medium text-[#353334] placeholder:text-[#353334]/45 focus:outline-none focus:ring-2 focus:ring-white"
                />

                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  aria-label="Send message"
                  className="ink-btn w-12 h-12 rounded-[10px] flex items-center justify-center disabled:opacity-40 shrink-0"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          ) : (
            <div className="pt-4 border-t-2 border-[#353334]/20 flex items-center justify-between gap-4">
              <p className="text-sm font-bold uppercase tracking-wider text-[#353334]">
                CHAT CLOSED KINDLY.
              </p>
              <button
                type="button"
                onClick={onNavigateDiscover}
                className="ink-btn min-h-[44px] px-5 py-2 rounded-[10px] font-poster text-base uppercase tracking-wider whitespace-nowrap"
              >
                OPEN DISCOVER
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
