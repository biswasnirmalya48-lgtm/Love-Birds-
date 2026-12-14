import { useEffect, useState } from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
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
          <motion.span
            animate={isPlaying ? { scale: [1, 1.25, 1] } : { scale: 1 }}
            transition={{ duration: 0.7, repeat: isPlaying ? Infinity : 0 }}
            className="inline-flex"
          >
            <Volume2 className="w-4 h-4 shrink-0 text-white" />
          </motion.span>
          <span className="truncate">{promptTitle || 'Voice intro'}</span>
        </span>
        <span className="tabular-timer text-xs font-bold text-[#353334] shrink-0">
          0:{String(remainingSec).padStart(2, '0')}
        </span>
      </div>

      <div className="flex items-center gap-3.5">
        <div className="relative shrink-0">
          {isPlaying && (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border-2 border-white anim-pulse-ring pointer-events-none"
            />
          )}
          <motion.button
            type="button"
            onClick={togglePlay}
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.9 }}
            aria-label={isPlaying ? 'Pause voice clip' : 'Play voice clip'}
            className="ink-btn min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center relative z-10"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isPlaying ? 'pause' : 'play'}
                initial={{ scale: 0.4, rotate: -60, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                exit={{ scale: 0.4, rotate: 60, opacity: 0 }}
                transition={{ duration: 0.16 }}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>

        <div className="flex-1 flex items-center gap-1.5 h-8" aria-hidden="true">
          {WAVEFORM_BARS.map((height, idx) => {
            const barProgress = idx / WAVEFORM_BARS.length;
            const active = isPlaying && barProgress <= progress;
            return (
              <span
                key={idx}
                className={`flex-1 rounded-full transition-colors duration-150 ${
                  active ? 'bg-white' : 'bg-[#353334]/35'
                } ${isPlaying ? 'anim-wave-playing' : ''}`}
                style={{
                  height: `${Math.max(24, height)}%`,
                  animationDelay: isPlaying ? `${(idx % 6) * 85}ms` : undefined,
                }}
              />
            );
          })}
        </div>
      </div>

      {compact && transcript && (
        <motion.button
          type="button"
          whileHover={{ x: 2 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setShowTranscript((prev) => !prev)}
          className="mt-2.5 text-xs font-bold uppercase tracking-wider text-white underline underline-offset-4 hover:text-[#353334]"
        >
          {showTranscript ? 'Hide transcript' : 'Read transcript'}
        </motion.button>
      )}

      <AnimatePresence initial={false}>
        {showTranscript && transcript && (
          <motion.p
            initial={{ opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -6 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="mt-2 text-sm italic font-medium text-[#353334] leading-relaxed overflow-hidden"
          >
            “{transcript}”
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
