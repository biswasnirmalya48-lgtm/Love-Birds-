import { useEffect, useState } from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';
import { playVoiceVibeClip, stopActiveVoiceClip } from '../utils/voicePlayer';

interface VoiceVibePlayerProps {
  clipId: string;
  promptTitle: string;
  transcript: string;
  durationSec?: number;
  toneHz?: number;
  pitch?: number;
  rate?: number;
  recordedAudioUrl?: string | null;
  compact?: boolean;
  variant?: 'dark' | 'light';
}

const WAVEFORM_BARS = [
  34, 58, 82, 46, 72, 95, 60, 42, 86, 74, 52, 90, 64, 48, 78, 56, 88, 44, 68, 40,
];

export function VoiceVibePlayer({
  clipId,
  promptTitle,
  transcript,
  durationSec = 13,
  toneHz = 261.63,
  pitch = 1.0,
  rate = 0.96,
  recordedAudioUrl,
  compact = false,
  variant = 'dark',
}: VoiceVibePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showTranscript, setShowTranscript] = useState(!compact);

  useEffect(() => {
    return () => {
      if (isPlaying) {
        stopActiveVoiceClip();
      }
    };
  }, [isPlaying]);

  const togglePlay = () => {
    if (isPlaying) {
      stopActiveVoiceClip();
      setIsPlaying(false);
      setProgress(0);
      return;
    }

    setIsPlaying(true);
    playVoiceVibeClip({
      id: clipId,
      transcript,
      durationSec,
      toneHz,
      pitch,
      rate,
      recordedAudioUrl,
      onProgress: (pct) => setProgress(pct),
      onEnd: () => {
        setIsPlaying(false);
        setProgress(0);
      },
    });
  };

  const remainingSec = Math.max(0, Math.ceil(durationSec * (1 - progress)));
  const isLight = variant === 'light';

  return (
    <div className="py-2">
      <div className="flex items-center justify-between gap-3 text-sm mb-2.5">
        <span
          className={`inline-flex items-center gap-2 font-semibold truncate ${
            isLight ? 'text-[#141416]' : 'text-white'
          }`}
        >
          <Volume2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-[#141416]' : 'text-[#F9D45C]'}`} />
          <span className="truncate">{promptTitle || 'Voice intro'}</span>
        </span>
        <span
          className={`tabular-timer text-xs font-bold shrink-0 ${
            isLight ? 'text-[#141416]/75' : 'text-[#B8E6FE]'
          }`}
        >
          0:{String(remainingSec).padStart(2, '0')}
        </span>
      </div>

      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause voice clip' : 'Play voice clip'}
          className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center shrink-0 cartoon-btn ${
            isLight
              ? 'bg-[#141416] text-white'
              : 'bg-[#FA664B] text-[#141416]'
          }`}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <div className="flex-1 flex items-center gap-1.5 h-8" aria-hidden="true">
          {WAVEFORM_BARS.map((height, idx) => {
            const barProgress = idx / WAVEFORM_BARS.length;
            const active = isPlaying && barProgress <= progress;
            return (
              <span
                key={idx}
                className={`flex-1 rounded-full transition-colors duration-150 ${
                  active
                    ? isLight
                      ? 'bg-[#141416]'
                      : 'bg-[#F9D45C]'
                    : isLight
                      ? 'bg-[#141416]/22'
                      : 'bg-white/25'
                }`}
                style={{ height: `${Math.max(24, height)}%` }}
              />
            );
          })}
        </div>
      </div>

      {compact && transcript && (
        <button
          type="button"
          onClick={() => setShowTranscript((prev) => !prev)}
          className={`mt-2.5 text-xs font-semibold underline underline-offset-4 ${
            isLight ? 'text-[#141416]/75 hover:text-[#141416]' : 'text-[#B8E6FE] hover:text-white'
          }`}
        >
          {showTranscript ? 'Hide transcript' : 'Read transcript'}
        </button>
      )}

      {showTranscript && transcript && (
        <p
          className={`mt-2 text-sm leading-relaxed ${
            isLight ? 'text-[#141416]/85' : 'text-white/80'
          }`}
        >
          “{transcript}”
        </p>
      )}
    </div>
  );
}
