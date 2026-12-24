import React from 'react';
import { INK_PIGMENTS, InkColorId, StampDefinition } from '../data/passportData';

/**
 * Exact 2026 Builder Passport halftone dot-matrix cover emblem
 */
export const DotMatrixEmblem: React.FC<{ className?: string; debossed?: boolean }> = ({
  className = 'w-44 h-44',
  debossed = false,
}) => {
  const dots: Array<{ cx: number; cy: number; r: number; opacity: number }> = [];
  const cols = 19;
  const rows = 18;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col / (cols - 1);
      const y = row / (rows - 1);

      const inTop =
        y >= 0.06 &&
        y <= 0.47 &&
        x >= 0.06 &&
        x <= 0.94 &&
        !(y < 0.17 && x < 0.18) &&
        !(y > 0.37 && x > 0.72) &&
        y - 0.14 * (1 - x) <= 0.44 &&
        y + 0.35 * x >= 0.12;

      const diagGap = Math.abs(y - (0.64 - 0.38 * x)) < 0.075;

      const inBottom =
        y >= 0.52 &&
        y <= 0.94 &&
        x >= 0.06 &&
        x <= 0.94 &&
        !(y < 0.62 && x < 0.25) &&
        !(y > 0.83 && x > 0.82);

      if ((inTop || inBottom) && !diagGap) {
        const shine = 0.58 + 0.42 * ((x + (1 - y)) / 2);
        dots.push({
          cx: 12 + col * 9.2,
          cy: 14 + row * 9.2,
          r: debossed ? 3.2 : 3.35,
          opacity: debossed ? 0.58 : shine,
        });
      }
    }
  }

  return (
    <svg viewBox="0 0 190 190" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="foilDotGrad" x1="0" y1="0" x2="190" y2="190" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5F7FB" />
          <stop offset="48%" stopColor="#C4CBD9" />
          <stop offset="100%" stopColor="#8892A6" />
        </linearGradient>
      </defs>
      {dots.map((d, idx) => (
        <circle
          key={idx}
          cx={d.cx}
          cy={d.cy}
          r={d.r}
          fill={debossed ? '#0C0E13' : 'url(#foilDotGrad)'}
          fillOpacity={d.opacity}
        />
      ))}
    </svg>
  );
};

/**
 * Dot-matrix gift/prism emblem for the closing 2027 card (matching video 01:06-01:09)
 */
export const ClosingGiftDotMatrix: React.FC<{ className?: string }> = ({
  className = 'w-44 h-36',
}) => {
  const cols = 19;
  const rows = 13;
  const dots: Array<{ x: number; y: number; dark: boolean }> = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const inBox = r >= 4 && r <= 11 && c >= 4 && c <= 14;
      const inLid = r >= 2 && r <= 3 && c >= 3 && c <= 15;
      const inBow =
        (r === 0 && (c === 7 || c === 8 || c === 10 || c === 11)) ||
        (r === 1 && (c >= 6 && c <= 12 && c !== 9));
      const ribbonGap = c === 9 && r >= 2;
      const lidGap = r === 4;
      const dark = (inBox || inLid || inBow) && !ribbonGap && !lidGap;
      dots.push({ x: c, y: r, dark });
    }
  }

  return (
    <svg viewBox="0 0 190 130" className={className} aria-hidden="true">
      {dots.map((d, idx) => (
        <rect
          key={idx}
          x={6 + d.x * 9.5}
          y={6 + d.y * 9.2}
          width={d.dark ? 4.8 : 2.8}
          height={d.dark ? 4.8 : 2.8}
          rx={d.dark ? 1 : 1.4}
          fill={d.dark ? '#181A1F' : '#181A1F'}
          fillOpacity={d.dark ? 0.92 : 0.16}
        />
      ))}
    </svg>
  );
};

/**
 * Vertical dot-punched passport margin perforation ("G K V A R U N")
 */
export const PerforatedMarginWordmark: React.FC<{ darkInk?: boolean }> = ({ darkInk = true }) => {
  const letters = ['G', 'K', 'V', 'A', 'R', 'U', 'N'];
  return (
    <div
      aria-hidden="true"
      className={`font-mono-passport pointer-events-none absolute top-11 right-2.5 z-20 flex flex-col items-center gap-2 text-[11px] font-semibold tracking-widest select-none ${
        darkInk ? 'text-[#1E2024]/35' : 'text-white/30'
      }`}
    >
      {letters.map((ch, idx) => (
        <span key={idx} className="leading-none">
          {ch}
        </span>
      ))}
    </div>
  );
};

