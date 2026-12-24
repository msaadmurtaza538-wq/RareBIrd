interface AvatarGlyphProps {
  avatarId: string;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

const SIZE_PX: Record<NonNullable<AvatarGlyphProps['size']>, number> = {
  sm: 38,
  md: 46,
  lg: 60,
};

interface BirdTheme {
  bodyTop: string;
  bodyBottom: string;
  belly: string;
  hat: 'cap' | 'explorer' | 'crown' | 'halo' | 'glasses' | 'clover' | 'visor' | 'headband';
  hatColor: string;
  mood: 'fierce' | 'happy' | 'cool' | 'proud';
}

const BIRD_THEMES: Record<string, BirdTheme> = {
  'cobalt-bolt': {
    bodyTop: '#6AF3FF',
    bodyBottom: '#1976E8',
    belly: '#C7F8FF',
    hat: 'cap',
    hatColor: '#FF3DA5',
    mood: 'fierce',
  },
  'teal-compass': {
    bodyTop: '#54FFC4',
    bodyBottom: '#0E9F8B',
    belly: '#D5FFF0',
    hat: 'explorer',
    hatColor: '#FFC83D',
    mood: 'happy',
  },
  'amber-crown': {
    bodyTop: '#FFE07A',
    bodyBottom: '#E07A00',
    belly: '#FFF5C4',
    hat: 'crown',
    hatColor: '#FFC83D',
    mood: 'proud',
  },
  'crimson-star': {
    bodyTop: '#FF7AC6',
    bodyBottom: '#C81E6E',
    belly: '#FFD4EC',
    hat: 'halo',
    hatColor: '#22E1FF',
    mood: 'happy',
  },
  'indigo-owl': {
    bodyTop: '#B58CFF',
    bodyBottom: '#5B28C9',
    belly: '#E3D4FF',
    hat: 'glasses',
    hatColor: '#FFC83D',
    mood: 'cool',
  },
  'emerald-leaf': {
    bodyTop: '#8AFF9E',
    bodyBottom: '#10994D',
    belly: '#D9FFE0',
    hat: 'clover',
    hatColor: '#34F5B5',
    mood: 'happy',
  },
  'slate-anchor': {
    bodyTop: '#A8C4E6',
    bodyBottom: '#39557A',
    belly: '#DCEAFF',
    hat: 'visor',
    hatColor: '#22E1FF',
    mood: 'cool',
  },
  'orange-sun': {
    bodyTop: '#FFB566',
    bodyBottom: '#DC4C0E',
    belly: '#FFE3C2',
    hat: 'headband',
    hatColor: '#FF3DA5',
    mood: 'fierce',
  },
};

export function AvatarGlyph({ avatarId, size = 'md', animated = false }: AvatarGlyphProps) {
  const px = SIZE_PX[size];
  const t = BIRD_THEMES[avatarId] ?? BIRD_THEMES['cobalt-bolt'];
  const gradId = `av-grad-${avatarId}-${size}`;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-2xl shrink-0 select-none ${
        animated ? 'anim-idle-bounce' : ''
      }`}
      style={{
        width: `${px}px`,
        height: `${px}px`,
        background: `linear-gradient(155deg, ${t.bodyTop}33 0%, ${t.bodyBottom}55 100%)`,
        border: `1.5px solid ${t.bodyTop}99`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.35), 0 3px 0 rgba(8,4,24,0.65), 0 6px 14px ${t.bodyBottom}44`,
      }}
      aria-hidden="true"
    >
      <svg width={px - 6} height={px - 6} viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id={gradId} x1="12" y1="12" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={t.bodyTop} />
            <stop offset="100%" stopColor={t.bodyBottom} />
          </linearGradient>
        </defs>

        {/* Bird body/head */}
        <circle cx="32" cy="37" r="20" fill={`url(#${gradId})`} stroke="#140B2E" strokeWidth="3" />
        {/* Soft belly highlight */}
        <ellipse cx="32" cy="48" rx="11" ry="7" fill={t.belly} opacity="0.72" />
        {/* Forehead gloss */}
        <ellipse cx="25" cy="24" rx="6" ry="2.6" transform="rotate(-18 25 24)" fill="#FFFFFF" opacity="0.55" />

        {/* Eyes with blink animation */}
        <g className={animated ? 'anim-blink' : ''} style={{ transformOrigin: '32px 35px' }}>
          <circle cx="24" cy="34" r="5.5" fill="#FFFFFF" stroke="#140B2E" strokeWidth="2" />
          <circle cx="25.5" cy="34.5" r="2.7" fill="#140B2E" />
          <circle cx="24.2" cy="32.8" r="1.2" fill="#FFFFFF" />

          <circle cx="40" cy="34" r="5.5" fill="#FFFFFF" stroke="#140B2E" strokeWidth="2" />
          <circle cx="38.5" cy="34.5" r="2.7" fill="#140B2E" />
          <circle cx="39.8" cy="32.8" r="1.2" fill="#FFFFFF" />
        </g>

        {/* Mood brows */}
        {t.mood === 'fierce' && (
          <>
            <path d="M18 27L29 30" stroke="#140B2E" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M46 27L35 30" stroke="#140B2E" strokeWidth="2.8" strokeLinecap="round" />
          </>
        )}
        {t.mood === 'proud' && (
          <>
            <path d="M19 28Q24 25 29 28" stroke="#140B2E" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M35 28Q40 25 45 28" stroke="#140B2E" strokeWidth="2.3" strokeLinecap="round" />
          </>
        )}

        {/* Glossy beak */}
        <path
          d="M26 40Q32 37 38 40L32 48L26 40Z"
          fill="#FFC83D"
          stroke="#4D2900"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Hats & accessories */}
        {t.hat === 'cap' && (
          <g>
            <path d="M15 24C16 14 23 11 32 11C41 11 48 14 49 24Z" fill={t.hatColor} stroke="#140B2E" strokeWidth="2.5" />
            <path d="M32 20H54C52 24 44 25 32 24Z" fill={t.hatColor} stroke="#140B2E" strokeWidth="2.2" strokeLinejoin="round" />
          </g>
        )}
        {t.hat === 'explorer' && (
          <g>
            <ellipse cx="32" cy="21" rx="20" ry="4" fill={t.hatColor} stroke="#140B2E" strokeWidth="2.2" />
            <path d="M21 20C21 12 26 9 32 9C38 9 43 12 43 20Z" fill={t.hatColor} stroke="#140B2E" strokeWidth="2.2" />
          </g>
        )}
        {t.hat === 'crown' && (
          <path
            d="M20 20L22 8L28 14L32 6L36 14L42 8L44 20Z"
            fill={t.hatColor}
            stroke="#4D2900"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        )}
        {t.hat === 'halo' && (
          <ellipse cx="32" cy="11" rx="13" ry="3.5" fill="none" stroke={t.hatColor} strokeWidth="3.2" />
        )}
        {t.hat === 'glasses' && (
          <g>
            <circle cx="24" cy="34" r="6.8" fill="none" stroke={t.hatColor} strokeWidth="2.4" />
            <circle cx="40" cy="34" r="6.8" fill="none" stroke={t.hatColor} strokeWidth="2.4" />
            <path d="M30.8 34H33.2" stroke={t.hatColor} strokeWidth="2.4" />
          </g>
        )}
        {t.hat === 'clover' && (
          <g>
            <path d="M32 18C32 12 28 10 26 11" stroke="#06402D" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="25" cy="9" r="3.4" fill={t.hatColor} stroke="#06402D" strokeWidth="1.5" />
            <circle cx="32" cy="7.5" r="3.4" fill={t.hatColor} stroke="#06402D" strokeWidth="1.5" />
            <circle cx="38" cy="10.5" r="3.4" fill={t.hatColor} stroke="#06402D" strokeWidth="1.5" />
          </g>
        )}
        {t.hat === 'visor' && (
          <rect x="16" y="29" width="32" height="9" rx="4.5" fill={t.hatColor} fillOpacity="0.45" stroke="#0B3B59" strokeWidth="2.2" />
        )}
        {t.hat === 'headband' && (
          <g>
            <path d="M13 28Q32 23 51 28L51 33Q32 28 13 33Z" fill={t.hatColor} stroke="#4D062C" strokeWidth="1.8" />
          </g>
        )}
      </svg>
    </span>
  );
}
