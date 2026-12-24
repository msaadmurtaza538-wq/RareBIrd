import { useEffect, useState } from 'react';
import { ArrowRight, Copy, ShieldCheck } from 'lucide-react';
import { TIER_LABELS, type PartySnapshot } from '../types/game';
import { AvatarGlyph } from './AvatarGlyph';
import {
  CrownIcon,
  ExitDoorIcon,
  HourglassIcon,
  TierGemIcon,
} from './arcade/ArcadeIcons';
import { MusicControls } from './arcade/MusicControls';

function AnimatedScore({ target, delta }: { target: number; delta: number }) {
  const start = Math.max(0, target - Math.max(0, delta));
  const [display, setDisplay] = useState(start);

  useEffect(() => {
    if (delta <= 0) {
      setDisplay(target);
      return;
    }
    const duration = 680;
    const startTime = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + (target - start) * eased));
      if (t < 1) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [target, delta, start]);

  return <>{display}</>;
}

interface RevealScreenProps {
  party: PartySnapshot;
  myPlayerId: string;
  serverClockOffsetMs: number;
  muted: boolean;
  onToggleMute: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onNextRound: () => void;
  onLeave: () => void;
  onCopyCode: () => void;
}

export function RevealScreen({
  party,
  myPlayerId,
  serverClockOffsetMs,
  muted,
  onToggleMute,
  musicEnabled,
  onToggleMusic,
  onNextRound,
  onLeave,
  onCopyCode,
}: RevealScreenProps) {
  const reveal = party.lastReveal;
  const [autoRemainingSec, setAutoRemainingSec] = useState(reveal?.revealDurationSec ?? 15);
  const [showGoldBurst, setShowGoldBurst] = useState(false);

  const hasMythic = Boolean(reveal?.rows.some((r) => r.tier === 'ultra_rare'));

  useEffect(() => {
    if (!hasMythic) return;
    setShowGoldBurst(true);
    const id = window.setTimeout(() => setShowGoldBurst(false), 1650);
    return () => window.clearTimeout(id);
  }, [hasMythic, reveal?.roundNumber]);

  useEffect(() => {
    if (!reveal) return;
    const update = () => {
      const serverNow = Date.now() + serverClockOffsetMs;
      const secs = Math.max(0, Math.ceil((reveal.revealEndsAt - serverNow) / 1000));
      setAutoRemainingSec(secs);
    };
    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [reveal, serverClockOffsetMs]);

  if (!reveal) return null;

  const isHost = party.hostId === myPlayerId;
  const isFinal = reveal.roundNumber >= reveal.totalRounds;
  const isSolo = party.mode === 'solo';
  const teamsEnabled = party.settings.teamsEnabled;

  return (
    <main className="min-h-dvh w-full flex flex-col p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      {/* Sweeping stage spotlight beams */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute -top-10 -left-16 w-[38vw] h-[115vh] anim-spotlight-left"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,200,61,0.34) 0%, rgba(255,200,61,0.06) 55%, transparent 100%)',
            clipPath: 'polygon(0% 0%, 28% 0%, 100% 100%, 40% 100%)',
          }}
        />
        <div
          className="absolute -top-10 -right-16 w-[38vw] h-[115vh] anim-spotlight-right"
          style={{
            background:
              'linear-gradient(180deg, rgba(34,225,255,0.3) 0%, rgba(34,225,255,0.05) 55%, transparent 100%)',
            clipPath: 'polygon(72% 0%, 100% 0%, 60% 100%, 0% 100%)',
          }}
        />
      </div>

      {/* Subtle dim + gold burst when a Mythic/Ultra Rare answer is revealed */}
      {showGoldBurst && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center bg-[#090418]/45 transition-opacity duration-500"
        >
          <div
            className="w-80 h-80 sm:w-[460px] sm:h-[460px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255,224,122,0.85) 0%, rgba(255,200,61,0.45) 38%, transparent 72%)',
              animation: 'rg-gold-burst 1550ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
        </div>
      )}

      <div className="w-full max-w-5xl mx-auto space-y-6 flex-1 relative z-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight rg-title-shimmer whitespace-nowrap">
              Round {reveal.roundNumber} Reveal
            </span>
            {!isSolo && (
              <button
                type="button"
                onClick={onCopyCode}
                aria-label="Copy party code"
                className="rg-btn-secondary !min-h-[36px] !px-2.5 !py-1 text-xs inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5 text-[#22E1FF]" />
                <span>{party.code}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              data-testid="reveal-auto-timer"
              className="font-display text-sm font-bold text-[#FFE899] bg-[#FFC83D]/18 border border-[#FFC83D]/45 px-3.5 py-2 rounded-2xl tabular-nums inline-flex items-center gap-1.5 whitespace-nowrap shadow-[0_0_16px_rgba(255,200,61,0.18)]"
            >
              <HourglassIcon size={17} />
              <span>{isFinal ? `Results in ${autoRemainingSec}s` : `Next in ${autoRemainingSec}s`}</span>
            </div>
            <MusicControls
              musicEnabled={musicEnabled}
              onToggleMusic={onToggleMusic}
              muted={muted}
              onToggleMute={onToggleMute}
              compact
            />
            <button
              type="button"
              onClick={onLeave}
              className="rg-btn-secondary inline-flex items-center gap-1.5 text-sm text-[#FFD1E0]"
            >
              <ExitDoorIcon size={18} />
              <span className="hidden sm:inline">Leave</span>
            </button>
          </div>
        </div>

        <section className="rg-surface p-5 sm:p-6 space-y-2 border-[#22E1FF]/40">
          <p className="text-xs font-mono font-bold text-[#FFC83D]">
            Round {reveal.roundNumber} of {reveal.totalRounds}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {reveal.prompt}
          </h1>
          {reveal.hint && (
            <p className="text-sm font-semibold text-[var(--rg-ink-muted)]">
              {reveal.hint}
            </p>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Answer breakdown + single example answer */}
          <div className="lg:col-span-7 space-y-6">
            <section className="rg-surface p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-white">Answers revealed</h2>
              {reveal.rows.length === 0 ? (
                <p className="text-sm font-semibold text-[var(--rg-ink-muted)] py-6 text-center border-2 border-dashed border-white/15 rounded-2xl">
                  No accepted answers were submitted this round.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {reveal.rows.map((row, idx) => {
                    const isMythic = row.tier === 'ultra_rare';
                    const isShared = row.isShared;
                    return (
                      <li
                        key={row.answerId}
                        className={`relative overflow-hidden rounded-2xl p-3.5 border flex items-center justify-between gap-4 anim-card-flip-in ${
                          isMythic
                            ? 'bg-gradient-to-r from-[#FFC83D]/24 via-[#FF3DA5]/16 to-[#2A195E]/85 border-[#FFC83D] shadow-[0_0_22px_rgba(255,200,61,0.3)]'
                            : row.tier === 'very_rare'
                              ? 'bg-[#B06BFF]/16 border-[#B06BFF]/55'
                              : row.tier === 'rare'
                                ? 'bg-[#22E1FF]/14 border-[#22E1FF]/45'
                                : 'bg-[#0F092A]/80 border-white/14'
                        }`}
                        style={{ animationDelay: `${Math.min(idx, 10) * 85}ms` }}
                      >
                        {/* Shared answer crack seam visual */}
                        {isShared && (
                          <svg
                            viewBox="0 0 12 64"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-1/2 top-0 h-full w-3 -translate-x-1/2 opacity-55"
                            style={{ animation: 'rg-crack-flash 450ms ease-out both' }}
                          >
                            <path
                              d="M6 0L3 18L9 32L3 46L7 64"
                              fill="none"
                              stroke="#FF3DA5"
                              strokeWidth="2"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}

                        <div className="flex items-center gap-3 min-w-0 relative z-10">
                          <TierGemIcon tier={row.tier} size={24} />
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-display text-base font-bold text-white truncate">
                              {row.canonical}
                            </div>
                            <div className="text-xs font-bold text-[var(--rg-ink-muted)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span
                                className={
                                  isMythic
                                    ? 'text-[#FFC83D]'
                                    : row.tier === 'very_rare'
                                      ? 'text-[#D4A9FF]'
                                      : row.tier === 'rare'
                                        ? 'text-[#22E1FF]'
                                        : 'text-[#CBD5E1]'
                                }
                              >
                                {TIER_LABELS[row.tier]}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{row.playerNames.join(', ')}</span>
                              {row.sameTeamProtected && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1 text-[#34F5B5]">
                                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                    Protected (same team)
                                  </span>
                                </>
                              )}
                              {isShared && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#FF78C2]">Shared (half points)</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="font-display text-lg font-bold text-[#34F5B5] tabular-nums shrink-0 relative z-10 drop-shadow-[0_0_8px_rgba(52,245,181,0.35)]">
                          +{row.awardedPoints}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Exactly 1 example answer without rarity label */}
            {reveal.sampleAnswers && reveal.sampleAnswers.length > 0 && (
              <section
                data-testid="sample-answers"
                className="rg-surface p-5 sm:p-6 space-y-2.5"
              >
                <h2 className="font-display text-base font-bold text-white">Example answer</h2>
                <div className="px-4 py-3 rounded-2xl bg-[#0F092A]/80 border border-[#22E1FF]/30">
                  <span className="font-display text-base font-bold text-[#CCF7FF]">
                    {reveal.sampleAnswers[0].canonical}
                  </span>
                </div>
              </section>
            )}
          </div>

          {/* Leaderboards with count-up scores & crown drop */}
          <div className="lg:col-span-5 space-y-6">
            {teamsEnabled && reveal.teamLeaderboard.length > 0 && (
              <section className="rg-surface p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-white">Team standings</h2>
                <ol className="space-y-2.5">
                  {reveal.teamLeaderboard.map((team, idx) => {
                    const roundPts = reveal.teamRoundPoints[team.teamId] ?? 0;
                    const tColor = team.teamId === 'team-blue' ? '#22E1FF' : '#FFC83D';
                    return (
                      <li
                        key={team.teamId}
                        className="rounded-2xl p-3 bg-[#0F092A]/80 border flex items-center justify-between gap-3 transition-transform duration-500"
                        style={{
                          borderColor: idx === 0 ? '#FFC83D' : `${tColor}55`,
                          boxShadow: idx === 0 ? '0 0 18px rgba(255,200,61,0.22)' : undefined,
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-sm font-extrabold text-[var(--rg-ink-muted)] w-5 tabular-nums flex items-center justify-center">
                            {idx === 0 ? <CrownIcon size={20} className="anim-crown-drop" /> : `${idx + 1}.`}
                          </span>
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0"
                            style={{ backgroundColor: tColor, boxShadow: `0 0 8px ${tColor}` }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-display text-sm font-bold text-white truncate">
                              {team.name}
                            </div>
                            <div className="text-xs font-bold text-[#34F5B5] tabular-nums">
                              +{roundPts} this round
                            </div>
                          </div>
                        </div>
                        <div className="font-mono text-lg font-extrabold text-white tabular-nums">
                          <AnimatedScore target={team.score} delta={roundPts} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}

            <section className="rg-surface p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-white">Leaderboard</h2>
              <ol className="space-y-2.5">
                {reveal.leaderboard.map((p, idx) => {
                  const roundPts = reveal.roundPointsByPlayer[p.id] ?? 0;
                  const team = teamsEnabled ? party.teamScores.find((t) => t.teamId === p.teamId) : null;
                  const isLeader = idx === 0;
                  return (
                    <li
                      key={p.id}
                      className={`rounded-2xl p-3 border flex items-center justify-between gap-3 transition-transform duration-500 ${
                        isLeader
                          ? 'bg-gradient-to-r from-[#FFC83D]/22 to-[#1B1047]/90 border-[#FFC83D] shadow-[0_0_20px_rgba(255,200,61,0.22)]'
                          : 'bg-[#0F092A]/80 border-white/12'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-sm font-extrabold text-[var(--rg-ink-muted)] w-6 tabular-nums flex items-center justify-center shrink-0">
                          {isLeader ? <CrownIcon size={20} className="anim-crown-drop" /> : `${idx + 1}.`}
                        </span>
                        <AvatarGlyph avatarId={p.avatarId} size="sm" animated={isLeader} />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-white truncate flex items-center gap-1.5">
                            {team && (
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: team.teamId === 'team-blue' ? '#22E1FF' : '#FFC83D' }}
                                aria-label={team.name}
                              />
                            )}
                            <span className="truncate">{p.nickname}</span>
                          </div>
                          <div className="text-xs font-bold text-[#34F5B5] tabular-nums">+{roundPts} this round</div>
                        </div>
                      </div>
                      <div className="font-mono text-lg font-extrabold text-white tabular-nums">
                        <AnimatedScore target={p.score} delta={roundPts} />
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="pt-2">
                {isHost ? (
                  <button
                    type="button"
                    onClick={onNextRound}
                    className="rg-btn-pink rg-sweep w-full inline-flex items-center justify-center gap-2 text-base"
                  >
                    <span>{isFinal ? 'View final results' : 'Next round now'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                ) : (
                  <p className="text-sm font-semibold text-[var(--rg-ink-muted)] text-center tabular-nums">
                    {isFinal
                      ? `Showing final results in ${autoRemainingSec}s...`
                      : `Next round starts automatically in ${autoRemainingSec}s...`}
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
