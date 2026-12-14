import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, ShieldCheck, Trash2, Users } from 'lucide-react';
import { PublicProfile, VALIDATION_LIMITS, WingmanVouchItem } from '../types';
import { WingmanFriendsCartoon } from './PlayfulArtwork';

const ENDORSEMENT_OPTIONS = [
  'Always shows up',
  'Great listener',
  'Zero drama',
  'Remembers details',
  'Great host',
  'Fun to talk to',
];

interface WingmanHubViewProps {
  currentUserProfile: PublicProfile | null;
  currentUid: string | null;
  isSignedIn: boolean;
  allProfiles: PublicProfile[];
  vouches: WingmanVouchItem[];
  onSubmitVouch: (params: {
    wingmanCode: string;
    relationship: string;
    endorsementTag: string;
    note: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onDeleteVouch: (vouchId: string) => Promise<void>;
  onPromptSignIn: () => void;
}

export function WingmanHubView({
  currentUserProfile,
  currentUid,
  isSignedIn,
  allProfiles,
  vouches,
  onSubmitVouch,
  onDeleteVouch,
  onPromptSignIn,
}: WingmanHubViewProps) {
  const [copied, setCopied] = useState(false);
  const [wingmanCode, setWingmanCode] = useState('');
  const [relationship, setRelationship] = useState('');
  const [endorsementTag, setEndorsementTag] = useState(ENDORSEMENT_OPTIONS[0]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const myCode = currentUserProfile?.wingmanCode || '';

  const receivedVouches = useMemo(() => {
    if (!currentUserProfile) return [];
    return vouches.filter((v) => v.targetUserId === currentUserProfile.uid);
  }, [vouches, currentUserProfile]);

  const handleCopyCode = async () => {
    if (!myCode) return;
    try {
      await navigator.clipboard.writeText(myCode);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!isSignedIn) {
      onPromptSignIn();
      return;
    }

    const cleanCode = wingmanCode.trim().toUpperCase();
    const cleanRel = relationship.trim();
    const cleanNote = note.trim();

    if (!VALIDATION_LIMITS.WINGMAN_CODE_REGEX.test(cleanCode) || cleanCode.length < 6) {
      setFeedback({
        type: 'error',
        text: 'Enter your friend’s exact LoveBirds code.',
      });
      return;
    }
    if (cleanRel.length < VALIDATION_LIMITS.VOUCH_RELATIONSHIP_MIN) {
      setFeedback({ type: 'error', text: 'Tell us how you know your friend.' });
      return;
    }
    if (cleanNote.length < VALIDATION_LIMITS.VOUCH_NOTE_MIN) {
      setFeedback({
        type: 'error',
        text: 'Write at least 10 characters so their dates get a real impression.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmitVouch({
        wingmanCode: cleanCode,
        relationship: cleanRel,
        endorsementTag,
        note: cleanNote,
      });
      if (result.ok) {
        setFeedback({ type: 'success', text: result.message });
        setWingmanCode('');
        setRelationship('');
        setNote('');
      } else {
        setFeedback({ type: 'error', text: result.message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resolveTargetName = (targetUid: string, code: string) => {
    const found = allProfiles.find(
      (p) => p.uid === targetUid || p.wingmanCode === code
    );
    if (found) return found.displayName;
    if (currentUserProfile && currentUserProfile.uid === targetUid) {
      return currentUserProfile.displayName;
    }
    return code;
  };

  return (
    <div className="pb-28 md:pb-16">
      {/* Full-Bleed Butter-Yellow Friend Code Band (No Card Box) */}
      <section className="w-full bg-[#F9D45C] text-[#141416] border-b-2 border-[#141416]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="flex items-center gap-5">
            <WingmanFriendsCartoon className="w-28 h-22 sm:w-36 sm:h-28 shrink-0" />
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#141416]/75">
                <Users className="w-4 h-4" />
                Friend Wingman
              </p>
              <h1 className="mt-1 font-cartoon text-4xl sm:text-5xl font-bold leading-none text-[#141416]">
                Real Friends Vouch for You
              </h1>
              <p className="mt-2 text-base font-medium text-[#141416]/80 max-w-lg">
                Text your Friend Code to people who know you well. Their notes appear on your Discover profile.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {isSignedIn && myCode ? (
              <div className="flex items-center gap-3">
                <span className="tabular-timer text-3xl sm:text-4xl font-bold tracking-wider text-[#141416]">
                  {myCode}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#141416] text-white cartoon-btn-light-edge text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap"
                >
                  {copied ? <Check className="w-4 h-4 text-[#F9D45C]" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied' : 'Copy Code'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onPromptSignIn}
                className="min-h-[48px] px-6 py-3 rounded-full bg-[#141416] text-white cartoon-btn-light-edge text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap"
              >
                Sign In to Get Your Code
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Open 2-Column Split Directly on Dark Canvas (Zero Cards) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Write a Friend Note Form */}
        <div className="lg:col-span-6">
          <h2 className="font-cartoon text-3xl font-bold text-white">
            Write a Friend Note
          </h2>
          <p className="mt-1.5 text-sm text-white/70">
            Enter your friend’s LoveBirds code to add a real vouch to their profile.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="wingman-code"
                  className="block text-xs font-bold uppercase text-white/70 mb-1.5"
                >
                  Friend’s code
                </label>
                <input
                  id="wingman-code"
                  type="text"
                  value={wingmanCode}
                  onChange={(e) => setWingmanCode(e.target.value.toUpperCase())}
                  maxLength={20}
                  placeholder="Enter code"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-full bg-[#222226] border-2 border-white/15 text-white text-sm font-bold tabular-timer placeholder:text-white/40 focus:outline-none focus:border-[#F9D45C]"
                />
              </div>

              <div>
                <label
                  htmlFor="wingman-rel"
                  className="block text-xs font-bold uppercase text-white/70 mb-1.5"
                >
                  How do you know them?
                </label>
                <input
                  id="wingman-rel"
                  type="text"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  maxLength={VALIDATION_LIMITS.VOUCH_RELATIONSHIP_MAX}
                  placeholder="e.g. College roommate"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-full bg-[#222226] border-2 border-white/15 text-white text-sm placeholder:text-white/40 focus:outline-none focus:border-[#F9D45C]"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold uppercase text-white/70 mb-2">
                Pick what they’re best at
              </span>
              <div className="flex flex-wrap gap-2">
                {ENDORSEMENT_OPTIONS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setEndorsementTag(tag)}
                    className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                      endorsementTag === tag
                        ? 'bg-[#B8E6FE] text-[#141416] cartoon-btn'
                        : 'bg-[#222226] text-white/80 hover:text-white'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="wingman-note"
                  className="block text-xs font-bold uppercase text-white/70"
                >
                  Short note
                </label>
                <span className="text-xs text-white/50 tabular-timer">
                  {note.length}/{VALIDATION_LIMITS.VOUCH_NOTE_MAX}
                </span>
              </div>
              <textarea
                id="wingman-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={VALIDATION_LIMITS.VOUCH_NOTE_MAX}
                placeholder="Share one real thing that makes them great to date..."
                className="w-full px-4 py-3 rounded-2xl bg-[#222226] border-2 border-white/15 text-white text-sm placeholder:text-white/40 leading-relaxed focus:outline-none focus:border-[#F9D45C]"
              />
            </div>

            {feedback && (
              <p
                className={`text-sm font-bold ${
                  feedback.type === 'success' ? 'text-[#C4D0C5]' : 'text-[#FA664B]'
                }`}
              >
                {feedback.text}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] px-7 py-2.5 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-sm font-bold hover:bg-[#FF7F68] disabled:opacity-45"
            >
              {submitting
                ? 'Posting...'
                : isSignedIn
                  ? 'Post Friend Note'
                  : 'Sign In to Post Note'}
            </button>
          </form>
        </div>

        {/* Right: Open Notes Feed Separated by Hairline Dividers */}
        <div className="lg:col-span-6 lg:pl-10 lg:border-l lg:border-white/12 space-y-10">
          <div>
            <h2 className="font-cartoon text-2xl font-bold text-[#F9D45C]">
              Notes on your profile ({receivedVouches.length})
            </h2>
            {receivedVouches.length === 0 ? (
              <p className="mt-2 text-sm text-white/65">
                No friend notes yet. Share your code above to receive your first one.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-white/12">
                {receivedVouches.map((vouch) => (
                  <div key={vouch.id} className="py-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#B8E6FE] inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" />
                        {vouch.endorsementTag}
                      </span>
                      <button
                        type="button"
                        onClick={() => void onDeleteVouch(vouch.id)}
                        aria-label="Remove note"
                        className="w-8 h-8 rounded-full text-white/55 flex items-center justify-center hover:text-[#FA664B]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="mt-1.5 text-base text-white leading-relaxed">
                      “{vouch.note}”
                    </p>
                    <p className="mt-1 text-xs text-white/60">
                      — {vouch.authorName} ({vouch.relationship})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-8 border-t border-white/12">
            <h2 className="font-cartoon text-2xl font-bold text-white">
              Recent friend notes
            </h2>
            {vouches.length === 0 ? (
              <p className="mt-2 text-sm text-white/65">
                No friend notes posted yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-white/12">
                {vouches.map((vouch) => {
                  const canDelete =
                    isSignedIn &&
                    (vouch.authorId === currentUid || vouch.targetUserId === currentUid);

                  return (
                    <article key={vouch.id} className="py-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#F9D45C] inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          {vouch.endorsementTag}
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void onDeleteVouch(vouch.id)}
                            aria-label="Delete note"
                            className="w-8 h-8 rounded-full text-white/55 flex items-center justify-center hover:text-[#FA664B]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1.5 text-base text-white/95 leading-relaxed">
                        “{vouch.note}”
                      </p>
                      <p className="mt-1 text-xs text-white/60">
                        For {resolveTargetName(vouch.targetUserId, vouch.targetWingmanCode)} · By {vouch.authorName}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
