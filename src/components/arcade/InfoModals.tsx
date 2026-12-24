import { useEffect } from 'react';
import {
  BookOpen,
  Lightbulb,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  FileText,
} from 'lucide-react';
import { TIER_LABELS } from '../../types/game';
import { TierGemIcon } from './ArcadeIcons';

export type InfoModalType = 'howto' | 'privacy' | 'terms';

interface InfoModalProps {
  type: InfoModalType | null;
  onClose: () => void;
}

export const CREATOR_INFO = {
  name: 'Muhammad Saad Murtaza',
  shortName: 'Muhammad Saad',
  role: 'Aspiring Software Engineer · NUST',
  githubHandle: 'msaadmurtaza538-wq',
  githubUrl: 'https://github.com/msaadmurtaza538-wq',
  linkedinUrl: 'https://www.linkedin.com/in/muhammad-saad-murtaza-3a971b447',
  email: 'msaadmurtaza538@gmail.com',
};

export function InfoModal({ type, onClose }: InfoModalProps) {
  useEffect(() => {
    if (!type) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [type, onClose]);

  if (!type) return null;

  const title =
    type === 'howto'
      ? 'How to Play RareBird'
      : type === 'privacy'
        ? 'Privacy Policy'
        : 'Terms of Use';

  const Icon = type === 'howto' ? BookOpen : type === 'privacy' ? ShieldCheck : FileText;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#070316]/78 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rb-info-modal-title"
      onClick={onClose}
    >
      <div
        className="rg-surface w-full max-w-xl max-h-[86dvh] flex flex-col overflow-hidden border-[#22E1FF]/45 shadow-[0_24px_60px_rgba(0,0,0,0.72),0_0_32px_rgba(34,225,255,0.2)] anim-answer-fly"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/12 bg-[#0F082A]/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#22E1FF]/25 to-[#FF3DA5]/25 border border-[#22E1FF]/40 flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5 text-[#22E1FF]" aria-hidden="true" />
            </span>
            <h2
              id="rb-info-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-white truncate"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rg-btn-secondary !min-h-[38px] !w-[38px] !p-0 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-5 overflow-y-auto space-y-4 text-sm text-[var(--rg-ink-muted)] font-semibold leading-relaxed">
          {type === 'howto' && (
            <>
              <p className="text-white/95">
                Every round gives you a prompt across 51 trivia categories. Type as many valid
                answers as you can before the timer hits zero — <strong className="text-[#FFC83D]">rarer correct answers earn much bigger points.</strong>
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    { tier: 'common', pts: '1000', color: 'text-[#D3DCF0]' },
                    { tier: 'rare', pts: '3000', color: 'text-[#22E1FF]' },
                    { tier: 'very_rare', pts: '5000', color: 'text-[#C894FF]' },
                    { tier: 'ultra_rare', pts: '8000', color: 'text-[#FFC83D]' },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.tier}
                    className="rounded-2xl bg-[#0C0620]/80 border border-white/12 p-3 flex flex-col items-center gap-1"
                  >
                    <TierGemIcon tier={item.tier} size={24} />
                    <span className={`font-mono text-sm font-extrabold tabular-nums ${item.color}`}>
                      {item.pts}
                    </span>
                    <span className="text-xs font-bold text-white">{TIER_LABELS[item.tier]}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#FFC83D] shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    <strong className="text-white">Shared answers split points:</strong> If two
                    opponents submit the same answer, its points are cut in half — think outside the
                    box to keep the full score.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users className="w-4 h-4 text-[#22E1FF] shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    <strong className="text-white">Solo &amp; Team Play:</strong> Jump straight into{' '}
                    <span className="text-white">Quick Play</span> solo, or create/join a party for
                    2–12 players (even mid-round). In Team Mode, the host creates two teams (1–4
                    players each) — teammates <span className="text-[#34F5B5]">never</span> reduce
                    each other&apos;s points.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Lightbulb className="w-4 h-4 text-[#FFC83D] shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    <strong className="text-white">Hints &amp; Reveal:</strong> Tap{' '}
                    <span className="text-white">Hint</span> during a round if a prompt feels
                    unclear. After each round ends, an automatic 15-second reveal shows the scores
                    and a sample accepted answer before moving on.
                  </p>
                </div>
              </div>
            </>
          )}

          {type === 'privacy' && (
            <>
              <p className="text-xs font-mono text-[#22E1FF]">Last updated: December 2026</p>
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-white">1. What We Store</h3>
                <p>
                  RareBird stores your chosen nickname and bird avatar locally in your browser
                  (<span className="text-white">localStorage</span>) so you do not have to re-enter
                  them when refreshing the page. During gameplay, party rooms, submitted answers,
                  and match scores are processed on our game server and persisted in Cloud Firestore
                  to run live matches and leaderboards.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-white">
                  2. No Accounts or Sensitive Data
                </h3>
                <p>
                  We do not collect passwords, payment details, precise location data, or
                  third-party advertising profiles. RareBird is designed for quick, account-free
                  trivia play.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-white">
                  3. Security &amp; Abuse Prevention
                </h3>
                <p>
                  Rate limiting and input validation are applied server-side to protect the game
                  from spam, denial-of-service attempts, and malformed requests.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-white">4. Contact</h3>
                <p>
                  For privacy questions, feedback, or data-removal requests, contact{' '}
                  <a
                    href={`mailto:${CREATOR_INFO.email}`}
                    className="text-[#22E1FF] hover:underline font-bold"
                  >
                    {CREATOR_INFO.email}
                  </a>
                  .
                </p>
              </div>
            </>
          )}

          {type === 'terms' && (
            <>
              <p className="text-xs font-mono text-[#22E1FF]">Last updated: December 2026</p>
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-white">1. Fair Play &amp; Conduct</h3>
                <p>
                  Please choose respectful, unique nicknames (4–11 characters) and team names.
                  Attempting to disrupt live parties, spam requests, exploit scoring, or bypass
                  server protections is not permitted.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-white">2. Game Availability</h3>
                <p>
                  RareBird is provided for entertainment &ldquo;as is.&rdquo; Trivia questions,
                  accepted answer lists, and rarity tiers may be updated over time to improve
                  accuracy and gameplay balance.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-white">3. Ownership &amp; Credit</h3>
                <p>
                  RareBird was designed and built by{' '}
                  <span className="text-white">{CREATOR_INFO.name}</span>. All original artwork,
                  branding, and game interface elements belong to the project creator.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-white">4. Contact</h3>
                <p>
                  Questions about these terms can be sent to{' '}
                  <a
                    href={`mailto:${CREATOR_INFO.email}`}
                    className="text-[#22E1FF] hover:underline font-bold"
                  >
                    {CREATOR_INFO.email}
                  </a>
                  .
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer action */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-white/12 bg-[#0F082A]/70 shrink-0">
          <a
            href={`mailto:${CREATOR_INFO.email}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--rg-ink-muted)] hover:text-[#22E1FF] transition-colors truncate"
          >
            <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{CREATOR_INFO.email}</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rg-btn-cyan !min-h-[38px] !px-5 !py-1.5 text-sm shrink-0"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
