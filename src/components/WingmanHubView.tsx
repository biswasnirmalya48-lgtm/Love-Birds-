import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, ShieldCheck, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PublicProfile, VALIDATION_LIMITS, WingmanVouchItem } from '../types';
import { KineticPosterTitle, WhiteStarburst } from './PlayfulArtwork';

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
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 md:pb-16">
      {/* Poster Top Band: WINGMAN + Animated White Stamp Code */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b-2 border-[#353334]/20">
        <div>
          <div className="flex items-center gap-3">
            <KineticPosterTitle
              text="WINGMAN"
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
            SHARE YOUR CODE SO REAL FRIENDS CAN VOUCH FOR YOU
          </motion.p>
        </div>

        <div className="shrink-0">
          {isSignedIn && myCode ? (
            <motion.button
              type="button"
              onClick={() => void handleCopyCode()}
              animate={copied ? { scale: [1, 1.09, 1], rotate: [0, -3, 3, 0] } : {}}
              whileHover={{ scale: 1.05, rotate: -1 }}
              whileTap={{ scale: 0.93 }}
              className="stamp-box px-6 py-3 text-left flex items-center gap-4"
            >
              <div>
                <span className="block text-[11px] font-bold italic uppercase tracking-wider opacity-90">
                  YOUR FRIEND CODE
                </span>
                <span className="block font-poster text-2xl sm:text-3xl tracking-wider tabular-timer leading-none mt-0.5">
                  {myCode}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'COPIED' : 'COPY'}
              </span>
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileHover={{ scale: 1.06, y: -2 }}
              whileTap={{ scale: 0.93 }}
              onClick={onPromptSignIn}
              className="ink-btn min-h-[50px] px-7 py-2.5 rounded-[10px] font-poster text-lg uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap"
            >
              SIGN IN FOR YOUR CODE
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          )}
        </div>
      </div>

      {/* Open 2-Column Poster Layout (Zero Cards) */}
      <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Write a Friend Note */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 24, delay: 0.08 }}
          className="lg:col-span-6"
        >
          <h2 className="font-poster text-3xl sm:text-4xl uppercase text-[#353334]">
            WRITE A FRIEND NOTE
          </h2>
          <p className="mt-1 text-sm font-bold italic uppercase tracking-wide text-[#353334]/80">
            ENTER THEIR LOVEBIRDS CODE TO ADD A VERIFIED VOUCH.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="wingman-code"
                  className="block text-xs font-bold uppercase tracking-wider text-[#353334] mb-1.5"
                >
                  Friend’s code
                </label>
                <input
                  id="wingman-code"
                  type="text"
                  value={wingmanCode}
                  onChange={(e) => setWingmanCode(e.target.value.toUpperCase())}
                  maxLength={20}
                  placeholder="ENTER CODE"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-white border-2 border-[#353334] text-[#353334] text-sm font-bold tabular-timer placeholder:text-[#353334]/45 focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                />
              </div>

              <div>
                <label
                  htmlFor="wingman-rel"
                  className="block text-xs font-bold uppercase tracking-wider text-[#353334] mb-1.5"
                >
                  How you know them
                </label>
                <input
                  id="wingman-rel"
                  type="text"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  maxLength={VALIDATION_LIMITS.VOUCH_RELATIONSHIP_MAX}
                  placeholder="e.g. College roommate"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-white border-2 border-[#353334] text-[#353334] text-sm font-medium placeholder:text-[#353334]/45 focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-[#353334] mb-2">
                Best quality
              </span>
              <div className="flex flex-wrap gap-2">
                {ENDORSEMENT_OPTIONS.map((tag) => (
                  <motion.button
                    key={tag}
                    type="button"
                    whileHover={{ scale: 1.07, y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setEndorsementTag(tag)}
                    className={`min-h-[40px] px-4 py-1.5 rounded-[10px] text-xs font-bold uppercase tracking-wider ${
                      endorsementTag === tag ? 'ink-btn' : 'stamp-box'
                    }`}
                  >
                    {tag}
                  </motion.button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="wingman-note"
                  className="block text-xs font-bold uppercase tracking-wider text-[#353334]"
                >
                  Short note
                </label>
                <span className="text-xs font-bold text-white tabular-timer">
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
                className="w-full px-4 py-3 rounded-[10px] bg-white border-2 border-[#353334] text-[#353334] text-sm font-medium placeholder:text-[#353334]/45 leading-relaxed focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
              />
            </div>

            <AnimatePresence>
              {feedback && (
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-sm font-bold uppercase tracking-wide text-white"
                >
                  {feedback.text}
                </motion.p>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              disabled={submitting}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.93 }}
              className="ink-btn min-h-[50px] px-7 py-2.5 rounded-[10px] font-poster text-lg uppercase tracking-wider disabled:opacity-45"
            >
              {submitting
                ? 'POSTING...'
                : isSignedIn
                  ? 'POST FRIEND NOTE'
                  : 'SIGN IN TO POST'}
            </motion.button>
          </form>
        </motion.div>

        {/* Right: Open Hairline-Divided Friend Notes with AnimatePresence */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 24, delay: 0.14 }}
          className="lg:col-span-6 lg:pl-10 lg:border-l-2 lg:border-[#353334]/20 space-y-10"
        >
          <div>
            <h2 className="font-poster text-2xl sm:text-3xl uppercase text-[#353334]">
              NOTES ON YOUR PROFILE ({receivedVouches.length})
            </h2>
            {receivedVouches.length === 0 ? (
              <p className="mt-2 text-sm font-bold italic uppercase tracking-wide text-[#353334]/75">
                NO NOTES YET. COPY YOUR CODE ABOVE TO RECEIVE ONE.
              </p>
            ) : (
              <div className="mt-4 divide-y-2 divide-[#353334]/15">
                <AnimatePresence>
                  {receivedVouches.map((vouch) => (
                    <motion.div
                      key={vouch.id}
                      layout
                      initial={{ opacity: 0, y: 16, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 40, scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                      className="py-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-white inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          {vouch.endorsementTag}
                        </span>
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.15, rotate: 8 }}
                          whileTap={{ scale: 0.88 }}
                          onClick={() => void onDeleteVouch(vouch.id)}
                          aria-label="Remove note"
                          className="w-8 h-8 rounded-[8px] text-[#353334] flex items-center justify-center hover:bg-[#353334] hover:text-white transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </motion.button>
                      </div>
                      <p className="mt-1.5 text-base font-medium italic text-[#353334] leading-relaxed">
                        “{vouch.note}”
                      </p>
                      <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[#353334]/75">
                        — {vouch.authorName} ({vouch.relationship})
                      </p>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          <div className="pt-8 border-t-2 border-[#353334]/20">
            <h2 className="font-poster text-2xl sm:text-3xl uppercase text-[#353334]">
              RECENT FRIEND NOTES
            </h2>
            {vouches.length === 0 ? (
              <p className="mt-2 text-sm font-bold italic uppercase tracking-wide text-[#353334]/75">
                NO FRIEND NOTES POSTED YET.
              </p>
            ) : (
              <div className="mt-4 divide-y-2 divide-[#353334]/15">
                <AnimatePresence>
                  {vouches.map((vouch) => {
                    const canDelete =
                      isSignedIn &&
                      (vouch.authorId === currentUid || vouch.targetUserId === currentUid);

                    return (
                      <motion.article
                        key={vouch.id}
                        layout
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 40, scale: 0.92 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                        className="py-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-white inline-flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4" />
                            {vouch.endorsementTag}
                          </span>
                          {canDelete && (
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.15, rotate: 8 }}
                              whileTap={{ scale: 0.88 }}
                              onClick={() => void onDeleteVouch(vouch.id)}
                              aria-label="Delete note"
                              className="w-8 h-8 rounded-[8px] text-[#353334] flex items-center justify-center hover:bg-[#353334] hover:text-white transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </motion.button>
                          )}
                        </div>
                        <p className="mt-1.5 text-base font-medium italic text-[#353334] leading-relaxed">
                          “{vouch.note}”
                        </p>
                        <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[#353334]/75">
                          FOR {resolveTargetName(vouch.targetUserId, vouch.targetWingmanCode)} · BY {vouch.authorName}
                        </p>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
