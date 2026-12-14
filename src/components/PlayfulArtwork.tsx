/**
 * 4K Vector Poster Artwork crafted to match the exact Romanizter risograph aesthetic:
 * - Sky-blue arch (#79A9F6) with sunlit sculpted coral-white rose on charcoal stem
 * - Charcoal-ink (#353334) Michelangelo-style reaching hands emerging from both edges
 * - Razor-sharp 10-point pure white starbursts (#FFFFFF)
 */

export function WhiteStarburst({ className = 'w-20 h-20' }: { className?: string }) {
  // Exact 10-point sharp geometric starburst like the Romanizter poster
  const points: string[] = [];
  const spikes = 10;
  const cx = 60;
  const cy = 60;
  const outerR = 56;
  const innerR = 23;

  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    // Rotate slightly so spikes look crisp and balanced
    const angle = (Math.PI / spikes) * i - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <polygon points={points.join(' ')} fill="#FFFFFF" />
    </svg>
  );
}

export function PosterRoseArch({ className = 'w-64 sm:w-80' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 320"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        {/* Arch clip matching exact reference dome with softly rounded bottom corners */}
        <clipPath id="posterArchClip">
          <path d="M12 180 C12 72 86 8 180 8 C274 8 348 72 348 180 L348 286 C348 300 336 312 322 312 L38 312 C24 312 12 300 12 286 Z" />
        </clipPath>

        {/* Sunlit sky-blue risograph gradient */}
        <radialGradient id="skyArchGrad" cx="46%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#94BCFA" />
          <stop offset="55%" stopColor="#79A9F6" />
          <stop offset="100%" stopColor="#6B9DF2" />
        </radialGradient>

        {/* Sculpted rose petal sunlit gradients */}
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
        {/* Sky-blue backdrop */}
        <rect x="0" y="0" width="360" height="320" fill="url(#skyArchGrad)" />

        {/* Subtle 4K risograph print speckles in the sky */}
        <g fill="#FFFFFF" opacity="0.28">
          <circle cx="52" cy="112" r="1.4" />
          <circle cx="88" cy="64" r="1.2" />
          <circle cx="142" cy="36" r="1.5" />
          <circle cx="240" cy="48" r="1.3" />
          <circle cx="294" cy="96" r="1.6" />
          <circle cx="316" cy="176" r="1.4" />
          <circle cx="64" cy="238" r="1.5" />
          <circle cx="110" cy="284" r="1.2" />
          <circle cx="268" cy="252" r="1.4" />
          <circle cx="304" cy="286" r="1.2" />
          <circle cx="44" cy="178" r="1.1" />
          <circle cx="212" cy="28" r="1.1" />
          <circle cx="118" cy="102" r="1.0" />
          <circle cx="284" cy="144" r="1.2" />
          <circle cx="80" cy="272" r="1.1" />
          <circle cx="238" cy="284" r="1.0" />
        </g>

        {/* Rose Stem */}
        <path
          d="M174 236 L176 316 L186 316 L186 236 Z"
          fill="url(#stemGrad)"
        />
        {/* Stem highlight edge */}
        <path
          d="M175 244 L177 316"
          stroke="#F69B94"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Calyx & Sepals (Charcoal Espresso Ink) */}
        <path
          d="M161 200 C161 220 168 242 179 252 C192 242 199 220 201 200 Z"
          fill="#353334"
        />
        {/* Sepal leaves pointing down & curling */}
        <path
          d="M164 205 C154 222 152 248 160 264 C162 248 167 234 174 226 Z"
          fill="#2D2A2B"
        />
        <path
          d="M198 205 C208 224 210 250 202 274 C199 254 195 236 188 225 Z"
          fill="#353334"
        />
        <path
          d="M172 246 L158 260 L162 263 L176 250 Z"
          fill="#4A3E3C"
        />

        {/* Back Rose Petals (Luminous Sunlit Rim) */}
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

        {/* Top-Right Bright Back Petal */}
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

        {/* Far-Right Sculpted Outer Petal */}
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

        {/* Inner Cupped Core Petals (Deep Coral + Cream Highlight) */}
        <path
          d="M126 124 C146 92 186 86 214 106 C230 118 224 150 198 160 C166 172 134 156 126 124 Z"
          fill="url(#petalDeep)"
        />
        <path
          d="M150 100 C174 84 214 94 232 118 C222 136 196 144 170 138 C148 134 142 114 150 100 Z"
          fill="url(#petalBright)"
        />

        {/* Far-Left Curling Outer Petal */}
        <path
          d="M84 166 C82 150 102 144 132 154 C156 162 174 182 172 204 C138 208 90 194 84 166 Z"
          fill="url(#petalMain)"
        />
        {/* Crisp White Sunlit Lip on Left Petal */}
        <path
          d="M86 164 C96 150 124 154 154 168"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Front Center Broad Rose Petal (Iconic Sculpted Glow) */}
        <path
          d="M148 194 C154 164 186 138 228 132 C256 128 280 148 272 174 C264 198 226 218 186 218 C164 218 146 210 148 194 Z"
          fill="url(#petalMain)"
        />
        {/* Crisp Backlit Edge on Front Petal */}
        <path
          d="M168 164 C188 142 222 130 252 136"
          stroke="#FFFFFF"
          strokeWidth="5.5"
          strokeLinecap="round"
        />

        {/* Subtle Inner Petal Shadow Fold */}
        <path
          d="M152 198 C178 212 218 210 248 194"
          stroke="#C84E4A"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.65"
        />
      </g>
    </svg>
  );
}

export function ReachingHandLeft({ className = 'w-44 sm:w-56' }: { className?: string }) {
  // Michelangelo-inspired charcoal ink hand emerging from the left edge
  return (
    <svg
      viewBox="0 0 240 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Solid Charcoal Ink Contour & Woodcut Shading */}
      <path
        d="M-6 46 C22 36 52 20 78 20 C96 20 112 24 134 34 C154 44 176 58 188 74 C194 82 190 92 182 91 C174 90 166 78 156 68 C166 82 174 96 170 104 C166 111 156 109 150 98 C144 86 136 74 128 68 C134 82 138 96 132 103 C126 108 118 104 114 94 C108 82 102 72 96 68 C98 80 100 92 94 96 C88 100 80 94 76 84 C68 68 58 64 42 74 C26 84 10 96 -6 104 Z"
        fill="#353334"
      />
      {/* Coral-Rose Woodcut Light Cuts Inside the Hand */}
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
    </svg>
  );
}

export function ReachingHandRight({ className = 'w-44 sm:w-56' }: { className?: string }) {
  // Michelangelo-inspired pointing hand emerging from the right edge
  return (
    <svg
      viewBox="0 0 240 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Solid Charcoal Ink Contour */}
      <path
        d="M246 26 C214 22 184 26 158 34 C138 40 116 44 92 44 C70 44 50 48 44 56 C40 62 46 68 58 68 C74 68 92 64 108 62 C98 70 86 78 82 88 C78 96 86 102 96 98 C108 94 118 82 128 74 C120 86 114 98 118 106 C122 112 132 110 140 100 C148 90 154 80 164 74 C184 64 214 64 246 62 Z"
        fill="#353334"
      />
      {/* Coral-Rose Woodcut Highlights */}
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
    </svg>
  );
}
