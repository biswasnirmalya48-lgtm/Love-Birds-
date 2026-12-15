import { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Flame, MessageCircleHeart, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { PublicProfile, SparkItem, WingmanVouchItem } from '../types';
import { KineticPosterTitle, PosterRoseArch, WhiteStarburst } from './PlayfulArtwork';
import { VeiledPortrait } from './VeiledPortrait';
import { VoiceVibePlayer } from './VoiceVibePlayer';

type DiscoverFilter = 'all' | 'voice' | 'vouched';

interface DiscoverViewProps {
  profiles: PublicProfile[];
  sparks: SparkItem[];
  vouches: WingmanVouchItem[];
  isSignedIn: boolean;
  onSendSpark: (profile: PublicProfile) => Promise<void>;
  onStartBlindDate: (profile: PublicProfile) => Promise<void>;
  onPromptSignIn: () => void;
  onOpenProfile: () => void;
}

export function DiscoverView({
  profiles,
  sparks,
  vouches,
  isSignedIn,
  onSendSpark,
  onStartBlindDate,
  onPromptSignIn,
  onOpenProfile,
}: DiscoverViewProps) {
  const [filter, setFilter] = useState<DiscoverFilter>('all');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const filteredProfiles = useMemo(() => {
    return profiles.filter((profile) => {
      const profileVouches = vouches.filter((v) => v.targetUserId === profile.uid);
      if (filter === 'voice') return Boolean(profile.voiceTranscript);
      if (filter === 'vouched') return profileVouches.length > 0;
      return true;
    });
  }, [profiles, vouches, filter]);

  const getSparkForProfile = (uid: string) =>
    sparks.find(
      (s) =>
        s.participantIds.includes(uid) &&
        (s.status === 'active' || s.status === 'revealed')
    );

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // ignore clipboard errors
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  if (!isSignedIn) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[calc(100vh-144px)] flex flex-col items-center justify-center py-12 pb-28 text-center">
        <PosterRoseArch className="w-52 sm:w-64" />
        <div className="mt-4 flex items-center justify-center gap-4 sm:gap-7">
          <WhiteStarburst className="hidden sm:block w-14 h-14" />
          <KineticPosterTitle
            text="DISCOVER"
            className="font-poster text-5xl sm:text-7xl uppercase text-[#353334] leading-none"
          />
          <WhiteStarburst className="hidden sm:block w-14 h-14" reverse />
        </div>
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-3 text-base sm:text-lg font-bold uppercase tracking-wide text-[#353334] max-w-md"
        >
          SIGN IN TO HEAR REAL VOICE INTROS AND START 5-MINUTE BLIND DATES.
        </motion.p>
        <motion.button
          type="button"
          whileHover={{ scale: 1.06, y: -2 }}
          whileTap={{ scale: 0.93 }}
          onClick={onPromptSignIn}
          className="mt-7 ink-btn min-h-[52px] px-8 py-3 rounded-[10px] font-poster text-lg uppercase tracking-wider inline-flex items-center gap-2"
        >
          CONTINUE TO SIGN IN
          <ArrowRight className="w-5 h-5" />
        </motion.button>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 md:pb-16">
      {/* Poster Header + Crisp Stamp Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b-2 border-[#353334]/20">
        <div>
          <div className="flex items-center gap-3">
            <KineticPosterTitle
              text="DISCOVER"
              className="font-poster text-5xl sm:text-6xl uppercase text-[#353334] leading-none"
            />
            <WhiteStarburst className="w-10 h-10 sm:w-12 sm:h-12 shrink-0" />
          </div>
          <motion.p
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.14 }}
            className="mt-2 text-sm sm:text-base font-bold italic uppercase tracking-wide text-[#353334]/85"
          >
            REAL MEMBERS ONLY · PHOTOS UNBLUR AS YOU TALK
          </motion.p>
        </div>

        <div
          role="group"
          aria-label="Filter people"
          className="grid w-full grid-cols-3 gap-2 md:w-auto md:inline-flex md:items-center md:gap-2 md:self-auto"
        >
          {(
            [
              { id: 'all', label: 'Everyone' },
              { id: 'voice', label: 'Has Voice' },
              { id: 'vouched', label: 'Vouched' },
            ] as { id: DiscoverFilter; label: string }[]
          ).map((item) => (
            <motion.button
              key={item.id}
              type="button"
              whileHover={{ scale: 1.06, y: -2 }}
              whileTap={{ scale: 0.93 }}
              onClick={() => setFilter(item.id)}
              className={`min-h-[44px] w-full md:w-auto px-3 sm:px-4 py-1.5 rounded-[10px] text-[11px] sm:text-sm font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${
                filter === item.id ? 'ink-btn' : 'stamp-box'
              }`}
            >
              {item.label}
            </motion.button>
          ))}
        </div>
      </div>

      {profiles.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="py-12 text-center max-w-lg mx-auto flex flex-col items-center"
        >
          <PosterRoseArch className="w-52 sm:w-60" />
          <KineticPosterTitle
            text="YOU’RE FIRST HERE"
            as="h2"
            className="mt-5 font-poster text-4xl sm:text-5xl uppercase text-[#353334] leading-none"
          />
          <p className="mt-3 text-base font-bold uppercase tracking-wide text-[#353334]/85 leading-relaxed">
            ZERO BOTS. INVITE A FRIEND SO REAL PROFILES APPEAR.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.06, y: -2 }}
              whileTap={{ scale: 0.93 }}
              onClick={() => void handleCopyInvite()}
              className="ink-btn min-h-[48px] px-6 py-2.5 rounded-[10px] font-poster text-base uppercase tracking-wider inline-flex items-center gap-2"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedLink ? 'LINK COPIED' : 'COPY INVITE LINK'}
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.06, y: -2 }}
              whileTap={{ scale: 0.93 }}
              onClick={onOpenProfile}
              className="white-btn min-h-[48px] px-6 py-2.5 rounded-[10px] font-poster text-base uppercase tracking-wider"
            >
              EDIT PROFILE
            </motion.button>
          </div>
        </motion.div>
      ) : filteredProfiles.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="py-16 text-center max-w-md mx-auto"
        >
          <p className="font-poster text-3xl sm:text-4xl uppercase text-[#353334]">
            NO MEMBERS MATCH
          </p>
          <p className="mt-2 text-sm font-bold italic uppercase text-[#353334]/80">
            SWITCH BACK TO EVERYONE TO VIEW ALL REAL MEMBERS.
          </p>
          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setFilter('all')}
            className="mt-6 ink-btn min-h-[46px] px-6 py-2.5 rounded-[10px] font-poster text-base uppercase tracking-wider"
          >
            SHOW EVERYONE
          </motion.button>
        </motion.div>
      ) : (
        /* Open Cardless Rows with Scroll-Triggered Spring Entrances */
        <div className="divide-y-2 divide-[#353334]/20">
          {filteredProfiles.map((profile, index) => {
            const existingSpark = getSparkForProfile(profile.uid);
            const revealPreview =
              existingSpark?.status === 'revealed'
                ? 100
                : existingSpark
                  ? Math.max(20, existingSpark.revealProgress)
                  : 14;

            const profileVouches = vouches.filter((v) => v.targetUserId === profile.uid);
            const topVouch = profileVouches[0];

            return (
              <motion.article
                key={profile.uid}
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  type: 'spring',
                  stiffness: 220,
                  damping: 22,
                  delay: Math.min(index * 0.06, 0.25),
                }}
                className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                <div className="lg:col-span-5">
                  <VeiledPortrait
                    photoUrl={profile.photoUrl}
                    name={profile.displayName}
                    revealLevel={revealPreview}
                    aspectClassName="aspect-[4/4.2]"
                    overlayCaption={`${profile.displayName.split(' ')[0]}, ${profile.age}`}
                    overlaySubtext={`${profile.profession} · ${profile.city}`}
                  />
                </div>

                <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                  <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                    <span>{profile.city}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {profileVouches.length} VOUCH{profileVouches.length === 1 ? '' : 'ES'}
                    </span>
                  </div>

                  {profile.bio && (
                    <p className="font-poster text-2xl sm:text-3xl text-[#353334] leading-snug">
                      {profile.bio}
                    </p>
                  )}

                  {profile.interests.length > 0 && (
                    <p className="text-sm font-bold italic uppercase tracking-wider text-[#353334]/85">
                      {profile.interests.join(' · ')}
                    </p>
                  )}

                  {profile.voiceTranscript && (
                    <div className="pt-2 border-t-2 border-[#353334]/15">
                      <VoiceVibePlayer
                        clipId={`discover_${profile.uid}`}
                        promptTitle={profile.voicePromptTitle || 'Voice intro'}
                        transcript={profile.voiceTranscript}
                        compact
                      />
                    </div>
                  )}

                  {topVouch && (
                    <div className="pt-3 border-t-2 border-[#353334]/15">
                      <p className="text-xs font-bold uppercase tracking-wider text-white inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        FRIEND VOUCH · {topVouch.endorsementTag}
                      </p>
                      <p className="mt-1 text-base italic font-medium text-[#353334] leading-relaxed">
                        “{topVouch.note}” — {topVouch.authorName}
                      </p>
                    </div>
                  )}

                  <div className="pt-3 flex flex-wrap items-center gap-3">
                    <motion.button
                      type="button"
                      disabled={busyUid === profile.uid}
                      whileHover={{ scale: 1.05, y: -2 }}
                      whileTap={{ scale: 0.93 }}
                      onClick={async () => {
                        setBusyUid(profile.uid);
                        try {
                          await onStartBlindDate(profile);
                        } finally {
                          setBusyUid(null);
                        }
                      }}
                      className="ink-btn min-h-[48px] px-6 py-2.5 rounded-[10px] font-poster text-base uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <MessageCircleHeart className="w-4 h-4" />
                      START 5-MIN DATE
                    </motion.button>

                    <motion.button
                      type="button"
                      disabled={Boolean(existingSpark) || busyUid === profile.uid}
                      whileHover={existingSpark ? undefined : { scale: 1.05, y: -2 }}
                      whileTap={existingSpark ? undefined : { scale: 0.93 }}
                      onClick={async () => {
                        setBusyUid(profile.uid);
                        try {
                          await onSendSpark(profile);
                        } finally {
                          setBusyUid(null);
                        }
                      }}
                      className={`min-h-[48px] px-5 py-2.5 rounded-[10px] font-poster text-base uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap ${
                        existingSpark
                          ? 'stamp-box opacity-60 cursor-default'
                          : 'white-btn'
                      }`}
                    >
                      <Flame className="w-4 h-4 text-[#F67772]" />
                      {existingSpark ? '24H SPARK SENT' : 'SEND 24H SPARK'}
                    </motion.button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
