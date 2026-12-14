import React from 'react';
import { motion } from 'motion/react';

/**
 * 4K Living Vector Poster Artwork matching the exact Romanizter risograph aesthetic,
 * upgraded with fluid spring choreography, breathing rose petals, twinkling sky dust,
 * magnetic reaching hands, kinetic per-letter titles, and spinning white starbursts.
 */

export function WhiteStarburst({
  className = 'w-20 h-20',
  reverse = false,
}: {
  className?: string;
  reverse?: boolean;
}) {
  const points: string[] = [];
  const spikes = 10;
  const cx = 60;
  const cy = 60;
  const outerR = 56;
  const innerR = 23;

  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / spikes) * i - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return (
    <motion.div
      initial={{ scale: 0, rotate: reverse ? 90 : -90, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.18 }}
      whileHover={{ scale: 1.24, rotate: reverse ? -54 : 54 }}
      whileTap={{ scale: 0.88 }}
      className={`inline-flex items-center justify-center cursor-pointer select-none ${className}`}
    >
      <motion.svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className="w-full h-full"
        animate={{
          rotate: reverse ? -360 : 360,
          scale: [1, 1.07, 1],
        }}
        transition={{
          rotate: { duration: 16, repeat: Infinity, ease: 'linear' },
          scale: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' },
        }}
      >
        <polygon points={points.join(' ')} fill="#FFFFFF" />
      </motion.svg>
    </motion.div>
  );
}

export function KineticPosterTitle({
  text,
  className = '',
  as = 'h1',
}: {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'span';
}) {
  const chars = Array.from(text);

  const content = (
    <>
      {chars.map((char, idx) => (
        <motion.span
          key={`${char}-${idx}`}
          className="inline-block will-change-transform"
          initial={{ y: 42, opacity: 0, rotate: idx % 2 === 0 ? -8 : 8, scale: 0.72 }}
          animate={{ y: 0, opacity: 1, rotate: 0, scale: 1 }}
          transition={{
            type: 'spring',
            stiffness: 320,
            damping: 18,
            delay: 0.04 * idx,
          }}
          whileHover={{
            y: -12,
            scale: 1.14,
            rotate: idx % 2 === 0 ? -6 : 6,
            color: '#FFFFFF',
            transition: { type: 'spring', stiffness: 460, damping: 14 },
          }}
        >
          {char === ' ' ? '\u00A0' : char}
        </motion.span>
      ))}
    </>
  );

  if (as === 'h2') {
    return <h2 className={className}>{content}</h2>;
  }
  if (as === 'span') {
    return <span className={className}>{content}</span>;
  }
  return <h1 className={className}>{content}</h1>;
}

const AMBIENT_SPARKLES = [
  { left: '8%', top: '76%', size: 12, dur: '6.5s', delay: '0s' },
  { left: '19%', top: '28%', size: 9, dur: '8.2s', delay: '1.1s' },
  { left: '34%', top: '84%', size: 10, dur: '7.4s', delay: '2.3s' },
  { left: '66%', top: '22%', size: 11, dur: '7.8s', delay: '0.6s' },
  { left: '82%', top: '78%', size: 13, dur: '6.9s', delay: '1.8s' },
  { left: '91%', top: '34%', size: 9, dur: '8.6s', delay: '2.9s' },
  { left: '49%', top: '90%', size: 8, dur: '7.1s', delay: '0.9s' },
  { left: '14%', top: '54%', size: 8, dur: '9.0s', delay: '3.2s' },
  { left: '87%', top: '56%', size: 10, dur: '7.5s', delay: '1.4s' },
];

export function FloatingPosterSparks() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {AMBIENT_SPARKLES.map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          fill="#FFFFFF"
          style={
            {
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              '--spark-dur': s.dur,
              '--spark-delay': s.delay,
            } as React.CSSProperties
          }
          className="absolute anim-float-spark opacity-0"
        >
          <path d="M12 0 L14.8 9.2 L24 12 L14.8 14.8 L12 24 L9.2 14.8 L0 12 L9.2 9.2 Z" />
        </svg>
      ))}
    </div>
  );
}

