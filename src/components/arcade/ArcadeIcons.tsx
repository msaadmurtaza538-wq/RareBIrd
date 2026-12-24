import type { RarityTier } from '../../logic/matching';
import type { Difficulty } from '../../types/game';

/** Glossy 3D tier gem icon: pebble, crystal, purple gem, gold crowned diamond. */
export function TierGemIcon({ tier, size = 18 }: { tier: RarityTier; size?: number }) {
  if (tier === 'common') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id="tg-pebble" x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DCE4F2" />
            <stop offset="55%" stopColor="#8F9CB5" />
            <stop offset="100%" stopColor="#525D73" />
          </linearGradient>
        </defs>
        <path
          d="M5.5 14.5C4.5 10.5 7 6 12 5.5C17 5 20.5 9.5 19.5 14.5C18.5 18.5 14 20 10.5 19.5C7 19 6 17 5.5 14.5Z"
          fill="url(#tg-pebble)"
          stroke="#252D3F"
          strokeWidth="1.6"
        />
        <ellipse cx="9.8" cy="9.5" rx="3" ry="1.6" transform="rotate(-20 9.8 9.5)" fill="#FFFFFF" opacity="0.65" />
      </svg>
    );
  }
  if (tier === 'rare') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id="tg-crystal" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9AF6FF" />
            <stop offset="50%" stopColor="#22E1FF" />
            <stop offset="100%" stopColor="#0B61C2" />
          </linearGradient>
        </defs>
        <path
          d="M12 2L19 9L12 22L5 9L12 2Z"
          fill="url(#tg-crystal)"
          stroke="#06284F"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M12 2L19 9L12 10L12 2Z" fill="#FFFFFF" opacity="0.55" />
      </svg>
    );
  }
  if (tier === 'very_rare') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id="tg-purple" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F1A8FF" />
            <stop offset="48%" stopColor="#B06BFF" />
            <stop offset="100%" stopColor="#5D16B8" />
          </linearGradient>
        </defs>
        <path
          d="M7 4H17L21 10L12 21L3 10L7 4Z"
          fill="url(#tg-purple)"
          stroke="#2E0B57"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M7 4H17L14 10H10L7 4Z" fill="#FFFFFF" opacity="0.5" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="tg-gold" x1="4" y1="4" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF5B8" />
          <stop offset="50%" stopColor="#FFC83D" />
          <stop offset="100%" stopColor="#C76A00" />
        </linearGradient>
      </defs>
      {/* Mini crown on top */}
      <path
        d="M7 7L8.5 3L12 5.5L15.5 3L17 7Z"
        fill="#FFE36E"
        stroke="#5C3100"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Gold diamond */}
      <path
        d="M6.5 8.5H17.5L21 13L12 22L3 13L6.5 8.5Z"
        fill="url(#tg-gold)"
        stroke="#4D2900"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M6.5 8.5H17.5L15 13H9L6.5 8.5Z" fill="#FFFFFF" opacity="0.6" />
    </svg>
  );
}

