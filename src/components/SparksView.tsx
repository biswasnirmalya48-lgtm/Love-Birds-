import { useEffect, useState } from 'react';
import { ArrowRight, Clock, Hourglass, MessageCircleHeart, Sparkles, X } from 'lucide-react';
import { PublicProfile, SparkItem } from '../types';
import { PosterRoseArch, WhiteStarburst } from './PlayfulArtwork';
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
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[calc(100vh-144px)] flex flex-col items-center justify-center py-12 pb-28 text-center">
        <PosterRoseArch className="w-52 sm:w-64" />
        <div className="mt-4 flex items-center justify-center gap-4 sm:gap-7">
          <WhiteStarburst className="hidden sm:block w-14 h-14" />
          <h1 className="font-poster text-5xl sm:text-7xl uppercase text-[#353334] leading-none">
            24H SPARKS
          </h1>
          <WhiteStarburst className="hidden sm:block w-14 h-14" />
        </div>
        <p className="mt-3 text-base sm:text-lg font-bold uppercase tracking-wide text-[#353334] max-w-md">
          SIGN IN TO SEND REAL 24-HOUR SPARKS THAT EXPIRE UNLESS YOU TALK.
        </p>
        <button
          type="button"
          onClick={onPromptSignIn}
          className="mt-7 ink-btn min-h-[52px] px-8 py-3 rounded-[10px] font-poster text-lg uppercase tracking-wider inline-flex items-center gap-2"
        >
          SIGN IN WITH GOOGLE
          <ArrowRight className="w-5 h-5" />
        </button>
      </section>
    );
  }

  const activeSparks = sparks.filter(
    (s) => (s.status === 'active' && s.expiresAtMs > nowMs) || s.status === 'revealed'
  );
  const archivedSparks = sparks.filter(
    (s) =>
      s.status === 'passed' ||
      s.status === 'expired' ||
      (s.status === 'active' && s.expiresAtMs <= nowMs)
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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b-2 border-[#353334]/20">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-poster text-5xl sm:text-6xl uppercase text-[#353334] leading-none">
              24H SPARKS
            </h1>
            <WhiteStarburst className="w-10 h-10 sm:w-12 sm:h-12 shrink-0" />
          </div>
          <p className="mt-2 text-sm sm:text-base font-bold italic uppercase tracking-wide text-[#353334]/85">
            SPARKS FADE IN 24 HOURS UNLESS YOU START A BLIND DATE OR ADD +6H ONCE
          </p>
        </div>

        <div className="flex items-center gap-3 text-sm font-bold uppercase tracking-wider tabular-timer text-[#353334] self-start md:self-auto">
          <span className="text-white">{activeSparks.length} ACTIVE</span>
          <span aria-hidden="true">·</span>
          <span>{archivedSparks.length} PAST</span>
        </div>
      </div>

      {activeSparks.length === 0 ? (
        <div className="py-12 text-center max-w-lg mx-auto flex flex-col items-center">
          <PosterRoseArch className="w-52 sm:w-60" />
          <h2 className="mt-5 font-poster text-4xl sm:text-5xl uppercase text-[#353334] leading-none">
            NO ACTIVE SPARKS
          </h2>
          <p className="mt-3 text-base font-bold uppercase tracking-wide text-[#353334]/85">
            PICK A MEMBER IN DISCOVER TO START A 24-HOUR CLOCK.
          </p>
          <button
            type="button"
            onClick={onNavigateDiscover}
            className="mt-7 ink-btn min-h-[50px] px-7 py-2.5 rounded-[10px] font-poster text-lg uppercase tracking-wider inline-flex items-center gap-2"
          >
            OPEN DISCOVER
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      ) : (
        <div className="divide-y-2 divide-[#353334]/20">
          {activeSparks.map((spark) => {
            const msRemaining = Math.max(0, spark.expiresAtMs - nowMs);
            const isRevealed = spark.status === 'revealed';
            const isUrgent = !isRevealed && msRemaining < 6 * 60 * 60 * 1000;
            const other = resolveOtherPerson(spark);

            return (
              <article
                key={spark.id}
                className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                <div className="lg:col-span-5">
                  <VeiledPortrait
                    photoUrl={other.photoUrl}
                    name={other.name}
                    revealLevel={isRevealed ? 100 : spark.revealProgress}
                    aspectClassName="aspect-[4/4]"
                    overlayCaption={other.name}
                    overlaySubtext={other.city}
                  />
                </div>

                <div className="lg:col-span-7 flex flex-col gap-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-white">
                        {isRevealed ? 'MATCH STATUS' : 'TIME REMAINING'}
                      </p>
                      <div className="tabular-timer text-4xl sm:text-6xl font-bold leading-none mt-1.5 text-[#353334]">
                        {isRevealed ? 'UNLOCKED' : formatCountdown(msRemaining)}
                      </div>
                    </div>

                    <span className="text-sm font-bold uppercase tracking-wider tabular-timer text-white inline-flex items-center gap-1.5">
                      {isRevealed ? <Sparkles className="w-4 h-4" /> : <Hourglass className="w-4 h-4" />}
                      {isRevealed ? '100% CLEAR' : `${spark.revealProgress}% CLEAR`}
                    </span>
                  </div>

                  {isUrgent && !isRevealed && (
                    <p className="text-sm font-bold italic uppercase tracking-wide text-white">
                      EXPIRING SOON — START A BLIND DATE OR ADD +6 HOURS.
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
                      className="ink-btn min-h-[48px] px-6 py-2.5 rounded-[10px] font-poster text-base uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <MessageCircleHeart className="w-4 h-4" />
                      {isRevealed ? 'OPEN CHAT' : 'START 5-MIN DATE'}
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
                          className="white-btn min-h-[48px] px-5 py-2.5 rounded-[10px] font-poster text-base uppercase tracking-wider disabled:opacity-45 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Clock className="w-4 h-4" />
                          {spark.extendedOnce ? '+6H ADDED' : 'ADD +6H'}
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
                          className="stamp-box min-h-[48px] px-4 py-2.5 font-poster text-base uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <X className="w-4 h-4" />
                          PASS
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
        <div className="mt-12 pt-8 border-t-2 border-[#353334]/20">
          <h2 className="font-poster text-2xl sm:text-3xl uppercase text-[#353334] mb-4">
            PAST SPARKS
          </h2>
          <div className="divide-y-2 divide-[#353334]/15">
            {archivedSparks.map((spark) => {
              const other = resolveOtherPerson(spark);
              return (
                <div
                  key={spark.id}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div className="text-sm font-bold uppercase tracking-wide">
                    <span className="text-[#353334]">{other.name}</span>
                    <span className="mx-2 text-white" aria-hidden="true">·</span>
                    <span className="italic text-[#353334]/75">{other.city}</span>
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-white whitespace-nowrap">
                    {spark.status === 'passed' ? 'PASSED' : 'EXPIRED'}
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
