import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, LogOut, Mic, Square, X } from 'lucide-react';
import { PublicProfile, VALIDATION_LIMITS } from '../types';
import { LoveBirdsHeroCartoon } from './PlayfulArtwork';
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

  if (!isOpen) return null;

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
      setStatusMsg('Profile saved.');
    } catch {
      setStatusMsg('Could not save right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-label="Your LoveBirds Profile"
    >
      <div className="w-full max-w-lg bg-[#141416] text-white h-full overflow-y-auto border-l-2 border-white/15 p-6 sm:p-8 flex flex-col">
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/12">
          <div>
            <h2 className="font-cartoon text-3xl font-bold text-white">
              {isSignedIn ? 'Your Profile' : 'Sign In'}
            </h2>
            {userEmail && (
              <p className="text-xs text-white/60 mt-0.5">{userEmail}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile panel"
            className="w-10 h-10 rounded-full bg-white text-[#141416] cartoon-btn flex items-center justify-center hover:bg-[#F9D45C] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isSignedIn ? (
          <div className="py-10 flex-1 flex flex-col justify-center items-center text-center">
            <LoveBirdsHeroCartoon className="w-48 h-40" />
            <h3 className="mt-4 font-cartoon text-3xl font-bold text-[#F9D45C]">
              Join LoveBirds
            </h3>
            <p className="mt-3 text-base text-white/75 leading-relaxed max-w-sm">
              Sign in with Google to create your real profile, record a 15-second voice intro, and get your Friend Code.
            </p>
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="mt-7 w-full max-w-xs min-h-[50px] px-6 py-3 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-base font-bold inline-flex items-center justify-center gap-2 hover:bg-[#FF7F68]"
            >
              Continue with Google
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="mt-6 space-y-5 flex-1">
            <div className="grid grid-cols-3 gap-3.5">
              <div className="col-span-2">
                <label className="block text-xs font-bold uppercase text-white/70 mb-1.5">
                  Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={VALIDATION_LIMITS.DISPLAY_NAME_MAX}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-full bg-[#222226] border-2 border-white/15 text-sm text-white focus:outline-none focus:border-[#F9D45C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-white/70 mb-1.5">
                  Age
                </label>
                <input
                  type="number"
                  min={18}
                  max={99}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full min-h-[44px] px-4 py-2 rounded-full bg-[#222226] border-2 border-white/15 text-sm tabular-timer text-white focus:outline-none focus:border-[#F9D45C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold uppercase text-white/70 mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={VALIDATION_LIMITS.CITY_MAX}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-full bg-[#222226] border-2 border-white/15 text-sm text-white focus:outline-none focus:border-[#F9D45C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-white/70 mb-1.5">
                  What you do
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={VALIDATION_LIMITS.PROFESSION_MAX}
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-full bg-[#222226] border-2 border-white/15 text-sm text-white focus:outline-none focus:border-[#F9D45C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-white/70 mb-1.5">
                About you
              </label>
              <textarea
                rows={2}
                maxLength={VALIDATION_LIMITS.BIO_MAX}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Write a short intro about yourself..."
                className="w-full px-4 py-2.5 rounded-2xl bg-[#222226] border-2 border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#F9D45C]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-white/70 mb-1.5">
                Interests (up to 5, separated by commas)
              </label>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="Coffee, Movies, Music, Cooking"
                className="w-full min-h-[44px] px-4 py-2 rounded-full bg-[#222226] border-2 border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#F9D45C]"
              />
            </div>

            <div className="pt-4 border-t border-white/12 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-[#F9D45C]">
                  15-Second Voice Intro
                </span>
                <button
                  type="button"
                  onClick={isRecording ? stopRecording : () => void startRecording()}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold cartoon-btn inline-flex items-center gap-1.5 whitespace-nowrap ${
                    isRecording
                      ? 'bg-[#FA664B] text-[#141416]'
                      : 'bg-[#B8E6FE] text-[#141416]'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      Stop (0:{String(recordSec).padStart(2, '0')})
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      {recordedAudioUrl ? 'Record Again' : 'Record Voice'}
                    </>
                  )}
                </button>
              </div>

              {micError && <p className="text-xs text-[#F9D45C]">{micError}</p>}

              <input
                type="text"
                maxLength={VALIDATION_LIMITS.VOICE_TITLE_MAX}
                value={voicePromptTitle}
                onChange={(e) => setVoicePromptTitle(e.target.value)}
                placeholder="Prompt title (e.g. My ideal Sunday)"
                className="w-full min-h-[44px] px-4 py-2 rounded-full bg-[#222226] border-2 border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#F9D45C]"
              />
              <textarea
                rows={2}
                maxLength={VALIDATION_LIMITS.VOICE_TRANSCRIPT_MAX}
                value={voiceTranscript}
                onChange={(e) => setVoiceTranscript(e.target.value)}
                placeholder="Write what you say in your clip..."
                className="w-full px-4 py-2.5 rounded-2xl bg-[#222226] border-2 border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#F9D45C]"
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
              <span className="text-sm font-semibold text-white">
                Show my profile in Discover
              </span>
              <input
                type="checkbox"
                checked={isDiscoverable}
                onChange={(e) => setIsDiscoverable(e.target.checked)}
                className="w-5 h-5 accent-[#FA664B]"
              />
            </label>

            {statusMsg && (
              <p className="text-sm font-bold text-[#C4D0C5]">
                {statusMsg}
              </p>
            )}

            <div className="pt-4 flex items-center justify-between gap-3 border-t border-white/12">
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="min-h-[44px] px-4 py-2 rounded-full text-xs font-bold text-white/70 hover:text-white inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>

              <button
                type="submit"
                disabled={saving}
                className="min-h-[46px] px-6 py-2 rounded-full bg-[#FA664B] text-[#141416] cartoon-btn text-sm font-bold hover:bg-[#FF7F68] disabled:opacity-45"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