const SKY_SPECKLES = [
  { cx: 52, cy: 112, r: 1.6, delay: '0s' },
  { cx: 88, cy: 64, r: 1.4, delay: '0.4s' },
  { cx: 142, cy: 36, r: 1.8, delay: '0.9s' },
  { cx: 240, cy: 48, r: 1.6, delay: '1.3s' },
  { cx: 294, cy: 96, r: 1.8, delay: '0.2s' },
  { cx: 316, cy: 176, r: 1.6, delay: '1.7s' },
  { cx: 64, cy: 238, r: 1.7, delay: '0.7s' },
  { cx: 110, cy: 284, r: 1.5, delay: '2.1s' },
  { cx: 268, cy: 252, r: 1.7, delay: '1.1s' },
  { cx: 304, cy: 286, r: 1.4, delay: '0.5s' },
  { cx: 44, cy: 178, r: 1.3, delay: '1.5s' },
  { cx: 212, cy: 28, r: 1.4, delay: '2.3s' },
  { cx: 118, cy: 102, r: 1.3, delay: '0.8s' },
  { cx: 284, cy: 144, r: 1.5, delay: '1.9s' },
  { cx: 80, cy: 272, r: 1.3, delay: '1.2s' },
  { cx: 238, cy: 284, r: 1.4, delay: '0.3s' },
];

export function PosterRoseArch({ className = 'w-64 sm:w-80' }: { className?: string }) {
  return (
    <motion.div
      initial={{ scale: 0.82, y: 34, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 190, damping: 16 }}
      whileHover={{ scale: 1.05, y: -8 }}
      whileTap={{ scale: 0.97 }}
      className={`cursor-pointer select-none will-change-transform ${className}`}
    >
      <motion.svg
        viewBox="0 0 360 320"
        fill="none"
        aria-hidden="true"
        className="w-full h-auto drop-shadow-[0_14px_28px_rgba(53,51,52,0.16)]"
        animate={{ y: [0, -7, 0] }}
        transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <defs>
          <clipPath id="posterArchClip">
            <path d="M12 180 C12 72 86 8 180 8 C274 8 348 72 348 180 L348 286 C348 300 336 312 322 312 L38 312 C24 312 12 300 12 286 Z" />
          </clipPath>

          <radialGradient id="skyArchGrad" cx="46%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#9AC0FB" />
            <stop offset="55%" stopColor="#79A9F6" />
            <stop offset="100%" stopColor="#699BF1" />
          </radialGradient>

          <radialGradient id="roseHalo" cx="50%" cy="48%" r="44%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="petalBright" x1="0%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor="#FFDAD5" />
            <stop offset="100%" stopColor="#F67772" />
          </linearGradient>

          <linearGradient id="petalMain" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#FFA7A0" />
            <stop offset="50%" stopColor="#F67772" />
            <stop offset="100%" stopColor="#DF5E59" />
          </linearGradient>

          <linearGradient id="petalDeep" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E46560" />
            <stop offset="100%" stopColor="#C14B48" />
          </linearGradient>

          <linearGradient id="stemGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B8564B" />
            <stop offset="45%" stopColor="#4A4240" />
            <stop offset="100%" stopColor="#2F2B2C" />
          </linearGradient>
        </defs>

        <g clipPath="url(#posterArchClip)">
          <rect x="0" y="0" width="360" height="320" fill="url(#skyArchGrad)" />

          {/* Sunlit Breathing Halo Behind the Rose */}
          <motion.circle
            cx="182"
            cy="152"
            r="125"
            fill="url(#roseHalo)"
            animate={{ scale: [0.92, 1.12, 0.92], opacity: [0.55, 0.95, 0.55] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '182px 152px' }}
          />

          {/* Twinkling 4K Sky Print Dust */}
          <g fill="#FFFFFF">
            {SKY_SPECKLES.map((dot, idx) => (
              <circle
                key={idx}
                cx={dot.cx}
                cy={dot.cy}
                r={dot.r}
                className="anim-twinkle"
                style={{ animationDelay: dot.delay }}
              />
            ))}
          </g>

          {/* Gently Swaying Rose & Stem Group */}
          <g className="anim-stem-sway">
            {/* Rose Stem */}
            <path d="M174 236 L176 316 L186 316 L186 236 Z" fill="url(#stemGrad)" />
            <path
              d="M175 244 L177 316"
              stroke="#F69B94"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Calyx & Sepals */}
            <path
              d="M161 200 C161 220 168 242 179 252 C192 242 199 220 201 200 Z"
              fill="#353334"
            />
            <path
              d="M164 205 C154 222 152 248 160 264 C162 248 167 234 174 226 Z"
              fill="#2D2A2B"
            />
            <path
              d="M198 205 C208 224 210 250 202 274 C199 254 195 236 188 225 Z"
              fill="#353334"
            />
            <path d="M172 246 L158 260 L162 263 L176 250 Z" fill="#4A3E3C" />

            {/* Living Breathing Sculpted Rose Petals */}
            <g className="anim-rose-breath">
              <path
                d="M106 134 C104 108 134 86 164 80 C174 78 186 88 184 114 C180 142 146 154 106 134 Z"
                fill="url(#petalMain)"
              />
              <path
                d="M107 132 C106 112 132 90 162 82"
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeLinecap="round"
              />

              <path
                d="M168 84 C196 76 244 82 254 114 C260 132 238 156 206 154 C178 152 162 120 168 84 Z"
                fill="url(#petalBright)"
              />
              <path
                d="M176 85 C204 79 238 86 250 108"
                stroke="#FFFFFF"
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              <path
                d="M242 114 C272 112 288 128 282 146 C276 164 252 184 224 186 C206 188 214 134 242 114 Z"
                fill="url(#petalBright)"
              />
              <path
                d="M258 118 C276 122 284 132 280 144"
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeLinecap="round"
              />

              <path
                d="M126 124 C146 92 186 86 214 106 C230 118 224 150 198 160 C166 172 134 156 126 124 Z"
                fill="url(#petalDeep)"
              />
              <path
                d="M150 100 C174 84 214 94 232 118 C222 136 196 144 170 138 C148 134 142 114 150 100 Z"
                fill="url(#petalBright)"
              />

              <path
                d="M84 166 C82 150 102 144 132 154 C156 162 174 182 172 204 C138 208 90 194 84 166 Z"
                fill="url(#petalMain)"
              />
              <path
                d="M86 164 C96 150 124 154 154 168"
                stroke="#FFFFFF"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <path
                d="M148 194 C154 164 186 138 228 132 C256 128 280 148 272 174 C264 198 226 218 186 218 C164 218 146 210 148 194 Z"
                fill="url(#petalMain)"
              />
              <path
                d="M168 164 C188 142 222 130 252 136"
                stroke="#FFFFFF"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <path
                d="M152 198 C178 212 218 210 248 194"
                stroke="#C84E4A"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.65"
              />
            </g>
          </g>
        </g>
      </motion.svg>
    </motion.div>
  );
}

