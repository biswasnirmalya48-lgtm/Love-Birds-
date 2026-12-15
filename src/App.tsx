/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { SignIn, useClerk, useUser } from '@clerk/react';
import { Compass, Flame, MessageCircleHeart, ShieldCheck, UserRound } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  addBlindDateMessageDoc,
  closeBlindDateRoomDoc,
  createBlindDateRoomDoc,
  createSparkDoc,
  createWingmanVouchDoc,
  deleteWingmanVouchDoc,
  ensureUserDocuments,
  extendSparkOnce,
  lookupProfileByWingmanCode,
  subscribeDiscoverableProfiles,
  subscribePublicVouches,
  subscribeRoomMessages,
  subscribeUserBlindDates,
  subscribeUserSparks,
  updateBlindDateRoomDoc,
  updateSparkProgressOrStatus,
  updateUserPublicProfile,
} from './services/firestoreService';
import {
  AppTab,
  BlindDateMessageItem,
  BlindDateRoomItem,
  CompatibilityDilemma,
  PublicProfile,
  SparkItem,
  WingmanVouchItem,
} from './types';
import { BlindDateStudio } from './components/BlindDateStudio';
import { DiscoverView } from './components/DiscoverView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingPosterSparks, PlayfulLoveBirds } from './components/PlayfulArtwork';
import { ProfileDrawer } from './components/ProfileDrawer';
import { SparksView } from './components/SparksView';
import { WingmanHubView } from './components/WingmanHubView';
import { stopActiveVoiceClip } from './utils/voicePlayer';

