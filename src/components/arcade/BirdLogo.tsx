/**
 * Original glossy 3D RareBird mascot & logo SVGs:
 * Fierce-cute cyan-pink bird head, blazing flame crest, shimmering diamond in gold beak.
 */
interface BirdLogoProps {
  size?: number;
  className?: string;
  animate?: boolean;
  wink?: boolean;
  celebrate?: boolean;
}

export function BirdLogo({
  size = 44,
  className = '',
  animate = false,
  wink = false,
  celebrate = false,
}: BirdLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`${animate ? 'anim-float' : ''} ${className} shrink-0 drop-shadow-[0_10px_22px_rgba(34,225,255,0.35)]`}
    >
      <defs>
        <linearGradient id="rb-crest" x1="40" y1="6" x2="72" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE169" />
          <stop offset="48%" stopColor="#FF3DA5" />
          <stop offset="100%" stopColor="#A11260" />
        </linearGradient>
        <linearGradient id="rb-head" x1="20" y1="26" x2="96" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6AF3FF" />
          <stop offset="52%" stopColor="#22E1FF" />
          <stop offset="100%" stopColor="#146EE8" />
        </linearGradient>
        <linearGradient id="rb-cheek" x1="16" y1="54" x2="74" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF71C1" />
          <stop offset="100%" stopColor="#D61C7F" />
        </linearGradient>
        <linearGradient id="rb-beak-top" x1="66" y1="56" x2="106" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF2A8" />
          <stop offset="55%" stopColor="#FFC83D" />
          <stop offset="100%" stopColor="#D98200" />
        </linearGradient>
        <linearGradient id="rb-diamond" x1="90" y1="58" x2="112" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#4AEBFF" />
          <stop offset="100%" stopColor="#0A7EA8" />
        </linearGradient>
        <radialGradient id="rb-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#22E1FF" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#22E1FF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft aura glow */}
      <circle cx="58" cy="62" r="52" fill="url(#rb-halo)" />

      {/* Celebratory sparkles */}
      {celebrate && (
        <g>
          <path d="M16 26L19 32L25 35L19 38L16 44L13 38L7 35L13 32L16 26Z" fill="#FFC83D" />
          <path d="M102 18L104 22L108 24L104 26L102 30L100 26L96 24L100 22L102 18Z" fill="#FF3DA5" />
          <circle cx="94" cy="14" r="3" fill="#22E1FF" />
        </g>
      )}

      {/* Flame crest */}
      <path
        d="M36 42C32 24 44 10 56 8C53 20 58 24 66 14C69 24 66 34 62 42Z"
        fill="url(#rb-crest)"
        stroke="#2B0E44"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M44 36C44 26 49 18 53 15C52 24 55 28 57 36Z"
        fill="#FFE680"
        opacity="0.7"
      />

      {/* Wing tuft */}
      <path
        d="M28 56C14 58 8 72 18 86C26 84 32 80 38 74Z"
        fill="url(#rb-cheek)"
        stroke="#2B0E44"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Main glossy bird head */}
      <path
        d="M24 66C24 40 44 26 68 30C88 33 98 50 96 72C94 94 76 106 54 104C35 102 24 88 24 66Z"
        fill="url(#rb-head)"
        stroke="#1C0C3A"
        strokeWidth="4"
      />

      {/* Pink cheek blush crest */}
      <path
        d="M28 74C38 66 56 68 62 84C54 98 34 98 28 74Z"
        fill="url(#rb-cheek)"
        opacity="0.92"
      />

      {/* Gloss highlight on forehead */}
      <ellipse cx="48" cy="41" rx="14" ry="5.5" transform="rotate(-14 48 41)" fill="#FFFFFF" opacity="0.55" />

      {/* Left eye (fierce cute) */}
      <g className={wink ? 'anim-wink' : 'anim-blink'} style={{ transformOrigin: '52px 58px' }}>
        <ellipse cx="52" cy="59" rx="9" ry="10.5" fill="#FFFFFF" stroke="#1C0C3A" strokeWidth="2.8" />
        <ellipse cx="54.5" cy="60" rx="5" ry="6.2" fill="#1C0C3A" />
        <circle cx="52.5" cy="56.5" r="2.2" fill="#FFFFFF" />
      </g>
      {/* Fierce cute brow */}
      <path d="M41 47L61 52" stroke="#1C0C3A" strokeWidth="4.2" strokeLinecap="round" />

      {/* Right eye */}
      <g className="anim-blink" style={{ transformOrigin: '78px 57px' }}>
        <ellipse cx="78" cy="58" rx="8" ry="9.5" fill="#FFFFFF" stroke="#1C0C3A" strokeWidth="2.8" />
        <ellipse cx="80" cy="59" rx="4.5" ry="5.6" fill="#1C0C3A" />
        <circle cx="78.2" cy="55.8" r="2" fill="#FFFFFF" />
      </g>
      <path d="M88 46L70 51" stroke="#1C0C3A" strokeWidth="4" strokeLinecap="round" />

      {/* Glossy diamond held in gold beak */}
      <path
        d="M92 66L104 60L114 70L101 88L88 73L92 66Z"
        fill="url(#rb-diamond)"
        stroke="#0A3A5C"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M96 67L104 62L108 70L98 70Z" fill="#FFFFFF" opacity="0.72" />

      {/* Gold beak upper & lower */}
      <path
        d="M68 62C78 55 92 56 101 66C92 71 80 73 68 70Z"
        fill="url(#rb-beak-top)"
        stroke="#3A1D00"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M72 72C82 72 90 73 96 77C88 83 78 82 72 76Z"
        fill="#E08B00"
        stroke="#3A1D00"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M74 63C80 59.5 87 59.5 93 62.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

/**
 * Confused bird mascot for errors, alerts, and reconnecting states.
 */
export function ConfusedBird({ size = 56, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={`${className} shrink-0`}
    >
      <defs>
        <linearGradient id="cb-body" x1="18" y1="26" x2="78" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9B8CFF" />
          <stop offset="100%" stopColor="#4F3DC9" />
        </linearGradient>
      </defs>
      {/* Question mark */}
      <text
        x="68"
        y="28"
        fill="#FFC83D"
        fontFamily="Fredoka, sans-serif"
        fontWeight="700"
        fontSize="24"
        style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.45))' }}
      >
        ?
      </text>
      {/* Little crest */}
      <path
        d="M34 32C30 18 40 12 46 20C50 12 58 18 54 32Z"
        fill="#FF5E8A"
        stroke="#1C0C3A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Head tilted */}
      <g transform="rotate(-7 48 56)">
        <circle cx="48" cy="56" r="28" fill="url(#cb-body)" stroke="#1C0C3A" strokeWidth="3.5" />
        {/* Big confused uneven eyes */}
        <circle cx="38" cy="50" r="8.5" fill="#FFFFFF" stroke="#1C0C3A" strokeWidth="2.5" />
        <circle cx="40" cy="49" r="3.5" fill="#1C0C3A" />
        <circle cx="59" cy="52" r="6" fill="#FFFFFF" stroke="#1C0C3A" strokeWidth="2.5" />
        <circle cx="58" cy="53" r="2.8" fill="#1C0C3A" />
        {/* Wavy eyebrows */}
        <path d="M30 39Q38 35 45 40" stroke="#1C0C3A" strokeWidth="3" strokeLinecap="round" />
        <path d="M53 43L65 40" stroke="#1C0C3A" strokeWidth="3" strokeLinecap="round" />
        {/* Small beak */}
        <path
          d="M44 62L58 64L46 72Z"
          fill="#FFC83D"
          stroke="#3A1D00"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
