import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, LogOut, Mic, Square, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PublicProfile, VALIDATION_LIMITS } from '../types';
import { PosterRoseArch } from './PlayfulArtwork';
import { VoiceVibePlayer } from './VoiceVibePlayer';

interface ProfileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isSignedIn: boolean;
  userEmail: string | null;
  profile: PublicProfile | null;
  recordedAudioUrl: string | null;
  onRecordedAudioChange: (url: string | null) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (updates: {
    displayName: string;
    age: number;
    city: string;
    profession: string;
    bio: string;
    voicePromptTitle: string;
    voiceTranscript: string;
    interests: string[];
    isDiscoverable: boolean;
  }) => Promise<void>;
}

export function ProfileDrawer({
  isOpen,
  onClose,
  isSignedIn,
  userEmail,
  profile,
  recordedAudioUrl,
  onRecordedAudioChange,
  onSignIn,
  onSignOut,
  onSaveProfile,
}: ProfileDrawerProps) {
  const [displayName, setDisplayName] = useState('');
  const [age, setAge] = useState(25);
  const [city, setCity] = useState('');
  const [profession, setProfession] = useState('');
  const [bio, setBio] = useState('');
  const [voicePromptTitle, setVoicePromptTitle] = useState('');
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [interestsText, setInterestsText] = useState('');
  const [isDiscoverable, setIsDiscoverable] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setAge(profile.age);
    setCity(profile.city);
    setProfession(profile.profession);
    setBio(profile.bio);
    setVoicePromptTitle(profile.voicePromptTitle);
    setVoiceTranscript(profile.voiceTranscript);
    setInterestsText(profile.interests.join(', '));
    setIsDiscoverable(profile.isDiscoverable);
  }, [profile, isOpen]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    setMicError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Microphone recording is not available in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        onRecordedAudioChange(url);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSec(0);

      timerRef.current = window.setInterval(() => {
        setRecordSec((prev) => {
          if (prev >= 14) {
            stopRecording();
            return 15;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setMicError('Mic access was blocked—your written voice prompt will still play fine.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setSaving(true);
    try {
      const interests = interestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, VALIDATION_LIMITS.MAX_INTERESTS);

      await onSaveProfile({
        displayName,
        age,
        city,
        profession,
        bio,
        voicePromptTitle,
        voiceTranscript,
        interests,
        isDiscoverable,
      });
      setStatusMsg('PROFILE SAVED.');
    } catch {
      setStatusMsg('COULD NOT SAVE RIGHT NOW. TRY AGAIN.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="profile-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex justify-end bg-[#353334]/75 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Your LoveBirds Profile"
        >
          <motion.div
            key="profile-drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="w-full max-w-lg bg-[#F67772] text-[#353334] h-full overflow-y-auto border-l-2 border-[#353334] p-6 sm:p-8 flex flex-col"
          >
            <div className="flex items-center justify-between gap-4 pb-5 border-b-2 border-[#353334]/20">
              <div>
                <h2 className="font-poster text-3xl sm:text-4xl uppercase text-[#353334] leading-none">
                  {isSignedIn ? 'YOUR PROFILE' : 'SIGN IN'}
                </h2>
                {userEmail && (
                  <p className="text-xs font-bold uppercase tracking-wider text-white mt-1">
                    {userEmail}
                  </p>
                )}
              </div>
              <motion.button
                type="button"
                onClick={onClose}
                whileHover={{ rotate: 90, scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                aria-label="Close profile panel"
                className="ink-btn w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            {!isSignedIn ? (
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 260, damping: 22 }}
                className="py-8 flex-1 flex flex-col justify-center items-center text-center"
              >
                <PosterRoseArch className="w-52" />
                <h3 className="mt-5 font-poster text-4xl uppercase text-[#353334] leading-none">
                  JOIN LOVEBIRDS
                </h3>
                <p className="mt-3 text-sm sm:text-base font-bold uppercase tracking-wide text-[#353334]/85 leading-relaxed max-w-sm">
                  CREATE YOUR REAL PROFILE, RECORD A 15S VOICE INTRO, AND GET YOUR FRIEND CODE.
                </p>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => void onSignIn()}
                  className="mt-7 w-full max-w-xs ink-btn min-h-[52px] px-6 py-3 rounded-[10px] font-poster text-lg uppercase tracking-wider inline-flex items-center justify-center gap-2"
                >
                  CONTINUE WITH GOOGLE
                  <ArrowRight className="w-5 h-5" />
                </motion.button>
              </motion.div>
            ) : (
              <motion.form
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 }}
                onSubmit={handleSave}
                className="mt-6 space-y-5 flex-1"
              >
                <div className="grid grid-cols-3 gap-3.5">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#353334] mb-1.5">
                      Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={VALIDATION_LIMITS.DISPLAY_NAME_MAX}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full min-h-[44px] px-4 py-2 rounded-[10px] bg-white border-2 border-[#353334] text-sm font-medium text-[#353334] focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#353334] mb-1.5">
                      Age
                    </label>
                    <input
                      type="number"
                      min={18}
                      max={99}
                      value={age}
                      onChange={(e) => setAge(Number(e.target.value))}
                      className="w-full min-h-[44px] px-4 py-2 rounded-[10px] bg-white border-2 border-[#353334] text-sm font-bold tabular-timer text-[#353334] focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#353334] mb-1.5">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={VALIDATION_LIMITS.CITY_MAX}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full min-h-[44px] px-4 py-2 rounded-[10px] bg-white border-2 border-[#353334] text-sm font-medium text-[#353334] focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#353334] mb-1.5">
                      What you do
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={VALIDATION_LIMITS.PROFESSION_MAX}
                      value={profession}
                      onChange={(e) => setProfession(e.target.value)}
                      className="w-full min-h-[44px] px-4 py-2 rounded-[10px] bg-white border-2 border-[#353334] text-sm font-medium text-[#353334] focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#353334] mb-1.5">
                    About you
                  </label>
                  <textarea
                    rows={2}
                    maxLength={VALIDATION_LIMITS.BIO_MAX}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Write a short intro about yourself..."
                    className="w-full px-4 py-2.5 rounded-[10px] bg-white border-2 border-[#353334] text-sm font-medium text-[#353334] placeholder:text-[#353334]/45 focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#353334] mb-1.5">
                    Interests (up to 5, comma separated)
                  </label>
                  <input
                    type="text"
                    value={interestsText}
                    onChange={(e) => setInterestsText(e.target.value)}
                    placeholder="Coffee, Movies, Music, Cooking"
                    className="w-full min-h-[44px] px-4 py-2 rounded-[10px] bg-white border-2 border-[#353334] text-sm font-medium text-[#353334] placeholder:text-[#353334]/45 focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                  />
                </div>

                <div className="pt-4 border-t-2 border-[#353334]/20 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-white">
                      15-SECOND VOICE INTRO
                    </span>
                    <div className="relative">
                      {isRecording && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 rounded-[10px] border-2 border-white anim-pulse-ring pointer-events-none"
                        />
                      )}
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={isRecording ? stopRecording : () => void startRecording()}
                        className={`min-h-[40px] px-4 py-1.5 rounded-[10px] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap relative z-10 ${
                          isRecording ? 'ink-btn' : 'white-btn'
                        }`}
                      >
                        {isRecording ? (
                          <>
                            <Square className="w-3.5 h-3.5" />
                            STOP (0:{String(recordSec).padStart(2, '0')})
                          </>
                        ) : (
                          <>
                            <Mic className="w-3.5 h-3.5" />
                            {recordedAudioUrl ? 'RECORD AGAIN' : 'RECORD VOICE'}
                          </>
                        )}
                      </motion.button>
                    </div>
                  </div>

                  {micError && (
                    <p className="text-xs font-bold uppercase text-white">{micError}</p>
                  )}

                  <input
                    type="text"
                    maxLength={VALIDATION_LIMITS.VOICE_TITLE_MAX}
                    value={voicePromptTitle}
                    onChange={(e) => setVoicePromptTitle(e.target.value)}
                    placeholder="Prompt title (e.g. My ideal Sunday)"
                    className="w-full min-h-[44px] px-4 py-2 rounded-[10px] bg-white border-2 border-[#353334] text-sm font-medium text-[#353334] placeholder:text-[#353334]/45 focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                  />
                  <textarea
                    rows={2}
                    maxLength={VALIDATION_LIMITS.VOICE_TRANSCRIPT_MAX}
                    value={voiceTranscript}
                    onChange={(e) => setVoiceTranscript(e.target.value)}
                    placeholder="Write what you say in your clip..."
                    className="w-full px-4 py-2.5 rounded-[10px] bg-white border-2 border-[#353334] text-sm font-medium text-[#353334] placeholder:text-[#353334]/45 focus:outline-none focus:ring-2 focus:ring-white transition-shadow"
                  />

                  {(voiceTranscript || recordedAudioUrl) && (
                    <VoiceVibePlayer
                      clipId="profile_self_preview"
                      promptTitle={voicePromptTitle || 'Your Voice Clip'}
                      transcript={voiceTranscript}
                      recordedAudioUrl={recordedAudioUrl}
                      compact
                    />
                  )}
                </div>

                <label className="flex items-center justify-between gap-3 py-2 cursor-pointer">
                  <span className="text-sm font-bold uppercase tracking-wider text-[#353334]">
                    SHOW MY PROFILE IN DISCOVER
                  </span>
                  <input
                    type="checkbox"
                    checked={isDiscoverable}
                    onChange={(e) => setIsDiscoverable(e.target.checked)}
                    className="w-5 h-5 accent-[#353334]"
                  />
                </label>

                <AnimatePresence>
                  {statusMsg && (
                    <motion.p
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-sm font-bold uppercase tracking-wide text-white"
                    >
                      {statusMsg}
                    </motion.p>
                  )}
                </AnimatePresence>

                <div className="pt-4 flex items-center justify-between gap-3 border-t-2 border-[#353334]/20">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => void onSignOut()}
                    className="stamp-box min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    SIGN OUT
                  </motion.button>

                  <motion.button
                    type="submit"
                    disabled={saving}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    className="ink-btn min-h-[48px] px-6 py-2 rounded-[10px] font-poster text-base uppercase tracking-wider disabled:opacity-45"
                  >
                    {saving ? 'SAVING...' : 'SAVE CHANGES'}
                  </motion.button>
                </div>
              </motion.form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
