interface ActivePlayback {
  id: string;
  stop: () => void;
}

let activePlayback: ActivePlayback | null = null;

function playWarmChime(freqHz: number) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freqHz, now);
    osc2.frequency.setValueAtTime(freqHz * 1.5, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.8);
    osc2.stop(now + 0.8);

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 950);
  } catch {
    // Web Audio unavailable or blocked by autoplay policy
  }
}

export function stopActiveVoiceClip() {
  if (activePlayback) {
    activePlayback.stop();
    activePlayback = null;
  }
}

export function playVoiceVibeClip(options: {
  id: string;
  transcript: string;
  durationSec?: number;
  toneHz?: number;
  pitch?: number;
  rate?: number;
  recordedAudioUrl?: string | null;
  onProgress: (progress: number) => void;
  onEnd: () => void;
}) {
  stopActiveVoiceClip();

  const {
    id,
    transcript,
    durationSec = 12,
    toneHz = 261.63,
    pitch = 1.0,
    rate = 0.96,
    recordedAudioUrl,
    onProgress,
    onEnd,
  } = options;

  let cancelled = false;
  let rafId = 0;
  let audioEl: HTMLAudioElement | null = null;

  const finish = () => {
    if (cancelled) return;
    cancelled = true;
    window.cancelAnimationFrame(rafId);
    if (activePlayback?.id === id) {
      activePlayback = null;
    }
    onProgress(0);
    onEnd();
  };

  if (recordedAudioUrl) {
    audioEl = new Audio(recordedAudioUrl);
    const updateAudio = () => {
      if (cancelled || !audioEl) return;
      if (audioEl.duration && Number.isFinite(audioEl.duration)) {
        onProgress(Math.min(1, audioEl.currentTime / audioEl.duration));
      }
      if (!audioEl.ended && !audioEl.paused) {
        rafId = window.requestAnimationFrame(updateAudio);
      }
    };
    audioEl.onended = finish;
    audioEl.onerror = finish;
    void audioEl.play().then(() => {
      rafId = window.requestAnimationFrame(updateAudio);
    }).catch(finish);

    activePlayback = {
      id,
      stop: () => {
        cancelled = true;
        window.cancelAnimationFrame(rafId);
        if (audioEl) {
          audioEl.pause();
          audioEl.currentTime = 0;
        }
        onProgress(0);
        onEnd();
      },
    };
    return;
  }

  playWarmChime(toneHz);

  const startMs = performance.now();
  const totalMs = Math.max(4000, durationSec * 1000);

  let usedSpeech = false;
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(transcript);
      utterance.pitch = pitch;
      utterance.rate = rate;
      utterance.volume = 0.85;
      utterance.onend = finish;
      utterance.onerror = () => {
        // Fallback to timer-driven playback if speech synthesis fails in headless/muted browser
      };
      window.speechSynthesis.speak(utterance);
      usedSpeech = true;
    } catch {
      usedSpeech = false;
    }
  }

  const tick = (now: number) => {
    if (cancelled) return;
    const elapsed = now - startMs;
    const pct = Math.min(1, elapsed / totalMs);
    onProgress(pct);
    if (pct >= 1) {
      finish();
      return;
    }
    rafId = window.requestAnimationFrame(tick);
  };
  rafId = window.requestAnimationFrame(tick);

  activePlayback = {
    id,
    stop: () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (usedSpeech && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      onProgress(0);
      onEnd();
    },
  };
}
