import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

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
  const blurPx = clamped >= 100 ? 0 : Math.max(0, Number(((100 - clamped) * 0.28).toFixed(1)));
  const scale = clamped >= 100 ? 1 : 1.08 - clamped * 0.0008;

  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`relative overflow-hidden rounded-3xl bg-[#222226] border-2 border-white/15 ${aspectClassName}`}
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
          className="w-full h-full flex flex-col items-center justify-center bg-[#6D7BFF]"
          style={{ filter: `blur(${Math.round(blurPx * 0.25)}px)` }}
        >
          <span className="font-cartoon text-6xl font-bold text-white">
            {initials || 'LB'}
          </span>
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#141416] via-[#141416]/65 to-transparent"
      />

      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
        {showClarityMeter && (
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                {clamped >= 100 ? (
                  <Eye className="w-3.5 h-3.5 text-[#F9D45C]" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-[#B8E6FE]" />
                )}
                {clamped >= 100 ? 'Photo unlocked' : 'Photo clarity'}
              </span>
              <span className="tabular-timer font-bold text-[#F9D45C]">
                {clamped}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FA664B] reveal-veil-transition"
                style={{ width: `${clamped}%` }}
              />
            </div>
          </div>
        )}

        {overlayCaption && (
          <h3 className="font-cartoon text-2xl font-bold leading-tight text-white">
            {overlayCaption}
          </h3>
        )}
        {overlaySubtext && (
          <p className="mt-0.5 text-sm text-white/80 font-medium">
            {overlaySubtext}
          </p>
        )}
      </div>
    </div>
  );
}
