import { useEffect, useState } from 'react';
import { ArrowRight, Clock, Hourglass, MessageCircleHeart, Sparkles, X } from 'lucide-react';
import { PublicProfile, SparkItem } from '../types';
import { SparkClockCartoon } from './PlayfulArtwork';
import { VeiledPortrait } from './VeiledPortrait';

interface SparksViewProps {
  sparks: SparkItem[];
  profiles: PublicProfile[];
  currentUid: string | null;
  isSignedIn: boolean;
  onExtendSpark: (spark: SparkItem) => Promise<void>;
  onLetFade: (spark: SparkItem) => Promise<void>;
  onOpenBlindDateFromSpark: (spark: SparkItem) => Promise<void>;
  onNavigateDiscover: () => void;
  onPromptSignIn: () => void;
}

function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return '00:00:00';
  const totalSec = Math.floor(msRemaining / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(
    secs
  ).padStart(2, '0')}`;
}

export function SparksView({
  sparks,
  profiles,
  currentUid,
  isSignedIn,
  onExtendSpark,
  onLetFade,
  onOpenBlindDateFromSpark,
  onNavigateDiscover,
  onPromptSignIn,
}: SparksViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!isSignedIn) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 pb-28 md:pb-16 text-center">
        <SparkClockCartoon className="w-44 h-36 mx-auto" />
        <h1 className="mt-5 font-cartoon text-4xl sm:text-5xl font-bold text-white">
          Your 24-Hour Sparks
        </h1>
        <p className="mt-3 text-base sm:text-lg text-white/75 max-w-md mx-auto">
          Sign in with Google to send and receive real 24-hour sparks that expire unless you start a blind date.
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

  const activeSparks = sparks.filter(
    (s) => (s.status === 'active' && s.expiresAtMs > nowMs) || s.status === 'revealed'
  );
  const archivedSparks = sparks.filter(
    (s) => s.status === 'passed' || s.status === 'expired' || (s.status === 'active' && s.expiresAtMs <= nowMs)
  );

  const resolveOtherPerson = (spark: SparkItem) => {
    const otherUid =
      spark.participantIds.find((id) => id !== currentUid) || spark.targetId;
    const found = profiles.find((p) => p.uid === otherUid);
    return {
      name: found?.displayName || spark.targetName,
      city: found?.city || spark.targetCity,
      photoUrl: found?.photoUrl,
    };
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-white/12">
        <div className="flex items-center gap-5">
          <SparkClockCartoon className="w-24 h-20 sm:w-28 sm:h-24 shrink-0" />
          <div>
            <h1 className="font-cartoon text-4xl sm:text-5xl font-bold text-white leading-none">
              24-Hour Sparks
            </h1>
            <p className="mt-2 text-base text-white/70">
              Sparks expire in 24 hours unless you start a blind date or add +6 hours once.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm font-bold text-white/70 tabular-timer self-start md:self-auto">
          <span className="text-[#F9D45C]">{activeSparks.length} active</span>
          <span aria-hidden="true">·</span>
          <span>{archivedSparks.length} past</span>
        </div>
      </div>

      {activeSparks.length === 0 ? (
        <div className="py-14 text-center max-w-lg mx-auto">
          <SparkClockCartoon className="w-40 h-32 mx-auto" />
          <h2 className="mt-4 font-cartoon text-3xl sm:text-4xl font-bold text-[#FA664B]">
            No active sparks yet
          </h2>
          <p className="mt-3 text-base text-white/75">
            Browse real members in Discover and send a 24-hour Spark to start the clock.
          </p>
          <button
            type="button"
            onClick={onNavigateDiscover}
            className="mt-7 min-h-[48px] px-7 py-3 rounded-full bg-[#F9D45C] text-[#141416] cartoon-btn text-base font-bold inline-flex items-center gap-2 hover:bg-[#FFE07A]"
          >
            Go to Discover
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        /* Open Cardless Rows Separated by Crisp Hairlines */
        <div className="divide-y divide-white/12">
          {activeSparks.map((spark) => {
            const msRemaining = Math.max(0, spark.expiresAtMs - nowMs);
            const isRevealed = spark.status === 'revealed';
            const isUrgent = !isRevealed && msRemaining < 6 * 60 * 60 * 1000;
            const other = resolveOtherPerson(spark);

            return (
              <article
                key={spark.id}
                className="py-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                <div className="lg:col-span-5">
                  <VeiledPortrait
                    photoUrl={other.photoUrl}
                    name={other.name}
                    revealLevel={isRevealed ? 100 : spark.revealProgress}
                    aspectClassName="aspect-[4/3.4]"
                    overlayCaption={other.name}
                    overlaySubtext={other.city}
                  />
                </div>

                <div className="lg:col-span-7 flex flex-col gap-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-white/55">
                        {isRevealed ? 'Match status' : 'Time remaining'}
                      </p>
                      <div
                        className={`tabular-timer text-4xl sm:text-5xl font-bold leading-none mt-1.5 ${
                          isRevealed
                            ? 'text-[#C4D0C5]'
                            : isUrgent
                              ? 'text-[#FA664B]'
                              : 'text-[#F9D45C]'
                        }`}
                      >
                        {isRevealed ? 'Unlocked' : formatCountdown(msRemaining)}
                      </div>
                    </div>

                    <span className="text-sm font-bold tabular-timer text-[#B8E6FE] inline-flex items-center gap-1.5">
                      {isRevealed ? <Sparkles className="w-4 h-4" /> : <Hourglass className="w-4 h-4" />}
                      {isRevealed ? '100% clear' : `${spark.revealProgress}% clear`}
                    </span>
                  </div>

                  {isUrgent && !isRevealed && (
                    <p className="text-sm font-bold text-[#FA664B]">
                      Expiring soon — start a 5-minute date or add +6 hours before time runs out.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={busyId === spark.id}
                      onClick={async () => {
                        setBusyId(spark.id);
                        try {
                          await onOpenBlindDateFromSpark(spark);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-sm font-bold inline-flex items-center gap-2 hover:bg-[#FF7F68] whitespace-nowrap"
                    >
                      <MessageCircleHeart className="w-4 h-4" />
                      {isRevealed ? 'Open Chat' : 'Start 5-Min Blind Date'}
                    </button>

                    {!isRevealed && (
                      <>
                        <button
                          type="button"
                          disabled={spark.extendedOnce || busyId === spark.id}
                          onClick={async () => {
                            setBusyId(spark.id);
                            try {
                              await onExtendSpark(spark);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#F9D45C] text-[#141416] cartoon-btn text-sm font-bold hover:bg-[#FFE07A] disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Clock className="w-4 h-4" />
                          {spark.extendedOnce ? '+6h Added' : 'Add +6 Hours'}
                        </button>

                        <button
                          type="button"
                          disabled={busyId === spark.id}
                          onClick={async () => {
                            setBusyId(spark.id);
                            try {
                              await onLetFade(spark);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="min-h-[48px] px-4 py-2.5 rounded-full text-white/70 hover:text-white text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <X className="w-4 h-4" />
                          Pass
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {archivedSparks.length > 0 && (
        <div className="mt-12 pt-8 border-t border-white/12">
          <h2 className="font-cartoon text-2xl font-bold text-white mb-4">
            Past Sparks
          </h2>
          <div className="divide-y divide-white/10">
            {archivedSparks.map((spark) => {
              const other = resolveOtherPerson(spark);
              return (
                <div
                  key={spark.id}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div className="text-sm">
                    <span className="font-bold text-white">{other.name}</span>
                    <span className="mx-2 text-white/35" aria-hidden="true">·</span>
                    <span className="text-white/60">{other.city}</span>
                  </div>
                  <span className="text-xs font-bold text-white/60 whitespace-nowrap">
                    {spark.status === 'passed' ? 'Passed' : 'Expired'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