/**
 * Cutting mat grid coordinate ruler framing the workspace (1..22 and 1..11)
 */
export const CuttingMatRulerFrame: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none fixed inset-3 z-[3] hidden border border-white/35 sm:inset-5 lg:block"
  >
    <div className="font-mono-passport flex justify-between px-8 pt-1 text-[9px] font-medium text-white/75">
      {Array.from({ length: 22 }).map((_, i) => (
        <span key={i}>{i + 1}</span>
      ))}
    </div>
    <div className="font-mono-passport absolute right-0 bottom-0 left-0 flex justify-between px-8 pb-1 text-[9px] font-medium text-white/75">
      {Array.from({ length: 22 }).map((_, i) => (
        <span key={i}>{i + 1}</span>
      ))}
    </div>
    <div className="font-mono-passport absolute top-8 bottom-8 left-1.5 flex flex-col justify-between text-[9px] font-medium text-white/75">
      {Array.from({ length: 11 }).map((_, i) => (
        <span key={i}>{i + 1}</span>
      ))}
    </div>
    <div className="font-mono-passport absolute top-8 right-1.5 bottom-8 flex flex-col justify-between text-[9px] font-medium text-white/75">
      {Array.from({ length: 11 }).map((_, i) => (
        <span key={i}>{i + 1}</span>
      ))}
    </div>
  </div>
);

interface PassportStampGraphicProps {
  stamp: StampDefinition;
  ink?: InkColorId;
  rotation?: number;
  uvActive?: boolean;
  compact?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  className?: string;
}