/** Difficulty glossy 3D SVG icons: egg, bird, phoenix. */
export function DifficultyIcon({ difficulty, size = 22 }: { difficulty: Difficulty; size?: number }) {
  if (difficulty === 'easy') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id="di-egg" x1="6" y1="3" x2="22" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E6FFF5" />
            <stop offset="55%" stopColor="#54FFC4" />
            <stop offset="100%" stopColor="#0E9E6E" />
          </linearGradient>
        </defs>
        <path
          d="M14 3C9.2 3 5.5 11.2 5.5 16.5C5.5 21.8 9.2 25 14 25C18.8 25 22.5 21.8 22.5 16.5C22.5 11.2 18.8 3 14 3Z"
          fill="url(#di-egg)"
          stroke="#06402D"
          strokeWidth="1.8"
        />
        <ellipse cx="10.5" cy="11" rx="2.4" ry="4" transform="rotate(14 10.5 11)" fill="#FFFFFF" opacity="0.62" />
      </svg>
    );
  }
  if (difficulty === 'hard') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id="di-bird" x1="4" y1="5" x2="24" y2="23" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9AF6FF" />
            <stop offset="100%" stopColor="#126BE0" />
          </linearGradient>
        </defs>
        <path
          d="M4 17C6 9 12 5 21 7C19 10 19 12 22 14C17 20 10 22 4 17Z"
          fill="url(#di-bird)"
          stroke="#072852"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M21 7L25 8.5L21 10.5" fill="#FFC83D" stroke="#4D2A00" strokeWidth="1.3" strokeLinejoin="round" />
        <circle cx="16.5" cy="10.5" r="1.4" fill="#072852" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="di-phx" x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE675" />
          <stop offset="48%" stopColor="#FF3DA5" />
          <stop offset="100%" stopColor="#A11260" />
        </linearGradient>
      </defs>
      <path
        d="M14 2C11 6 11 9 13 11C9 10 6 7 4 4C3 11 6 17 11 20C9 21 8 23 8 25C12 24 14 22 14 22C14 22 16 24 20 25C20 23 19 21 17 20C22 17 25 11 24 4C22 7 19 10 15 11C17 9 17 6 14 2Z"
        fill="url(#di-phx)"
        stroke="#3D0826"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M14 10C12 13 12 17 14 19C16 17 16 13 14 10Z" fill="#FFF199" opacity="0.85" />
    </svg>
  );
}

/** UI Action glossy 3D SVG icons */
export function NestPlusIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M4 17C5 22 9 24 14 24C19 24 23 22 24 17C20 19 8 19 4 17Z"
        fill="#D9822B"
        stroke="#4A2500"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M6 19C10 21 18 21 22 19" stroke="#F8BD68" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="14" cy="11" r="7" fill="#FF66B9" stroke="#5E0838" strokeWidth="1.8" />
      <path d="M14 7.5V14.5M10.5 11H17.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function TicketIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="ui-tkt" x1="3" y1="6" x2="25" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF09A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <path
        d="M3 9C3 7.9 3.9 7 5 7H23C24.1 7 25 7.9 25 9V11.5C23.5 11.5 22.5 12.6 22.5 14C22.5 15.4 23.5 16.5 25 16.5V19C25 20.1 24.1 21 23 21H5C3.9 21 3 20.1 3 19V16.5C4.5 16.5 5.5 15.4 5.5 14C5.5 12.6 4.5 11.5 3 11.5V9Z"
        fill="url(#ui-tkt)"
        stroke="#4D2900"
        strokeWidth="1.8"
      />
      <path d="M10 10V18" stroke="#783F00" strokeWidth="1.5" strokeDasharray="2 2" />
      <circle cx="17.5" cy="14" r="2.5" fill="#FF3DA5" />
    </svg>
  );
}

export function HourglassIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M6 3H18M6 21H18" stroke="#FFC83D" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M7 3C7 8 12 10 12 12C12 14 7 16 7 21H17C17 16 12 14 12 12C12 10 17 8 17 3H7Z"
        fill="rgba(34,225,255,0.28)"
        stroke="#22E1FF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M9.5 19.5C9.8 17.6 11 16.5 12 16C13 16.5 14.2 17.6 14.5 19.5H9.5Z" fill="#FFC83D" />
    </svg>
  );
}

export function StampCheckIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="9.5" fill="#34F5B5" stroke="#06402D" strokeWidth="2" />
      <path d="M7.8 12.4L10.7 15.2L16.4 9.2" stroke="#063B29" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ExitDoorIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="3.5" y="3" width="11" height="18" rx="2" fill="#FF5E8A" stroke="#4D0A25" strokeWidth="1.8" />
      <circle cx="11.5" cy="12" r="1.2" fill="#FFF0F5" />
      <path d="M14 12H21M18 9L21 12L18 15" stroke="#FFD6E2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CrownIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`${className} shrink-0`}>
      <defs>
        <linearGradient id="ui-crown" x1="2" y1="4" x2="22" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF4A6" />
          <stop offset="55%" stopColor="#FFC83D" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <path
        d="M3 18L4.5 7L9.5 11.5L12 5L14.5 11.5L19.5 7L21 18H3Z"
        fill="url(#ui-crown)"
        stroke="#4D2900"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="3.5" y="17.5" width="17" height="3" rx="1" fill="#F59E0B" stroke="#4D2900" strokeWidth="1.4" />
      <circle cx="12" cy="13.5" r="1.4" fill="#FF3DA5" />
    </svg>
  );
}

