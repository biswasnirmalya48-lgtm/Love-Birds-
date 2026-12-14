import { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Flame, MessageCircleHeart, ShieldCheck } from 'lucide-react';
import { PublicProfile, SparkItem, WingmanVouchItem } from '../types';
import { DiscoverVoiceCartoon } from './PlayfulArtwork';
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
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 pb-28 md:pb-16 text-center">
        <DiscoverVoiceCartoon className="w-44 h-36 mx-auto" />
        <h1 className="mt-5 font-cartoon text-4xl sm:text-5xl font-bold text-white">
          Listen first, then match
        </h1>
        <p className="mt-3 text-base sm:text-lg text-white/75 max-w-md mx-auto">
          Sign in with Google to browse real LoveBirds members, hear voice intros, and start 5-minute blind dates.
        </p>
        <button
          type="button"
          onClick={onPromptSignIn}
          className="mt-7 min-h-[50px] px-7 py-3 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-base font-bold inline-flex items-center gap-2 hover:bg-[#FF7F68]"
        >
          Sign In with Google
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 md:pb-16">
      {/* Open Cartoon Header (No Cards) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-white/12">
        <div className="flex items-center gap-5">
          <DiscoverVoiceCartoon className="w-24 h-20 sm:w-28 sm:h-24 shrink-0" />
          <div>
            <h1 className="font-cartoon text-4xl sm:text-5xl font-bold text-white leading-none">
              Discover
            </h1>
            <p className="mt-2 text-base text-white/70">
              Real LoveBirds members. Photos stay blurred until you chat.
            </p>
          </div>
        </div>

        {/* Clean Segmented Filter */}
        <div
          role="group"
          aria-label="Filter people"
          className="inline-flex items-center gap-2 self-start md:self-auto"
        >
          {(
            [
              { id: 'all', label: 'Everyone' },
              { id: 'voice', label: 'Has Voice' },
              { id: 'vouched', label: 'Vouched' },
            ] as { id: DiscoverFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                filter === item.id
                  ? 'bg-[#F9D45C] text-[#141416] cartoon-btn'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {profiles.length === 0 ? (
        <div className="py-14 text-center max-w-lg mx-auto">
          <DiscoverVoiceCartoon className="w-40 h-32 mx-auto" />
          <h2 className="mt-4 font-cartoon text-3xl sm:text-4xl font-bold text-[#F9D45C]">
            You’re the first one here
          </h2>
          <p className="mt-3 text-base text-white/75 leading-relaxed">
            LoveBirds uses zero fake profiles. Share the app link with friends or another account so real members appear live.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              className="min-h-[48px] px-6 py-3 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-sm font-bold inline-flex items-center gap-2 hover:bg-[#FF7F68]"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedLink ? 'Link Copied' : 'Copy Invite Link'}
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              className="min-h-[48px] px-6 py-3 rounded-full bg-[#B8E6FE] text-[#141416] cartoon-btn text-sm font-bold hover:bg-white"
            >
              Edit Profile
            </button>
          </div>
        </div>
      ) : filteredProfiles.length === 0 ? (
        <div className="py-14 text-center max-w-md mx-auto">
          <p className="font-cartoon text-3xl font-bold text-white">
            No members match this filter
          </p>
          <p className="mt-2 text-base text-white/70">
            Switch back to Everyone to see all real members.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-6 min-h-[46px] px-6 py-2.5 rounded-full bg-[#F9D45C] text-[#141416] cartoon-btn text-sm font-bold"
          >
            Show Everyone
          </button>
        </div>
      ) : (
        /* Open Cardless Editorial Rows Separated by Crisp Dividers */
        <div className="divide-y divide-white/12">
          {filteredProfiles.map((profile) => {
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
              <article
                key={profile.uid}
                className="py-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                <div className="lg:col-span-5">
                  <VeiledPortrait
                    photoUrl={profile.photoUrl}
                    name={profile.displayName}
                    revealLevel={revealPreview}
                    aspectClassName="aspect-[4/3.6]"
                    overlayCaption={`${profile.displayName.split(' ')[0]}, ${profile.age}`}
                    overlaySubtext={`${profile.profession} · ${profile.city}`}
                  />
                </div>

                <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                  <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-sm font-semibold text-[#C4D0C5]">
                    <span>{profile.city}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {profileVouches.length} friend vouch{profileVouches.length === 1 ? '' : 'es'}
                    </span>
                  </div>

                  {profile.bio && (
                    <p className="text-lg font-medium text-white leading-relaxed">
                      {profile.bio}
                    </p>
                  )}

                  {profile.interests.length > 0 && (
                    <p className="text-sm font-semibold text-[#B8E6FE]">
                      {profile.interests.join(' · ')}
                    </p>
                  )}

                  {profile.voiceTranscript && (
                    <div className="pt-2 border-t border-white/10">
                      <VoiceVibePlayer
                        clipId={`discover_${profile.uid}`}
                        promptTitle={profile.voicePromptTitle || 'Voice intro'}
                        transcript={profile.voiceTranscript}
                        compact
                      />
                    </div>
                  )}

                  {topVouch && (
                    <div className="pt-3 border-t border-white/10">
                      <p className="text-xs font-bold text-[#F9D45C] inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        Friend vouch · {topVouch.endorsementTag}
                      </p>
                      <p className="mt-1 text-sm text-white/85 leading-relaxed">
                        “{topVouch.note}” — {topVouch.authorName}
                      </p>
                    </div>
                  )}

                  <div className="pt-3 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={busyUid === profile.uid}
                      onClick={async () => {
                        setBusyUid(profile.uid);
                        try {
                          await onStartBlindDate(profile);
                        } finally {
                          setBusyUid(null);
                        }
                      }}
                      className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-sm font-bold inline-flex items-center gap-2 hover:bg-[#FF7F68] whitespace-nowrap"
                    >
                      <MessageCircleHeart className="w-4 h-4" />
                      Start 5-Min Blind Date
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(existingSpark) || busyUid === profile.uid}
                      onClick={async () => {
                        setBusyUid(profile.uid);
                        try {
                          await onSendSpark(profile);
                        } finally {
                          setBusyUid(null);
                        }
                      }}
                      className={`min-h-[48px] px-5 py-2.5 rounded-full text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap ${
                        existingSpark
                          ? 'bg-[#222226] text-white/50 cursor-default'
                          : 'bg-[#F9D45C] text-[#141416] cartoon-btn hover:bg-[#FFE07A]'
                      }`}
                    >
                      <Flame className="w-4 h-4" />
                      {existingSpark ? '24h Spark Sent' : 'Send 24h Spark'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
