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

  return (
    <div className="py-2">
      <div className="flex items-center justify-between gap-3 text-xs uppercase tracking-wider mb-2.5">
        <span className="inline-flex items-center gap-2 font-bold text-[#353334] truncate">
          <Volume2 className="w-4 h-4 shrink-0 text-white" />
          <span className="truncate">{promptTitle || 'Voice intro'}</span>
        </span>
        <span className="tabular-timer text-xs font-bold text-[#353334] shrink-0">
          0:{String(remainingSec).padStart(2, '0')}
        </span>
      </div>

      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause voice clip' : 'Play voice clip'}
          className="ink-btn min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center shrink-0"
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
                  active ? 'bg-white' : 'bg-[#353334]/35'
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
          className="mt-2.5 text-xs font-bold uppercase tracking-wider text-white underline underline-offset-4 hover:text-[#353334]"
        >
          {showTranscript ? 'Hide transcript' : 'Read transcript'}
        </button>
      )}

      {showTranscript && transcript && (
        <p className="mt-2 text-sm italic font-medium text-[#353334] leading-relaxed">
          “{transcript}”
        </p>
      )}
    </div>
  );
}