export function GearIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="ui-gear" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#72F3FF" />
          <stop offset="100%" stopColor="#1B82D6" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.5L13.8 5.2L17 4.4L17.4 7.6L20.5 8.8L19.1 12L20.5 15.2L17.4 16.4L17 19.6L13.8 18.8L12 21.5L10.2 18.8L7 19.6L6.6 16.4L3.5 15.2L4.9 12L3.5 8.8L6.6 7.6L7 4.4L10.2 5.2L12 2.5Z"
        fill="url(#ui-gear)"
        stroke="#08284D"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3.4" fill="#140B2E" stroke="#FFFFFF" strokeWidth="1.4" />
    </svg>
  );
}

export function SoundIcon({ muted, size = 21 }: { muted: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M4 9H8L13 5V19L8 15H4V9Z"
        fill={muted ? '#8F9CB5' : '#22E1FF'}
        stroke={muted ? '#334155' : '#063B52'}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {muted ? (
        <path d="M16.5 9.5L21 14M21 9.5L16.5 14" stroke="#FF5E8A" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <>
          <path d="M16 9C17.2 10.6 17.2 13.4 16 15" stroke="#FFC83D" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18.8 6.8C21 9.6 21 14.4 18.8 17.2" stroke="#22E1FF" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** Matching glossy 3D Category SVG icon for any of the 51 categories. */
export function CategoryIcon({ categoryId, size = 22 }: { categoryId: string; size?: number }) {
  const id = categoryId.toLowerCase();

  // Sports / Football / Cricket / Basketball / Olympics
  if (/sport|olympic|soccer|football|basket|cricket|tennis/.test(id)) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <circle cx="12" cy="12" r="9.2" fill="#FFF8EC" stroke="#3B1D00" strokeWidth="1.7" />
        <path d="M12 7L15.8 9.8L14.3 14.2H9.7L8.2 9.8L12 7Z" fill="#1E1148" />
        <path d="M12 7V3M15.8 9.8L20 8.5M14.3 14.2L17 18.5M9.7 14.2L7 18.5M8.2 9.8L4 8.5" stroke="#1E1148" strokeWidth="1.4" />
        <circle cx="9" cy="6.5" r="1.4" fill="#FFFFFF" opacity="0.7" />
      </svg>
    );
  }
  // Film / TV / Anime / Comics
  if (/film|movie|tv|anime|comic/.test(id)) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <circle cx="12" cy="12" r="9.2" fill="#FF3DA5" stroke="#4D062C" strokeWidth="1.7" />
        <circle cx="12" cy="6.5" r="1.8" fill="#140B2E" />
        <circle cx="17" cy="12" r="1.8" fill="#140B2E" />
        <circle cx="12" cy="17.5" r="1.8" fill="#140B2E" />
        <circle cx="7" cy="12" r="1.8" fill="#140B2E" />
        <circle cx="12" cy="12" r="2.2" fill="#FFE07A" />
      </svg>
    );
  }
  // Music / Classical / Instruments
  if (/music|classical|instrument/.test(id)) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <path d="M10 17V6L19 4V15" stroke="#FFC83D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="7.5" cy="17.5" r="3.2" fill="#FF3DA5" stroke="#4D062C" strokeWidth="1.5" />
        <circle cx="16.5" cy="15.5" r="3.2" fill="#22E1FF" stroke="#063B52" strokeWidth="1.5" />
      </svg>
    );
  }
  // Science / Chemistry / Physics / Medicine / Space / Tech / Math
  if (/science|chem|phys|med|space|tech|math|invent/.test(id)) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <path d="M9 3H15M10 3V9L5 18.5C4.5 19.5 5.2 21 6.4 21H17.6C18.8 21 19.5 19.5 19 18.5L14 9V3" fill="#22E1FF" fillOpacity="0.28" stroke="#22E1FF" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M7.5 15H16.5L18.2 18.8C18.4 19.3 18 20 17.4 20H6.6C6 20 5.6 19.3 5.8 18.8L7.5 15Z" fill="#34F5B5" />
        <circle cx="11" cy="17.5" r="1" fill="#FFFFFF" />
      </svg>
    );
  }
  // Food / Fruit / Drink
  if (/food|fruit|drink/.test(id)) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <circle cx="12" cy="13.5" r="7.5" fill="#FF5E8A" stroke="#4D0A25" strokeWidth="1.6" />
        <path d="M12 6C12 3.8 14.5 2.5 16.5 3.5C15.5 5.8 13.8 6.5 12 6Z" fill="#34F5B5" stroke="#06402D" strokeWidth="1.3" />
        <ellipse cx="9.2" cy="11.2" rx="1.8" ry="2.8" transform="rotate(-15 9.2 11.2)" fill="#FFFFFF" opacity="0.55" />
      </svg>
    );
  }
  // Games / Chess / Video games
  if (/game|chess/.test(id)) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="3" y="7" width="18" height="11" rx="5.5" fill="#B06BFF" stroke="#2D0A59" strokeWidth="1.7" />
        <path d="M8 10.5V14.5M6 12.5H10" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        <circle cx="15.5" cy="11.5" r="1.2" fill="#FFC83D" />
        <circle cx="17.6" cy="13.6" r="1.2" fill="#22E1FF" />
      </svg>
    );
  }
  // Books / History / Myth / Art / Philosophy / Languages
  if (/lit|hist|myth|art|phil|lang|holiday/.test(id)) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <path d="M4 5.5C4 4.7 4.7 4 5.5 4H12V19.5H5.5C4.7 19.5 4 18.8 4 18V5.5Z" fill="#FFC83D" stroke="#4D2900" strokeWidth="1.6" />
        <path d="M20 5.5C20 4.7 19.3 4 18.5 4H12V19.5H18.5C19.3 19.5 20 18.8 20 18V5.5Z" fill="#FFE89E" stroke="#4D2900" strokeWidth="1.6" />
      </svg>
    );
  }
  // Nature / Animals / Birds / Oceans / Plants / Weather / Dino / Environment
  if (/animal|bird|ocean|plant|dino|weather|env/.test(id)) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <path d="M5 19C5 11 10 5 19.5 4.5C19.5 13 14 19 5 19Z" fill="#34F5B5" stroke="#06402D" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M5 19C9.5 14.5 13.5 10.5 18 6" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  // General (star-diamond mix)
  if (id === 'general') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <path d="M12 2.5L14.8 9L21.5 9.6L16.4 14L18 20.8L12 17.2L6 20.8L7.6 14L2.5 9.6L9.2 9L12 2.5Z" fill="#FFC83D" stroke="#4D2900" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M12 5L13.8 9.8L12 11L10.2 9.8L12 5Z" fill="#FFFFFF" opacity="0.65" />
      </svg>
    );
  }
  // Default: Globe (Geography, Capitals, Travel, Rivers, Mountains, Economy, etc.)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="cat-globe" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6AF3FF" />
          <stop offset="100%" stopColor="#1B6FD9" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="9.2" fill="url(#cat-globe)" stroke="#072852" strokeWidth="1.7" />
      <path d="M7.5 8.5C9.5 8.2 10.5 10 9.5 12C8.8 13.5 10.5 14.8 9 17.5C6.5 16.5 5 14.2 5 11.8C5 10.5 6.2 8.8 7.5 8.5Z" fill="#34F5B5" />
      <path d="M14 6.2C16.2 6.8 18.2 9 18.2 11.5C16.5 12 15.8 11 14.8 11.5C13.6 12.2 14.5 14.2 13 15.5C11.8 14 13.5 12 12.5 10C12 8.8 13 7 14 6.2Z" fill="#34F5B5" />
    </svg>
  );
}
