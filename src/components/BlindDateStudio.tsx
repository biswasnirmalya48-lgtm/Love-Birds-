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
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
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
  KineticPosterTitle,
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
  onCloseRoom: () => Promise<void>;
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
  onCloseRoom,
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

  // Interactive silky pointer parallax for the 4K poster hero
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const archX = useSpring(rawX, { stiffness: 90, damping: 18 });
  const archY = useSpring(rawY, { stiffness: 90, damping: 18 });

  const handlePosterMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(nx * 24);
    rawY.set(ny * 16);
  };

  const handlePosterLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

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
  // 1. SIGNED-OUT: EXACT 4K ROMANIZTER POSTER COMPOSITION (10000x ANIMATED)
  // =========================================================================
  if (!isSignedIn) {
    return (
      <section
        onMouseMove={handlePosterMove}
        onMouseLeave={handlePosterLeave}
        className="relative w-full min-h-[calc(100vh-128px)] flex flex-col justify-center py-8 sm:py-10 pb-24 md:pb-12 overflow-hidden"
      >
        {/* Top Interactive White Stamps */}
        <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 items-start gap-3 mb-5 lg:mb-0 lg:block">
            <motion.button
              type="button"
              onClick={onPromptSignIn}
              initial={{ x: -50, y: -20, rotate: -6, opacity: 0 }}
              animate={{ x: 0, y: [0, -5, 0], rotate: 0, opacity: 1 }}
              transition={{
                x: { type: 'spring', stiffness: 200, damping: 16 },
                opacity: { duration: 0.4 },
                rotate: { type: 'spring', stiffness: 200, damping: 16 },
                y: { duration: 4.4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 },
              }}
              whileHover={{ scale: 1.08, rotate: -2 }}
              whileTap={{ scale: 0.93 }}
              className="stamp-box w-full lg:w-auto justify-center px-4 py-2.5 sm:px-6 sm:py-3.5 text-center leading-tight lg:absolute lg:left-8 lg:top-2 z-10"
            >
              <span className="block font-poster text-sm sm:text-lg uppercase tracking-wide">
                5-MINUTE
                <br />
                BLIND DATES
              </span>
              <span className="mt-1 block text-[10px] sm:text-xs font-bold italic uppercase tracking-wider opacity-95">
                TAP TO SIGN IN
              </span>
            </motion.button>

            <motion.button
              type="button"
              onClick={onNavigateDiscover}
              initial={{ x: 50, y: -20, rotate: 6, opacity: 0 }}
              animate={{ x: 0, y: [0, -5, 0], rotate: 0, opacity: 1 }}
              transition={{
                x: { type: 'spring', stiffness: 200, damping: 16, delay: 0.08 },
                opacity: { duration: 0.4, delay: 0.08 },
                rotate: { type: 'spring', stiffness: 200, damping: 16, delay: 0.08 },
                y: { duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 1.1 },
              }}
              whileHover={{ scale: 1.08, rotate: 2 }}
              whileTap={{ scale: 0.93 }}
              className="stamp-box w-full lg:w-auto justify-center px-4 py-2.5 sm:px-6 sm:py-3.5 text-center leading-tight lg:absolute lg:right-8 lg:top-2 z-10"
            >
              <span className="block font-poster text-sm sm:text-lg uppercase tracking-wide">
                VOICE FIRST
                <br />
                &amp; VOUCHES
              </span>
              <span className="mt-1 block text-[10px] sm:text-xs font-bold italic uppercase tracking-wider opacity-95">
                REAL PEOPLE ONLY
              </span>
            </motion.button>
          </div>
        </div>

        {/* Edge-to-Edge Reaching Hands + Centerpiece Sky-Blue Rose Arch (Parallax) */}
        <div className="relative w-full flex items-center justify-center my-1 sm:my-2">
          <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/4 pointer-events-none">
            <ReachingHandLeft className="w-40 lg:w-56 xl:w-64" />
          </div>

          <motion.div style={{ x: archX, y: archY }} className="relative z-10">
            <PosterRoseArch className="w-60 sm:w-72 lg:w-84" />
          </motion.div>

          <div className="hidden md:block absolute right-0 top-1/2 -translate-y-1/4 pointer-events-none">
            <ReachingHandRight className="w-40 lg:w-56 xl:w-64" />
          </div>
        </div>

        {/* Giant Kinetic Charcoal Poster Title + Flanking Starbursts & 05 / 00 */}
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 text-center mt-2">
          <KineticPosterTitle
            text="LOVEBIRDS"
            className="font-poster text-6xl sm:text-8xl lg:text-[6.75rem] uppercase tracking-[0.06em] text-[#353334] leading-[0.88]"
          />

          <div className="mt-3 sm:mt-4 flex items-center justify-between gap-3 sm:gap-6">
            {/* Left Starburst + 05 */}
            <div className="hidden sm:flex items-center gap-4 lg:gap-7 shrink-0">
              <WhiteStarburst className="w-20 h-20 lg:w-28 lg:h-28" />
              <motion.span
                initial={{ opacity: 0, scale: 0.4, rotate: -16 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.24 }}
                whileHover={{ scale: 1.25, rotate: -8 }}
                className="font-poster text-2xl lg:text-4xl text-[#353334] tabular-timer cursor-default"
              >
                05
              </motion.span>
            </div>

            {/* Center Minimal Big Poster Copy + Purposeful Sign-In CTA */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 20, delay: 0.22 }}
              className="flex-1 flex flex-col items-center"
            >
              <p className="font-poster text-xl sm:text-2xl lg:text-3xl uppercase tracking-wide text-[#353334] leading-tight">
                TALK FIRST. PHOTOS UNBLUR AS YOU CHAT.
              </p>
              <p className="mt-1.5 text-sm sm:text-base font-bold uppercase tracking-widest text-[#353334]">
                5-MIN ROOMS &nbsp;·&nbsp; <span className="italic">VOICE FIRST</span> &nbsp;·&nbsp; 24H SPARKS
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <motion.button
                  type="button"
                  onClick={onPromptSignIn}
                  whileHover={{ scale: 1.06, y: -3 }}
                  whileTap={{ scale: 0.93 }}
                  className="ink-btn w-full sm:w-auto justify-center min-h-[52px] px-8 py-3 rounded-[10px] font-poster text-lg sm:text-xl uppercase tracking-wider inline-flex items-center gap-2.5 whitespace-nowrap"
                >
                  CONTINUE TO SIGN IN
                  <motion.span
                    animate={{ x: [0, 5, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="inline-flex"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </motion.span>
                </motion.button>
              </div>
            </motion.div>

            {/* Right 00 + Starburst */}
            <div className="hidden sm:flex items-center gap-4 lg:gap-7 shrink-0">
              <motion.span
                initial={{ opacity: 0, scale: 0.4, rotate: 16 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.28 }}
                whileHover={{ scale: 1.25, rotate: 8 }}
                className="font-poster text-2xl lg:text-4xl text-[#353334] tabular-timer cursor-default"
              >
                00
              </motion.span>
              <WhiteStarburst className="w-20 h-20 lg:w-28 lg:h-28" reverse />
            </div>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 2. SIGNED-IN LOBBY: EXACT 4K ROMANIZTER POSTER STAGE (10000x ANIMATED)
  // =========================================================================
  if (!activeRoom || !partnerProfile) {
    const myCode = currentUserProfile?.wingmanCode || '';

    return (
      <section
        onMouseMove={handlePosterMove}
        onMouseLeave={handlePosterLeave}
        className="relative w-full min-h-[calc(100vh-128px)] flex flex-col justify-center py-8 sm:py-10 pb-28 md:pb-12 overflow-hidden"
      >
        {/* Top Interactive Stamps: Copy Own Code & Copy Invite Link */}
        <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 items-start gap-3 mb-5 lg:mb-0 lg:block">
            <motion.button
              type="button"
              onClick={() => void handleCopyMyCode()}
              disabled={!myCode}
              initial={{ x: -50, opacity: 0, rotate: -5 }}
              animate={{
                x: 0,
                opacity: 1,
                rotate: copiedCode ? [0, -4, 4, 0] : 0,
                scale: copiedCode ? [1, 1.08, 1] : 1,
                y: [0, -4, 0],
              }}
              transition={{
                x: { type: 'spring', stiffness: 200, damping: 16 },
                y: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
              }}
              whileHover={{ scale: 1.07, rotate: -2 }}
              whileTap={{ scale: 0.93 }}
              className="stamp-box w-full lg:w-auto justify-center px-4 py-2.5 sm:px-6 sm:py-3.5 text-center leading-tight lg:absolute lg:left-8 lg:top-2 z-10 disabled:opacity-50"
            >
              <span className="block font-poster text-sm sm:text-lg uppercase tracking-wide tabular-timer">
                {myCode || 'YOUR CODE'}
              </span>
              <span className="mt-1 inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold italic uppercase tracking-wider">
                {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedCode ? 'CODE COPIED' : 'TAP TO COPY CODE'}
              </span>
            </motion.button>

            <motion.button
              type="button"
              onClick={() => void handleCopyAppLink()}
              initial={{ x: 50, opacity: 0, rotate: 5 }}
              animate={{
                x: 0,
                opacity: 1,
                rotate: copiedLink ? [0, 4, -4, 0] : 0,
                scale: copiedLink ? [1, 1.08, 1] : 1,
                y: [0, -4, 0],
              }}
              transition={{
                x: { type: 'spring', stiffness: 200, damping: 16, delay: 0.08 },
                y: { duration: 4.9, repeat: Infinity, ease: 'easeInOut', delay: 0.7 },
              }}
              whileHover={{ scale: 1.07, rotate: 2 }}
              whileTap={{ scale: 0.93 }}
              className="stamp-box w-full lg:w-auto justify-center px-4 py-2.5 sm:px-6 sm:py-3.5 text-center leading-tight lg:absolute lg:right-8 lg:top-2 z-10"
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
            </motion.button>
          </div>
        </div>

        {/* Center Sky-Blue Arch & Reaching Charcoal Hands */}
        <div className="relative w-full flex items-center justify-center my-1">
          <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/4 pointer-events-none">
            <ReachingHandLeft className="w-36 lg:w-52 xl:w-60" />
          </div>

          <motion.div style={{ x: archX, y: archY }} className="relative z-10">
            <PosterRoseArch className="w-52 sm:w-64 lg:w-72" />
          </motion.div>

          <div className="hidden md:block absolute right-0 top-1/2 -translate-y-1/4 pointer-events-none">
            <ReachingHandRight className="w-36 lg:w-52 xl:w-60" />
          </div>
        </div>

        {/* Giant Kinetic Charcoal Display Title + Starbursts + Minimal Big Actions */}
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 text-center mt-1">
          <KineticPosterTitle
            text="BLIND DATE"
            className="font-poster text-5xl sm:text-7xl lg:text-[6rem] uppercase tracking-[0.06em] text-[#353334] leading-[0.9]"
          />

          <div className="mt-3 sm:mt-4 flex items-center justify-between gap-4">
            <div className="hidden sm:flex items-center gap-4 lg:gap-6 shrink-0">
              <WhiteStarburst className="w-18 h-18 lg:w-24 lg:h-24" />
              <motion.span
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.2 }}
                className="font-poster text-2xl lg:text-3xl text-[#353334] tabular-timer"
              >
                05
              </motion.span>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 22, delay: 0.18 }}
              className="flex-1 flex flex-col items-center"
            >
              <p className="font-poster text-lg sm:text-2xl uppercase tracking-wide text-[#353334]">
                {discoverableProfiles.length > 0
                  ? 'START A 5-MINUTE ROOM OR JOIN BY CODE'
                  : 'ENTER A FRIEND CODE TO START A LIVE ROOM'}
              </p>

              {/* Purposeful Action Buttons */}
              {discoverableProfiles.length > 0 && (
                <div className="mt-5 grid w-full max-w-md grid-cols-1 gap-2.5 sm:flex sm:w-auto sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
                  <motion.button
                    type="button"
                    disabled={Boolean(launchingUid)}
                    whileHover={{ scale: 1.06, y: -2 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => void handleQuickBlindMatch()}
                    className="ink-btn w-full sm:w-auto justify-center min-h-[50px] px-7 py-2.5 rounded-[10px] font-poster text-lg uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <Shuffle className="w-4 h-4" />
                    {launchingUid ? 'OPENING...' : 'SURPRISE MATCH'}
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.06, y: -2 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={onNavigateDiscover}
                    className="white-btn w-full sm:w-auto justify-center min-h-[50px] px-6 py-2.5 rounded-[10px] font-poster text-lg uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    DISCOVER ({discoverableProfiles.length})
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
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
                  className="flex-1 min-h-[48px] px-4 py-2.5 rounded-[10px] bg-white border-2 border-[#353334] text-[#353334] text-sm font-bold uppercase tracking-wider tabular-timer placeholder:text-[#353334]/45 focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                />
                <motion.button
                  type="submit"
                  disabled={codeBusy || !inviteCode.trim()}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.93 }}
                  className="ink-btn w-full sm:w-auto justify-center min-h-[48px] px-6 py-2.5 rounded-[10px] font-poster text-base uppercase tracking-wider disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  {codeBusy ? 'JOINING...' : 'JOIN ROOM'}
                </motion.button>
              </form>

              <AnimatePresence>
                {codeFeedback && (
                  <motion.p
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-2.5 text-sm font-bold uppercase tracking-wide text-white"
                  >
                    {codeFeedback}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* Compact Inline Ready Members */}
              {discoverableProfiles.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {discoverableProfiles.slice(0, 4).map((member, idx) => {
                    const first = member.displayName.split(' ')[0];
                    return (
                      <motion.button
                        key={member.uid}
                        type="button"
                        disabled={launchingUid === member.uid}
                        initial={{ opacity: 0, y: 14, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ delay: 0.25 + idx * 0.06, type: 'spring', stiffness: 300, damping: 20 }}
                        whileHover={{ scale: 1.08, y: -2 }}
                        whileTap={{ scale: 0.93 }}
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
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </motion.div>

            <div className="hidden sm:flex items-center gap-4 lg:gap-6 shrink-0">
              <motion.span
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.24 }}
                className="font-poster text-2xl lg:text-3xl text-[#353334] tabular-timer"
              >
                00
              </motion.span>
              <WhiteStarburst className="w-18 h-18 lg:w-24 lg:h-24" reverse />
            </div>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 3. ACTIVE LIVE ROOM: ONE SINGLE POSTER-STYLED SPLIT STAGE (10000x ANIMATED)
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
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="pb-5 border-b-2 border-[#353334]/20 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-baseline gap-5 flex-wrap">
          <KineticPosterTitle
            text={`${firstName}, ${partnerProfile.age}`}
            className="font-poster text-4xl sm:text-5xl uppercase text-[#353334] leading-none"
          />
          <span
            className={`tabular-timer text-2xl sm:text-3xl font-bold text-white leading-none inline-block ${
              !isKept && secondsLeft <= 60 && secondsLeft > 0 ? 'anim-urgent-beat' : ''
            }`}
          >
            {isKept ? 'UNLOCKED' : formattedClock}
          </span>
          <motion.span
            key={effectiveClarity}
            initial={{ scale: 1.35 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 16 }}
            className="tabular-timer text-sm font-bold uppercase tracking-wider text-[#353334]"
          >
            {effectiveClarity}% CLEAR
          </motion.span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {rooms.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {rooms.slice(0, 4).map((room) => {
                const selected = room.id === activeRoom.id;
                return (
                  <motion.button
                    key={room.id}
                    type="button"
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => onSelectRoom(room.id)}
                    className={`min-h-[38px] px-3.5 py-1 rounded-[10px] text-xs font-bold uppercase tracking-wider whitespace-nowrap ${
                      selected ? 'ink-btn' : 'stamp-box'
                    }`}
                  >
                    {room.partnerName.split(' ')[0]}
                  </motion.button>
                );
              })}
            </div>
          )}

          {!isClosedPassed && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.06, rotate: dilemmaOpen ? 0 : -1.5 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setDilemmaOpen((prev) => !prev)}
              className={`min-h-[42px] px-5 py-2 rounded-[10px] font-poster text-sm sm:text-base uppercase tracking-wider whitespace-nowrap shrink-0 ${
                dilemmaOpen ? 'ink-btn' : 'white-btn'
              }`}
            >
              {dilemmaOpen ? 'CLOSE GAME' : 'PLAY GAME +20%'}
            </motion.button>
          )}

          {!isClosedPassed && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => void onCloseRoom()}
              className="stamp-box min-h-[42px] px-5 py-2 rounded-[10px] font-poster text-sm sm:text-base uppercase tracking-wider whitespace-nowrap shrink-0"
            >
              CLOSE ROOM
            </motion.button>
          )}
        </div>
      </motion.div>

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
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="pt-3 border-t-2 border-[#353334]/20"
            >
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                {partnerVouches[0].endorsementTag}
              </p>
              <p className="mt-1 text-sm italic font-medium text-[#353334] leading-relaxed">
                “{partnerVouches[0].note}” — {partnerVouches[0].authorName}
              </p>
            </motion.div>
          )}
        </div>

        {/* Right: Clean Open Chat + Animated Inline Game / Unlock */}
        <div className="lg:col-span-8 lg:pl-10 lg:border-l-2 lg:border-[#353334]/20 flex flex-col min-h-[520px]">
          <AnimatePresence>
            {dilemmaOpen && !isClosedPassed && (
              <motion.div
                key="dilemma-panel"
                initial={{ opacity: 0, scale: 0.92, y: -18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -14 }}
                transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                className="mb-5 p-5 rounded-[14px] bg-[#353334] text-white border-2 border-white shadow-xl"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#F67772]">
                      {nextDilemma.category} · +20% CLARITY
                    </p>
                    <h2 className="mt-1 font-poster text-2xl sm:text-3xl uppercase text-white leading-tight">
                      {nextDilemma.prompt}
                    </h2>
                  </div>
                  <motion.button
                    type="button"
                    whileHover={{ rotate: 90, scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setDilemmaOpen(false)}
                    aria-label="Close game"
                    className="w-9 h-9 rounded-[10px] border-2 border-white text-white hover:bg-white hover:text-[#353334] flex items-center justify-center shrink-0 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03, y: -3 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => void handlePickDilemmaOption('A')}
                    className="text-left min-h-[60px] p-4 rounded-[10px] bg-white text-[#353334] hover:bg-[#79A9F6] hover:text-white transition-colors"
                  >
                    <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                      CHOICE A
                    </span>
                    <p className="mt-0.5 text-sm font-bold">{nextDilemma.optionA}</p>
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03, y: -3 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => void handlePickDilemmaOption('B')}
                    className="text-left min-h-[60px] p-4 rounded-[10px] bg-white text-[#353334] hover:bg-[#79A9F6] hover:text-white transition-colors"
                  >
                    <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                      CHOICE B
                    </span>
                    <p className="mt-0.5 text-sm font-bold">{nextDilemma.optionB}</p>
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {isRevealReady && !isKept && !isClosedPassed && (
              <motion.div
                key="unlock-banner"
                initial={{ opacity: 0, scale: 0.9, y: -16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -10 }}
                transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                className="mb-5 p-4 rounded-[14px] bg-[#353334] text-white border-2 border-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl"
              >
                <p className="font-poster text-xl sm:text-2xl uppercase inline-flex items-center gap-2">
                  <motion.span
                    animate={{ rotate: [0, 18, -18, 0], scale: [1, 1.2, 1] }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                    className="inline-flex"
                  >
                    <Sparkles className="w-5 h-5 text-[#F67772]" />
                  </motion.span>
                  UNLOCK {firstName}’S PHOTO?
                </p>
                <div className="flex items-center gap-2.5 shrink-0">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => void onPassGracefully()}
                    className="stamp-box min-h-[42px] px-4 py-1.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap"
                  >
                    PASS
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => void onKeepSpark()}
                    className="white-btn inline-flex items-center gap-1.5 min-h-[42px] px-5 py-1.5 rounded-[10px] text-xs font-bold uppercase tracking-wider whitespace-nowrap"
                  >
                    <Heart className="w-4 h-4 text-[#F67772]" />
                    KEEP &amp; UNLOCK
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Open Messages Stream with Directional Spring Pops */}
          <div className="flex-1 overflow-y-auto pb-5 space-y-4 max-h-[430px]">
            {messages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="py-12 text-center"
              >
                <p className="font-poster text-xl uppercase text-[#353334]/75">
                  SAY HI TO {firstName} TO START CLEARING THE PHOTO.
                </p>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="mt-3 text-sm font-bold uppercase tracking-wider text-[#353334]/60"
                >
                  MESSAGES APPEAR HERE AS THE PHOTO CLEARS.
                </motion.p>
              </motion.div>
            ) : (
              <AnimatePresence initial={false}>
                {messages.map((msg) => {
                  if (msg.kind === 'system' || msg.kind === 'dilemma') {
                    return (
                      <motion.p
                        key={msg.id}
                        initial={{ opacity: 0, scale: 0.86, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ type: 'spring', stiffness: 340, damping: 22 }}
                        className="text-center py-1.5 text-xs font-bold uppercase tracking-wider text-white"
                      >
                        {msg.text}
                      </motion.p>
                    );
                  }

                  const isOwn = msg.authorUid === currentUid;

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, x: isOwn ? 32 : -32, scale: 0.92, y: isOwn ? 8 : -8 }}
                      animate={{ opacity: 1, x: 0, scale: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                      className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                    >
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider mb-1.5 px-1 ${
                          isOwn ? 'text-white/70' : 'text-[#353334]/80'
                        }`}
                      >
                        {isOwn ? 'You' : msg.senderName}
                      </span>
                      <div
                        className={`max-w-[84%] rounded-2xl px-4 py-3.5 text-base leading-relaxed shadow-sm ${
                          isOwn
                            ? 'bg-white text-[#353334] rounded-br-xs border border-white/40'
                            : 'bg-[#353334] text-white rounded-bl-xs border border-white/10'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Crisp Minimal Composer */}
          {!isClosedPassed ? (
            <div className="pt-4 border-t-2 border-[#353334]/20">
              {messages.length <= 2 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-3">
                  {CONVERSATION_PROMPTS.map((hook, idx) => (
                    <motion.button
                      key={hook}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.06 }}
                      whileHover={{ scale: 1.06, y: -2 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setDraft(hook)}
                      className="stamp-box min-h-[34px] text-xs font-bold uppercase tracking-wide px-3.5 py-1 whitespace-nowrap shrink-0"
                    >
                      {hook}
                    </motion.button>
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
                  className="flex-1 min-h-[48px] px-4 py-2.5 rounded-[10px] bg-white border-2 border-[#353334] text-base font-medium text-[#353334] placeholder:text-[#353334]/45 focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                />

                <motion.button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  whileHover={{ scale: 1.08, rotate: -6 }}
                  whileTap={{ scale: 0.88 }}
                  aria-label="Send message"
                  className="ink-btn w-12 h-12 rounded-[10px] flex items-center justify-center disabled:opacity-40 shrink-0"
                >
                  <Send className="w-5 h-5" />
                </motion.button>
              </form>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="pt-4 border-t-2 border-[#353334]/20 flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-sm font-bold uppercase tracking-wider text-[#353334]">
                  ROOM CLOSED.
                </p>
                <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-[#353334]/60">
                  {activeRoom.status === 'passed' ? 'No more messages in this room.' : 'This room has ended.'}
                </p>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  void onNavigateDiscover();
                }}
                className="ink-btn min-h-[46px] px-6 py-2.5 rounded-[10px] font-poster text-base uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap"
              >
                OPEN DISCOVER
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
