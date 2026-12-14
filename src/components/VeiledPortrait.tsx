import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { WhiteStarburst } from './PlayfulArtwork';

interface VeiledPortraitProps {
  photoUrl?: string;
  name: string;
  revealLevel: number; // 0 to 100
  aspectClassName?: string;
  overlayCaption?: string;
  overlaySubtext?: string;
  showClarityMeter?: boolean;
}

export function VeiledPortrait({
  photoUrl,
  name,
  revealLevel,
  aspectClassName = 'aspect-[4/4.2]',
  overlayCaption,
  overlaySubtext,
  showClarityMeter = true,
}: VeiledPortraitProps) {
  const [failed, setFailed] = useState(false);
  const src = photoUrl && photoUrl.startsWith('https://') ? photoUrl : null;
  const clamped = Math.max(0, Math.min(100, Math.round(revealLevel)));
  const blurPx =
    clamped >= 100 ? 0 : Math.max(0, Number(((100 - clamped) * 0.28).toFixed(1)));
  const scale = clamped >= 100 ? 1 : 1.08 - clamped * 0.0008;

  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 20 }}
      whileHover={{ y: -6, scale: 1.02 }}
      className={`relative overflow-hidden poster-arch bg-[#79A9F6] shadow-[0_14px_30px_rgba(53,51,52,0.16)] ${aspectClassName}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={`Profile photo of ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          style={{
            filter: `blur(${blurPx}px) saturate(${0.92 + clamped * 0.001})`,
            transform: `scale(${scale})`,
          }}
          className="w-full h-full object-cover reveal-veil-transition select-none"
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center bg-[#79A9F6]"
          style={{ filter: `blur(${Math.round(blurPx * 0.25)}px)` }}
        >
          <motion.span
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="font-poster text-7xl uppercase text-white tracking-wide"
          >
            {initials || 'LB'}
          </motion.span>
        </div>
      )}

      {/* Celebratory White Starburst Pop When 100% Unlocked */}
      <AnimatePresence>
        {clamped >= 100 && (
          <motion.div
            initial={{ scale: 0, rotate: -90, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 16 }}
            className="absolute top-4 right-4 pointer-events-none"
          >
            <WhiteStarburst className="w-11 h-11" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean Bottom Charcoal Scrim for Crisp Poster Typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#353334] via-[#353334]/75 to-transparent"
      />

      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
        {showClarityMeter && (
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider mb-1.5">
              <span className="inline-flex items-center gap-1.5 font-bold text-white">
                {clamped >= 100 ? (
                  <Eye className="w-3.5 h-3.5 text-[#F67772]" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-[#79A9F6]" />
                )}
                {clamped >= 100 ? 'Unlocked' : 'Clarity'}
              </span>
              <motion.span
                key={clamped}
                initial={{ scale: 1.35, color: '#F67772' }}
                animate={{ scale: 1, color: '#FFFFFF' }}
                transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                className="tabular-timer font-bold"
              >
                {clamped}%
              </motion.span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/25 overflow-hidden">
              <motion.div
                className="h-full rounded-full progress-shimmer"
                initial={false}
                animate={{ width: `${clamped}%` }}
                transition={{ type: 'spring', stiffness: 160, damping: 22 }}
              />
            </div>
          </div>
        )}

        {overlayCaption && (
          <h3 className="font-poster text-2xl sm:text-3xl uppercase leading-none text-white">
            {overlayCaption}
          </h3>
        )}
        {overlaySubtext && (
          <p className="mt-1 text-xs sm:text-sm italic font-medium text-white/85 uppercase tracking-wide">
            {overlaySubtext}
          </p>
        )}
      </div>
    </motion.div>
  );
}