function LoveBirdsWorkspace() {
  const [activeTab, setActiveTab] = useState<AppTab>('blind-date');
  const [authReady, setAuthReady] = useState(false);
  // Clerk is the only sign-in. The Clerk user id is also the data key.
  const {
    isLoaded: clerkLoaded,
    isSignedIn: clerkSignedIn,
    user: clerkUser,
  } = useUser();
  const { signOut: clerkSignOut } = useClerk();
  const [clerkPanelOpen, setClerkPanelOpen] = useState(false);
  const userEmail = clerkUser?.primaryEmailAddress?.emailAddress ?? null;
  const [userProfile, setUserProfile] = useState<PublicProfile | null>(null);
  const [liveProfiles, setLiveProfiles] = useState<PublicProfile[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Strictly real Firestore-synced collections
  const [liveSparks, setLiveSparks] = useState<SparkItem[]>([]);
  const [liveRooms, setLiveRooms] = useState<BlindDateRoomItem[]>([]);
  const [liveMessages, setLiveMessages] = useState<BlindDateMessageItem[]>([]);
  const [liveVouches, setLiveVouches] = useState<WingmanVouchItem[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3400);
  }, []);

  useEffect(() => {
    if (!clerkLoaded) return;
    let cancelled = false;

    if (!clerkUser) {
      setUserProfile(null);
      setLiveProfiles([]);
      setLiveSparks([]);
      setLiveRooms([]);
      setLiveMessages([]);
      setLiveVouches([]);
      setSelectedRoomId('');
      setAuthReady(true);
      return;
    }

    const prepare = async () => {
      try {
        const ensured = await ensureUserDocuments({
          uid: clerkUser.id,
          email: clerkUser.primaryEmailAddress?.emailAddress ?? null,
          displayName:
            clerkUser.fullName || clerkUser.username || 'LoveBirds Member',
          photoURL: clerkUser.imageUrl ?? null,
        });
        if (!cancelled) setUserProfile(ensured);
      } catch (err) {
        console.error('Failed initializing user profile:', err);
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    };

    void prepare();
    return () => {
      cancelled = true;
    };
  }, [clerkLoaded, clerkUser?.id]);

  useEffect(() => {
    if (clerkSignedIn) setClerkPanelOpen(false);
  }, [clerkSignedIn]);

  const uid = clerkUser?.id ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    const unsubProfiles = subscribeDiscoverableProfiles(uid, setLiveProfiles);
    const unsubSparks = subscribeUserSparks(uid, setLiveSparks);
    const unsubRooms = subscribeUserBlindDates(uid, setLiveRooms);
    const unsubVouches = subscribePublicVouches(setLiveVouches);
    return () => {
      unsubProfiles();
      unsubSparks();
      unsubRooms();
      unsubVouches();
    };
  }, [authReady, uid]);

  const activeRoom = useMemo(() => {
    if (liveRooms.length === 0) return null;
    const matched = liveRooms.find((r) => r.id === selectedRoomId);
    return matched || liveRooms[0];
  }, [liveRooms, selectedRoomId]);

  useEffect(() => {
    if (!authReady || !uid || !activeRoom) {
      setLiveMessages([]);
      return;
    }
    return subscribeRoomMessages(activeRoom.id, setLiveMessages);
  }, [authReady, uid, activeRoom?.id]);

  useEffect(() => {
    stopActiveVoiceClip();
  }, [activeTab]);

  const signedInCount = uid ? liveProfiles.length + 1 : 0;

  const peopleToShow = useMemo(() => {
    if (!uid) return [];
    if (signedInCount <= 1) return [];
    if (signedInCount === 2) return liveProfiles.slice(0, 1);
    if (signedInCount >= 3) return liveProfiles.slice(0, 2);
    return liveProfiles;
  }, [uid, liveProfiles, signedInCount]);

  const activePartnerProfile = useMemo((): PublicProfile | null => {
    if (!activeRoom || !uid) return null;
    const otherUid =
      activeRoom.participantIds.find((id) => id !== uid) || activeRoom.partnerId;
    const found = liveProfiles.find((p) => p.uid === otherUid);
    if (found) return found;
    return {
      uid: otherUid,
      displayName: activeRoom.partnerName,
      age: 25,
      city: 'LoveBirds Member',
      profession: 'Member',
      bio: '',
      voicePromptTitle: '',
      voiceTranscript: '',
      interests: [],
      portraitKey: 'member',
      wingmanCode: '',
      isDiscoverable: true,
    };
  }, [liveProfiles, activeRoom, uid]);

  const handleSignIn = async () => {
    setDrawerOpen(false);
    setClerkPanelOpen(true);
  };

  const handleSignOut = async () => {
    await clerkSignOut();
    setDrawerOpen(false);
    showToast('Signed out.');
  };

  const handleStartBlindDateWith = async (
    partner: PublicProfile,
    sparkId = ''
  ) => {
    stopActiveVoiceClip();
    if (!uid) {
      setDrawerOpen(true);
      return;
    }

    const existingLive = liveRooms.find(
      (r) => r.participantIds.includes(partner.uid) && r.status !== 'passed'
    );
    if (existingLive) {
      setSelectedRoomId(existingLive.id);
      setActiveTab('blind-date');
      return;
    }

    const created = await createBlindDateRoomDoc(uid, partner, sparkId);
    await addBlindDateMessageDoc(
      created.id,
      uid,
      'system',
      'LoveBirds',
      `5-minute blind date with ${partner.displayName.split(' ')[0]} started. Send messages or play a game to clear the photo.`,
      'system'
    );
    setSelectedRoomId(created.id);
    setActiveTab('blind-date');
    showToast(`Blind date started with ${partner.displayName.split(' ')[0]}.`);
  };

  const handleStartBlindDateByCode = async (
    code: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!uid || !userProfile) {
      return { ok: false, message: 'Sign in first to start a blind date.' };
    }
    const clean = code.trim().toUpperCase();
    if (clean === userProfile.wingmanCode) {
      return { ok: false, message: 'That is your own code—enter another member’s code.' };
    }
    const target = await lookupProfileByWingmanCode(clean);
    if (!target) {
      return { ok: false, message: `No member found with code ${clean}.` };
    }
    await handleStartBlindDateWith(target);
    return { ok: true, message: 'Room opened!' };
  };

  const handleSendMessage = async (text: string) => {
    if (!uid || !activeRoom) return;
    const senderName = userProfile?.displayName || 'Member';
    const nextReveal = Math.min(100, activeRoom.revealLevel + 12);
    const nextMsgCount = activeRoom.messageCount + 1;
    const nextStatus =
      activeRoom.status === 'kept'
        ? 'kept'
        : nextReveal >= 100
          ? 'reveal_ready'
          : activeRoom.status;

    await addBlindDateMessageDoc(
      activeRoom.id,
      uid,
      'user',
      senderName,
      text,
      'chat'
    );
    await updateBlindDateRoomDoc(activeRoom.id, {
      revealLevel: nextReveal,
      dilemmasCompleted: activeRoom.dilemmasCompleted,
      messageCount: nextMsgCount,
      status: nextStatus,
    });

    if (activeRoom.sparkId) {
      const matchedSpark = liveSparks.find((s) => s.id === activeRoom.sparkId);
      if (matchedSpark && matchedSpark.status === 'active') {
        await updateSparkProgressOrStatus(
          matchedSpark.id,
          Math.max(matchedSpark.revealProgress, nextReveal),
          'active'
        );
      }
    }

    if (nextReveal >= 100 && activeRoom.revealLevel < 100) {
      showToast('Photo reached 100% clarity — ready to unlock!');
    }
  };

  const handleCompleteDilemma = async (
    dilemma: CompatibilityDilemma,
    userPick: 'A' | 'B'
  ) => {
    if (!uid || !activeRoom) return;
    const senderName = userProfile?.displayName.split(' ')[0] || 'Member';
    const pickedText = userPick === 'A' ? dilemma.optionA : dilemma.optionB;
    const summaryText = `${senderName} answered "${dilemma.prompt}" → ${pickedText} (+20% clearer photo)`;

    const nextReveal = Math.min(100, activeRoom.revealLevel + 20);
    const nextDilemmas = activeRoom.dilemmasCompleted + 1;
    const nextStatus =
      activeRoom.status === 'kept'
        ? 'kept'
        : nextReveal >= 100
          ? 'reveal_ready'
          : activeRoom.status;

    await addBlindDateMessageDoc(
      activeRoom.id,
      uid,
      'system',
      'Quick Question',
      summaryText,
      'dilemma'
    );
    await updateBlindDateRoomDoc(activeRoom.id, {
      revealLevel: nextReveal,
      dilemmasCompleted: nextDilemmas,
      messageCount: activeRoom.messageCount + 1,
      status: nextStatus,
    });

    showToast(`Photo clarity reached ${nextReveal}%!`);
  };

  const handleKeepSpark = async () => {
    if (!uid || !activeRoom || !activePartnerProfile) return;
    await updateBlindDateRoomDoc(activeRoom.id, {
      revealLevel: 100,
      dilemmasCompleted: activeRoom.dilemmasCompleted,
      messageCount: activeRoom.messageCount,
      status: 'kept',
    });
    await addBlindDateMessageDoc(
      activeRoom.id,
      uid,
      'system',
      'LoveBirds',
      'Match kept — full photo unlocked permanently.',
      'system'
    );

    const linkedSpark =
      liveSparks.find((s) => s.id === activeRoom.sparkId) ||
      liveSparks.find(
        (s) =>
          s.participantIds.includes(activePartnerProfile.uid) &&
          s.status === 'active'
      );

    if (linkedSpark) {
      await updateSparkProgressOrStatus(linkedSpark.id, 100, 'revealed');
    } else if (liveProfiles.some((p) => p.uid === activePartnerProfile.uid)) {
      const created = await createSparkDoc(uid, activePartnerProfile);
      await updateSparkProgressOrStatus(created.id, 100, 'revealed');
    }

    showToast(`Full photo unlocked with ${activePartnerProfile.displayName.split(' ')[0]}!`);
  };

  const handleCloseRoom = async () => {
    if (!uid || !activeRoom) return;
    await closeBlindDateRoomDoc(activeRoom.id);
    showToast('Room closed.');
  };

  const handlePassGracefully = async () => {
    if (!uid || !activeRoom) return;
    await updateBlindDateRoomDoc(activeRoom.id, {
      revealLevel: activeRoom.revealLevel,
      dilemmasCompleted: activeRoom.dilemmasCompleted,
      messageCount: activeRoom.messageCount,
      status: 'passed',
    });
    showToast('Chat closed kindly.');
  };

  const handleSendSpark = async (target: PublicProfile) => {
    if (!uid) {
      setDrawerOpen(true);
      return;
    }
    await createSparkDoc(uid, target);
    showToast(`24-hour Spark sent to ${target.displayName.split(' ')[0]}.`);
  };

  const handleExtendSpark = async (spark: SparkItem) => {
    if (!uid) return;
    await extendSparkOnce(spark);
    showToast('Added +6 hours to this match.');
  };

  const handleLetSparkFade = async (spark: SparkItem) => {
    if (!uid) return;
    await updateSparkProgressOrStatus(spark.id, spark.revealProgress, 'passed');
    showToast('Match removed.');
  };

  const handleOpenBlindDateFromSpark = async (spark: SparkItem) => {
    if (!uid) return;
    const otherUid =
      spark.participantIds.find((id) => id !== uid) || spark.targetId;
    const found = liveProfiles.find((p) => p.uid === otherUid);
    if (!found) {
      showToast('This member is currently hidden from Discover.');
      return;
    }
    await handleStartBlindDateWith(found, spark.id);
  };

  const handleSubmitVouch = async (params: {
    wingmanCode: string;
    relationship: string;
    endorsementTag: string;
    note: string;
  }): Promise<{ ok: boolean; message: string }> => {
    if (!uid || !userProfile) {
      return { ok: false, message: 'Sign in with Google to post a friend note.' };
    }

    const code = params.wingmanCode.trim().toUpperCase();
    if (code === userProfile.wingmanCode) {
      return {
        ok: false,
        message: 'You cannot vouch for your own code—share it with a friend instead.',
      };
    }

    const liveTarget = await lookupProfileByWingmanCode(code);
    if (!liveTarget) {
      return {
        ok: false,
        message: `No member matched code ${code}. Double-check with your friend.`,
      };
    }

    await createWingmanVouchDoc({
      authorId: uid,
      authorName: userProfile.displayName,
      targetUserId: liveTarget.uid,
      targetWingmanCode: code,
      relationship: params.relationship,
      endorsementTag: params.endorsementTag,
      note: params.note,
    });

    showToast(`Friend note posted for ${liveTarget.displayName}!`);
    return {
      ok: true,
      message: `Friend note added to ${liveTarget.displayName}’s profile.`,
    };
  };

  const handleDeleteVouch = async (vouchId: string) => {
    await deleteWingmanVouchDoc(vouchId);
    showToast('Friend note deleted.');
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    age: number;
    city: string;
    profession: string;
    bio: string;
    voicePromptTitle: string;
    voiceTranscript: string;
    interests: string[];
    isDiscoverable: boolean;
  }) => {
    if (!uid || !userProfile) return;
    await updateUserPublicProfile(uid, updates);
    setUserProfile({ ...userProfile, ...updates });
    showToast('Profile saved.');
  };

  const activeSparkCount = liveSparks.filter(
    (s) => s.status === 'active' || s.status === 'revealed'
  ).length;

  const navItems: { id: AppTab; label: string; icon: typeof MessageCircleHeart }[] = [
    { id: 'blind-date', label: 'Blind Date', icon: MessageCircleHeart },
    { id: 'discover', label: 'Discover', icon: Compass },
    { id: 'sparks', label: 'Sparks', icon: Flame },
    { id: 'wingman', label: 'Wingman', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-[#F67772] text-[#353334] poster-grain flex flex-col overflow-x-hidden relative">
      <FloatingPosterSparks />
      <PlayfulLoveBirds />

      {/* Crisp Minimal Top Bar (3-Zone Contract on Coral Canvas) */}
      <motion.header
        initial={{ y: -32, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="sticky top-0 z-30 h-16 md:h-18 bg-[#F67772]/95 backdrop-blur-xs border-b-2 border-[#353334]/15"
      >
        <div className="max-w-6xl mx-auto h-full px-5 sm:px-6 lg:px-8 flex items-center justify-between gap-3 md:gap-6">
          {/* Zone 1: Chunky Hand-Lettered Wordmark */}
          <motion.button
            type="button"
            onClick={() => setActiveTab('blind-date')}
            whileHover={{ scale: 1.06, rotate: -1.5 }}
            whileTap={{ scale: 0.94 }}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span className="font-poster text-xl sm:text-3xl uppercase tracking-wide text-[#353334] leading-none">
              LOVEBIRDS
            </span>
          </motion.button>

          {/* Zone 2: Minimal Big Uppercase Navigation with Shared Glide Underline */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-8"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.94 }}
                  className={`relative py-2 text-sm font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-[#353334]/80 hover:text-[#353334]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'sparks' && activeSparkCount > 0 && (
                    <motion.span
                      key={activeSparkCount}
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 14 }}
                      className="tabular-timer text-xs font-bold px-1.5 py-0.5 rounded bg-[#353334] text-white"
                    >
                      {activeSparkCount}
                    </motion.span>
                  )}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[19px] h-[3px] bg-white rounded-full"
                    />
                  )}
                </motion.button>
              );
            })}
          </nav>

          {/* Zone 3: Crisp White Stamp Action Button */}
          <div className="flex items-center shrink-0">
            <motion.button
              type="button"
              onClick={() => setDrawerOpen(true)}
              whileHover={{ scale: 1.05, rotate: 1 }}
              whileTap={{ scale: 0.93 }}
              className="stamp-box min-h-[44px] px-3.5 sm:px-4 py-1.5 text-[11px] sm:text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <UserRound className="w-4 h-4" />
              <span className="max-w-[86px] sm:max-w-[120px] truncate">
                {userProfile ? userProfile.displayName.split(' ')[0] : 'Sign In'}
              </span>
            </motion.button>
          </div>
        </div>
      </motion.header>

      <main className="flex-1 relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          >
            {activeTab === 'blind-date' && (
              <BlindDateStudio
                activeRoom={activeRoom}
                partnerProfile={activePartnerProfile}
                currentUserProfile={userProfile}
                discoverableProfiles={peopleToShow}
                messages={liveMessages}
                rooms={liveRooms}
                vouches={liveVouches}
                currentUid={uid}
                isSignedIn={Boolean(uid)}
                onSelectRoom={setSelectedRoomId}
                onStartBlindDateWith={(p) => handleStartBlindDateWith(p)}
                onStartBlindDateByCode={handleStartBlindDateByCode}
                onSendMessage={handleSendMessage}
                onCompleteDilemma={handleCompleteDilemma}
                onKeepSpark={handleKeepSpark}
                onPassGracefully={handlePassGracefully}
                onCloseRoom={handleCloseRoom}
                onPromptSignIn={() => setDrawerOpen(true)}
                onNavigateDiscover={() => setActiveTab('discover')}
              />
            )}

            {activeTab === 'discover' && (
              <DiscoverView
                profiles={peopleToShow}
                sparks={liveSparks}
                vouches={liveVouches}
                isSignedIn={Boolean(uid)}
                onSendSpark={handleSendSpark}
                onStartBlindDate={(p) => handleStartBlindDateWith(p)}
                onPromptSignIn={() => setDrawerOpen(true)}
                onOpenProfile={() => setDrawerOpen(true)}
              />
            )}

            {activeTab === 'sparks' && (
              <SparksView
                sparks={liveSparks}
                profiles={liveProfiles}
                currentUid={uid}
                isSignedIn={Boolean(uid)}
                onExtendSpark={handleExtendSpark}
                onLetFade={handleLetSparkFade}
                onOpenBlindDateFromSpark={handleOpenBlindDateFromSpark}
                onNavigateDiscover={() => setActiveTab('discover')}
                onPromptSignIn={() => setDrawerOpen(true)}
              />
            )}

            {activeTab === 'wingman' && (
              <WingmanHubView
                currentUserProfile={userProfile}
                currentUid={uid}
                isSignedIn={Boolean(uid)}
                allProfiles={liveProfiles}
                vouches={liveVouches}
                onSubmitVouch={handleSubmitVouch}
                onDeleteVouch={handleDeleteVouch}
                onPromptSignIn={() => setDrawerOpen(true)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="hidden md:block relative z-10 border-t-2 border-[#353334]/15 py-5">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#353334]/80">
          <span className="font-poster text-base tracking-wide text-[#353334]">LOVEBIRDS</span>
          <span className="italic">5-MIN BLIND DATES · VOICE FIRST · 24H SPARKS · FRIEND VOUCHES</span>
        </div>
      </footer>

      {/* Crisp Charcoal Docked Mobile Navigation with Spring Active Indicator */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#353334] border-t-2 border-[#262425] grid grid-cols-4 items-stretch px-2 pb-[env(safe-area-inset-bottom)]"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              whileTap={{ scale: 0.88 }}
              className={`relative min-h-[64px] flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#F67772]' : 'text-white/70 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                  aria-hidden="true"
                  className="absolute top-0 left-4 right-4 h-[3px] rounded-full bg-[#F67772]"
                />
              )}
              <motion.span
                animate={active ? { y: -2, scale: 1.12 } : { y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 18 }}
              >
                <Icon className="w-5 h-5" />
              </motion.span>
              <span className="text-[11px] font-bold uppercase tracking-wide leading-none">
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </nav>

      <ProfileDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        isSignedIn={Boolean(uid)}
        userEmail={userEmail}
        profile={userProfile}
        recordedAudioUrl={recordedAudioUrl}
        onRecordedAudioChange={setRecordedAudioUrl}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onSaveProfile={handleSaveProfile}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 36, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 380, damping: 22 }}
            className="fixed bottom-24 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 max-w-sm sm:mx-0 mx-auto rounded-[10px] bg-[#353334] text-white border-2 border-white px-5 py-3 text-center text-xs sm:text-sm font-bold uppercase tracking-wide shadow-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {clerkPanelOpen && (
        <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 overflow-y-auto bg-[#353334]/95 px-4 py-8 pb-[calc(2rem+env(safe-area-inset-bottom))] backdrop-blur-sm">
          <div className="flex w-full max-w-md items-center justify-between gap-4">
            <span className="font-poster text-xl uppercase text-white">
              Sign in to LoveBirds
            </span>
            <button
              type="button"
              onClick={() => setClerkPanelOpen(false)}
              className="min-h-[44px] rounded-[10px] border-2 border-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10"
            >
              CLOSE
            </button>
          </div>
          <SignIn
            routing="hash"
            fallbackRedirectUrl="/"
            signUpFallbackRedirectUrl="/"
          />
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LoveBirdsWorkspace />
    </ErrorBoundary>
  );
}