export const PassportStampGraphic: React.FC<PassportStampGraphicProps> = ({
  stamp,
  ink,
  rotation = 0,
  uvActive = false,
  compact = false,
  onClick,
  className = '',
}) => {
  const pigment = INK_PIGMENTS.find((p) => p.id === (ink || stamp.defaultInk)) || INK_PIGMENTS[0];
  const color = pigment.hex;

  // Scalloped 3D gold embossed seal ("RENEWED 2027")
  if (stamp.shape === 'seal') {
    const dim = compact ? 'w-20 h-20' : 'w-24 h-24';
    return (
      <button
        type="button"
        onClick={onClick}
        style={{ transform: `rotate(${rotation}deg)` }}
        className={`group relative inline-flex shrink-0 items-center justify-center transition-opacity duration-150 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${dim} ${className}`}
        title={`${stamp.title} — ${stamp.portCode}`}
      >
        <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.3)]">
          <defs>
            <radialGradient id={`goldSeal-${stamp.id}`} cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#F9E9AD" />
              <stop offset="48%" stopColor="#D8B042" />
              <stop offset="100%" stopColor="#94701B" />
            </radialGradient>
          </defs>
          <path
            d={Array.from({ length: 28 })
              .map((_, i) => {
                const angle = (i * Math.PI * 2) / 28;
                const r = i % 2 === 0 ? 56 : 50;
                const x = 60 + Math.cos(angle) * r;
                const y = 60 + Math.sin(angle) * r;
                return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
              })
              .join(' ') + ' Z'}
            fill={`url(#goldSeal-${stamp.id})`}
          />
          <circle cx="60" cy="60" r="42" fill="none" stroke="#6E5110" strokeWidth="1" strokeDasharray="2 2" />
          <circle cx="60" cy="60" r="36" fill="none" stroke="#FFF4C2" strokeWidth="0.8" strokeOpacity="0.65" />
          <g textAnchor="middle" fill="#4E3809" className="font-mono-passport">
            <text x="60" y="51" fontSize="7.5" fontWeight="600" letterSpacing="1.2">
              {stamp.title}
            </text>
            <text x="60" y="69" fontSize="14.5" fontWeight="700" letterSpacing="1">
              {stamp.portCode}
            </text>
          </g>
        </svg>
        {uvActive && (
          <span className="font-mono-passport pointer-events-none absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8.5px] text-sky-300">
            UV: {stamp.uvMessage}
          </span>
        )}
      </button>
    );
  }

  // Perforated Postage-Style Stamp (like Spread 4 & 6)
  if (stamp.shape === 'postage') {
    const dim = compact ? 'w-[76px] h-[86px]' : 'w-[96px] h-[110px]';
    return (
      <button
        type="button"
        onClick={onClick}
        style={{ transform: `rotate(${rotation}deg)` }}
        className={`group postage-edge relative inline-flex shrink-0 flex-col items-center justify-between bg-[#ECE8DF] p-1.5 text-center shadow-[0_6px_14px_rgba(0,0,0,0.22)] transition-colors duration-150 hover:bg-[#F7F4EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3848E5] ${dim} ${className}`}
        title={`${stamp.title} — ${stamp.portCode}`}
      >
        <div className="flex w-full items-center justify-between px-0.5 text-[6.5px] font-medium text-[#4A4E57]">
          <span className="font-mono-passport">{stamp.issueDate}</span>
          <span style={{ color }}>●</span>
        </div>
        <div
          className="flex h-10 w-10 items-center justify-center rounded-full border-2"
          style={{ borderColor: color, color }}
        >
          <span className="font-display-passport text-xs font-bold tracking-wide">
            {stamp.portCode}
          </span>
        </div>
        <div className="w-full border-t border-[#1D1F24]/15 pt-0.5">
          <p className="font-display-passport truncate text-[9px] font-bold tracking-wider text-[#181A1F]">
            {stamp.title}
          </p>
        </div>
        {uvActive && (
          <span className="font-mono-passport pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8.5px] text-sky-300">
            UV: {stamp.uvMessage}
          </span>
        )}
      </button>
    );
  }

  const sizeClass = compact ? 'w-[96px] h-[96px]' : 'w-[122px] h-[122px]';

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        transform: `rotate(${rotation}deg)`,
        color,
        filter: uvActive ? `drop-shadow(0 0 8px ${pigment.glow})` : undefined,
      }}
      className={`group relative inline-flex shrink-0 select-none items-center justify-center transition-opacity duration-150 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3848E5] ${sizeClass} ${className}`}
      title={`${stamp.title} — ${stamp.portCode}`}
    >
      <svg viewBox="0 0 150 150" className="h-full w-full overflow-visible" aria-hidden="true">
        <g opacity="0.92">
          {stamp.shape === 'circle' && (
            <>
              <circle cx="75" cy="75" r="63" fill="none" stroke={color} strokeWidth="2.6" />
              <circle cx="75" cy="75" r="55" fill="none" stroke={color} strokeWidth="1" strokeDasharray="3 2" />
              <circle cx="75" cy="75" r="37" fill="none" stroke={color} strokeWidth="1" />
            </>
          )}

          {stamp.shape === 'rect' && (
            <>
              <rect x="8" y="34" width="134" height="82" rx="4" fill="none" stroke={color} strokeWidth="2.8" />
              <rect x="14" y="40" width="122" height="70" rx="2" fill="none" stroke={color} strokeWidth="1" />
            </>
          )}

          {stamp.shape === 'hex' && (
            <>
              <polygon
                points="75,10 132,42 132,108 75,140 18,108 18,42"
                fill="none"
                stroke={color}
                strokeWidth="2.6"
              />
              <polygon
                points="75,17 125,46 125,104 75,133 25,104 25,46"
                fill="none"
                stroke={color}
                strokeWidth="1"
              />
              <line x1="25" y1="62" x2="125" y2="62" stroke={color} strokeWidth="0.9" />
              <line x1="25" y1="90" x2="125" y2="90" stroke={color} strokeWidth="0.9" />
            </>
          )}
        </g>

        <g textAnchor="middle" fill={color} className="font-mono-passport">
          <text x="75" y="56" fontSize="8" fontWeight="600" letterSpacing="1.2">
            {stamp.title}
          </text>
          <text x="75" y="82" fontSize="15.5" fontWeight="700" letterSpacing="1.3">
            {stamp.portCode}
          </text>
          <text x="75" y="102" fontSize="7" fontWeight="600" letterSpacing="1">
            {stamp.issueDate}
          </text>
        </g>
      </svg>

      {uvActive && (
        <span className="font-mono-passport pointer-events-none absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8.5px] text-sky-300">
          UV: {stamp.uvMessage}
        </span>
      )}
    </button>
  );
};