export function ReachingHandLeft({ className = 'w-44 sm:w-56' }: { className?: string }) {
  return (
    <motion.div
      initial={{ x: -150, opacity: 0, rotate: -6 }}
      animate={{ x: 0, opacity: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 120, damping: 16, delay: 0.12 }}
      className={className}
    >
      <motion.svg
        viewBox="0 0 240 120"
        fill="none"
        aria-hidden="true"
        className="w-full h-auto"
        animate={{
          x: [0, 18, 0],
          y: [0, -5, 0],
          rotate: [0, 2.5, 0],
        }}
        transition={{
          duration: 3.4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <path
          d="M-6 46 C22 36 52 20 78 20 C96 20 112 24 134 34 C154 44 176 58 188 74 C194 82 190 92 182 91 C174 90 166 78 156 68 C166 82 174 96 170 104 C166 111 156 109 150 98 C144 86 136 74 128 68 C134 82 138 96 132 103 C126 108 118 104 114 94 C108 82 102 72 96 68 C98 80 100 92 94 96 C88 100 80 94 76 84 C68 68 58 64 42 74 C26 84 10 96 -6 104 Z"
          fill="#353334"
        />
        <path
          d="M2 54 C24 44 48 30 74 30 C86 30 92 38 82 46 C68 54 42 58 18 68 L2 68 Z"
          fill="#F67772"
        />
        <path
          d="M86 32 C104 32 126 42 146 54 C158 62 172 74 178 82 C170 80 156 66 140 58 C120 48 98 44 86 42 Z"
          fill="#F67772"
        />
        <path
          d="M78 52 C92 50 112 60 126 76 C136 86 144 96 154 100 C142 96 130 82 118 72 C104 60 88 58 78 58 Z"
          fill="#F67772"
        />
        <path
          d="M66 64 C78 66 90 78 96 90 C88 86 78 76 66 70 Z"
          fill="#F67772"
        />
        <path
          d="M6 76 C22 68 38 62 52 60 C38 72 20 82 6 88 Z"
          fill="#F67772"
        />
      </motion.svg>
    </motion.div>
  );
}

export function ReachingHandRight({ className = 'w-44 sm:w-56' }: { className?: string }) {
  return (
    <motion.div
      initial={{ x: 150, opacity: 0, rotate: 6 }}
      animate={{ x: 0, opacity: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 120, damping: 16, delay: 0.16 }}
      className={className}
    >
      <motion.svg
        viewBox="0 0 240 120"
        fill="none"
        aria-hidden="true"
        className="w-full h-auto"
        animate={{
          x: [0, -18, 0],
          y: [0, 5, 0],
          rotate: [0, -2.5, 0],
        }}
        transition={{
          duration: 3.4,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 0.35,
        }}
      >
        <path
          d="M246 26 C214 22 184 26 158 34 C138 40 116 44 92 44 C70 44 50 48 44 56 C40 62 46 68 58 68 C74 68 92 64 108 62 C98 70 86 78 82 88 C78 96 86 102 96 98 C108 94 118 82 128 74 C120 86 114 98 118 106 C122 112 132 110 140 100 C148 90 154 80 164 74 C184 64 214 64 246 62 Z"
          fill="#353334"
        />
        <path
          d="M240 34 C210 32 182 36 158 44 C138 50 116 52 92 52 C74 52 60 54 54 58 C66 60 88 56 112 54 C140 50 176 46 212 44 L240 44 Z"
          fill="#F67772"
        />
        <path
          d="M150 56 C132 64 114 76 98 88 C94 92 92 92 96 92 C110 86 128 72 146 64 Z"
          fill="#F67772"
        />
        <path
          d="M168 62 C154 72 140 86 130 98 C128 102 130 102 136 96 C148 84 162 72 178 66 Z"
          fill="#F67772"
        />
        <path
          d="M192 52 C210 50 226 50 240 52 L240 58 C222 58 206 58 190 58 Z"
          fill="#F67772"
        />
      </motion.svg>
    </motion.div>
  );
}

function SmallPosterBird({
  variant,
  flapDuration = 0.34,
}: {
  variant: 'ink' | 'white';
  flapDuration?: number;
}) {
  const isInk = variant === 'ink';
  const bodyFill = isInk ? '#353334' : '#FFFFFF';
  const bodyStroke = isInk ? '#FFFFFF' : '#353334';
  const wingFill = '#79A9F6';
  const eyeFill = isInk ? '#FFFFFF' : '#353334';
  const beakFill = isInk ? '#FFFFFF' : '#353334';

  return (
    <svg
      viewBox="0 0 80 64"
      fill="none"
      aria-hidden="true"
      className="w-11 h-9 sm:w-14 sm:h-11 drop-shadow-[0_4px_10px_rgba(53,51,52,0.22)]"
    >
      {/* Back Flapping Wing */}
      <motion.path
        d="M34 26 C24 8 10 4 4 12 C12 20 20 26 30 30 Z"
        fill={isInk ? '#262425' : '#E7F0FE'}
        stroke={bodyStroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
        style={{ transformOrigin: '32px 28px' }}
        animate={{ rotate: [-22, 34, -22] }}
        transition={{ duration: flapDuration, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Playful Swishing Tail */}
      <motion.path
        d="M18 35 L4 30 L9 39 L3 44 L19 42 Z"
        fill={bodyFill}
        stroke={bodyStroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
        style={{ transformOrigin: '19px 38px' }}
        animate={{ rotate: [-6, 8, -6] }}
        transition={{ duration: flapDuration * 2, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Plump Cute Poster Bird Body (facing right) */}
      <path
        d="M17 37 C17 25 28 18 42 18 C54 18 62 24 63 32 C64 42 54 48 40 48 C27 48 17 44 17 37 Z"
        fill={bodyFill}
        stroke={bodyStroke}
        strokeWidth="2.2"
      />

      {/* Little Crest Tuft */}
      <path
        d="M46 18 C48 12 52 10 55 13 C53 16 51 18 50 19 Z"
        fill={bodyFill}
        stroke={bodyStroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Pointed Little Beak */}
      <path
        d="M62 29 L73 32 L62 36 Z"
        fill={beakFill}
        stroke={isInk ? '#353334' : '#353334'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Crisp Eye + Coral Cheek Blush */}
      <circle cx="54" cy="29" r="2.6" fill={eyeFill} />
      <circle cx="50" cy="34.5" r="2.8" fill="#F67772" opacity="0.85" />

      {/* Front Sky-Blue Flapping Wing */}
      <motion.path
        d="M36 30 C26 14 14 10 8 19 C15 28 24 35 36 35 Z"
        fill={wingFill}
        stroke={bodyStroke}
        strokeWidth="2"
        strokeLinejoin="round"
        style={{ transformOrigin: '36px 32px' }}
        animate={{ rotate: [34, -30, 34] }}
        transition={{ duration: flapDuration, repeat: Infinity, ease: 'easeInOut' }}
      />
    </svg>
  );
}

/**
 * Two small poster-styled LoveBirds playing and chasing each other smoothly across the viewport.
 * Strictly pointer-events-none so every button and control remains completely unobstructed.
 */
export function PlayfulLoveBirds() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      {/* Bird 1 (Charcoal Ink + Sky Blue Wing): Sweeping figure-8 playful loop */}
      <motion.div
        className="absolute will-change-transform"
        initial={{ left: '10%', top: '24%', opacity: 0, scale: 0.6 }}
        animate={{
          opacity: 1,
          scale: [0.95, 1.05, 0.96, 1.04, 0.98, 0.95],
          left: ['8%', '46%', '86%', '68%', '24%', '8%'],
          top: ['22%', '16%', '28%', '76%', '66%', '22%'],
          rotate: [-6, 4, 10, -8, -12, -6],
          scaleX: [1, 1, 1, -1, -1, 1],
        }}
        transition={{
          opacity: { duration: 0.6 },
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
          times: [0, 0.22, 0.46, 0.68, 0.86, 1],
        }}
      >
        <SmallPosterBird variant="ink" flapDuration={0.32} />
      </motion.div>

      {/* Bird 2 (Crisp Paper White + Sky Blue Wing): Chasing & swooping playfully with Bird 1 */}
      <motion.div
        className="absolute will-change-transform"
        initial={{ left: '84%', top: '68%', opacity: 0, scale: 0.6 }}
        animate={{
          opacity: 1,
          scale: [1, 0.94, 1.06, 0.96, 1.04, 1],
          left: ['84%', '52%', '14%', '36%', '78%', '84%'],
          top: ['68%', '20%', '34%', '78%', '42%', '68%'],
          rotate: [8, -10, -6, 10, 6, 8],
          scaleX: [-1, -1, -1, 1, 1, -1],
        }}
        transition={{
          opacity: { duration: 0.6, delay: 0.25 },
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
          times: [0, 0.22, 0.46, 0.68, 0.86, 1],
        }}
      >
        <SmallPosterBird variant="white" flapDuration={0.36} />
      </motion.div>

      {/* Tiny Playful White Heart Burst When the 2 Birds Cross Paths Near Top-Center */}
      <motion.svg
        viewBox="0 0 24 24"
        fill="#FFFFFF"
        className="absolute left-[49%] top-[17%] w-5 h-5"
        animate={{
          opacity: [0, 0, 1, 0.9, 0, 0],
          scale: [0.3, 0.3, 1.25, 1.4, 0.5, 0.3],
          y: [6, 6, -8, -18, -24, 6],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeOut',
          times: [0, 0.19, 0.23, 0.27, 0.31, 1],
        }}
      >
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </motion.svg>
    </div>
  );
}

