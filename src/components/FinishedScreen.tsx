import { useEffect, useMemo, useState } from 'react';
import { Award, Medal, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import type { PartySnapshot } from '../types/game';
import { AvatarGlyph } from './AvatarGlyph';
import { BirdLogo } from './arcade/BirdLogo';
import { CircularLightning } from './arcade/CircularLightning';
import { CrownIcon, ExitDoorIcon } from './arcade/ArcadeIcons';
import { MusicControls } from './arcade/MusicControls';

function AnimatedScore({ target, duration = 900 }: { target: number; duration?: number }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || target <= 0) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let rafId = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, duration]);

  return <>{value.toLocaleString()}</>;
}

interface FinishedScreenProps {
  party: PartySnapshot;
  myPlayerId: string;
  muted: boolean;
  onToggleMute: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onRematch: () => void;
  onLeave: () => void;
}

export function FinishedScreen({
  party,
  myPlayerId,
  muted,
  onToggleMute,
  musicEnabled,
  onToggleMusic,
  onRematch,
  onLeave,
}: FinishedScreenProps) {
  const isHost = party.hostId === myPlayerId;
  const isSolo = party.mode === 'solo';
  const teamsEnabled = party.settings.teamsEnabled && party.teamScores.length > 0;
  const rankedTeams = [...party.teamScores].sort((a, b) => b.score - a.score);
  const winningTeam = teamsEnabled ? rankedTeams[0] : null;
  const ranked = [...party.players].sort((a, b) => b.score - a.score || a.joinedAt - b.joinedAt);
  const winner = ranked[0];
  const podium = [ranked[1], ranked[0], ranked[2]];

  const confetti = useMemo(() => {
    const colors = ['#22E1FF', '#FF3DA5', '#FFC83D', '#34F5B5', '#B06BFF'];
    return Array.from({ length: 38 }, (_, i) => ({
      id: i,
      left: (i * 13.7 + 3) % 96,
      delay: (i * 0.17) % 3.2,
      duration: 3.1 + (i % 4) * 0.65,
      color: colors[i % colors.length],
      size: i % 3 === 0 ? 11 : 7,
    }));
  }, []);

  return (
    <main className="min-h-dvh w-full flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Top-right live audio controls */}
      <div className="fixed top-4 right-4 z-30">
        <MusicControls
          musicEnabled={musicEnabled}
          onToggleMusic={onToggleMusic}
          muted={muted}
          onToggleMute={onToggleMute}
          compact
        />
      </div>

      {/* Celebratory neon confetti */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {confetti.map((c) => (
          <span
            key={c.id}
            className="absolute top-0 rounded-sm"
            style={{
              left: `${c.left}%`,
              width: `${c.size}px`,
              height: `${c.size * 1.4}px`,
              backgroundColor: c.color,
              boxShadow: `0 0 8px ${c.color}`,
              animation: `rg-confetti-fall ${c.duration}s linear ${c.delay}s infinite`,
            }}
          />
        ))}
      </div>

      <section className="rg-surface rg-card-beam w-full max-w-2xl p-5 sm:p-8 space-y-6 relative z-10 border-[#FFC83D]/55 shadow-[0_18px_50px_rgba(0,0,0,0.6),0_0_38px_rgba(255,200,61,0.22)]">
        {/* Celebrating Mascot + 60fps Orbiting Circular Lightning Halo */}
        <div className="space-y-2 text-center flex flex-col items-center relative">
          <div className="relative flex items-center justify-center w-[164px] h-[164px]">
            <CircularLightning size={164} variant="gold" className="absolute inset-0 m-auto" />
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-full opacity-35 anim-orbit-spin-slow pointer-events-none"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg, rgba(255,200,61,0.45) 0deg 14deg, transparent 14deg 36deg)',
                maskImage: 'radial-gradient(circle, #000 28%, transparent 72%)',
                WebkitMaskImage: 'radial-gradient(circle, #000 28%, transparent 72%)',
              }}
            />
            <BirdLogo size={96} animate celebrate className="relative z-10" />
          </div>
          <p className="text-xs font-mono font-bold text-[#22E1FF]">
            {isSolo ? 'RareBird · Quick Play complete' : `RareBird · Party ${party.code} complete`}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight rg-title-shimmer">
            {isSolo
              ? (
                <>
                  <AnimatedScore target={winner?.score ?? 0} /> points
                </>
              )
              : winningTeam
                ? `${winningTeam.name} wins!`
                : `${winner?.nickname ?? 'Winner'} wins!`}
          </h1>
        </div>

        {/* Championship 3D Rising Podium (Top 3) */}
        {!isSolo && ranked.length >= 2 && (
          <div
            data-testid="top3-podium"
            className="relative rounded-3xl border border-[#FFC83D]/35 bg-gradient-to-b from-[#1F114F]/85 via-[#130934]/90 to-[#0C0524]/95 px-2.5 sm:px-5 pt-7 pb-0 overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_32px_rgba(0,0,0,0.45)]"
          >
            {/* Stage overhead spotlights */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 w-[52%] h-full opacity-45"
              style={{
                background: 'linear-gradient(180deg, rgba(255,200,61,0.55) 0%, rgba(255,200,61,0.08) 55%, transparent 100%)',
                clipPath: 'polygon(30% 0%, 70% 0%, 100% 100%, 0% 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 left-[2%] w-[36%] h-full opacity-25"
              style={{
                background: 'linear-gradient(180deg, rgba(190,225,255,0.45) 0%, transparent 72%)',
                clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 right-[2%] w-[36%] h-full opacity-25"
              style={{
                background: 'linear-gradient(180deg, rgba(255,155,80,0.45) 0%, transparent 72%)',
                clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
              }}
            />

            <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-4 items-end">
              {podium.map((player, slot) => {
                const rank = slot === 1 ? 1 : slot === 0 ? 2 : 3;
                if (!player) return <div key={`empty-${slot}`} />;
                const heightCls = rank === 1 ? 'h-36 sm:h-44' : rank === 2 ? 'h-28 sm:h-32' : 'h-[88px] sm:h-[104px]';
                const titleText = rank === 1 ? 'Champion' : rank === 2 ? 'Runner-Up' : 'Bronze Star';
                const pedestalStyle =
                  rank === 1
                    ? 'from-[#FFF1A8] via-[#FFC83D] to-[#C26E00] text-[#2B1600] border-[#FFF7CE] shadow-[0_-4px_26px_rgba(255,200,61,0.42),inset_0_2px_0_rgba(255,255,255,0.75)]'
                    : rank === 2
                      ? 'from-[#EEF5FF] via-[#9EB9DA] to-[#4A688A] text-[#0E2036] border-[#F4F9FF] shadow-[0_-3px_18px_rgba(180,215,255,0.28),inset_0_2px_0_rgba(255,255,255,0.75)]'
                      : 'from-[#FFD0A3] via-[#D07338] to-[#7D3A13] text-[#2E1100] border-[#FFE1C2] shadow-[0_-3px_16px_rgba(235,130,60,0.26),inset_0_2px_0_rgba(255,255,255,0.6)]';
                return (
                  <div key={player.id} className="flex flex-col items-center gap-2 min-w-0">
                    <div className="flex flex-col items-center gap-1 relative">
                      {rank === 1 ? (
                        <CrownIcon size={34} className="anim-crown-drop -mb-2 z-20 drop-shadow-[0_0_10px_rgba(255,200,61,0.8)]" />
                      ) : (
                        <span
                          className={`inline-flex items-center gap-0.5 text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded-full border ${
                            rank === 2
                              ? 'bg-[#D7E6FA]/20 border-[#D7E6FA]/60 text-[#E6F1FF]'
                              : 'bg-[#F7B277]/20 border-[#F7B277]/60 text-[#FFE0C2]'
                          }`}
                        >
                          <Medal className="w-3 h-3" />
                          {rank === 2 ? '2nd' : '3rd'}
                        </span>
                      )}
                      <div className={rank === 1 ? 'relative p-1 rounded-full bg-gradient-to-tr from-[#FFC83D] via-[#FFF6B8] to-[#22E1FF] shadow-[0_0_24px_rgba(255,200,61,0.55)]' : ''}>
                        <AvatarGlyph avatarId={player.avatarId} size={rank === 1 ? 'lg' : 'md'} animated={rank === 1} />
                        {rank === 1 && (
                          <Sparkles
                            className="w-4 h-4 text-[#FFF4B0] absolute -top-1 -right-1 animate-pulse pointer-events-none"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <span className="font-display text-xs sm:text-sm font-bold text-white truncate max-w-[100px] sm:max-w-[125px] text-center">
                        {player.nickname}
                      </span>
                      <span
                        className={`text-[10px] sm:text-[11px] font-display font-bold leading-none ${
                          rank === 1 ? 'text-[#FFE07A]' : rank === 2 ? 'text-[#D7E6FA]' : 'text-[#FFC594]'
                        }`}
                      >
                        {titleText}
                      </span>
                    </div>

                    <div
                      className={`w-full ${heightCls} rounded-t-2xl border-t-2 border-x-2 bg-gradient-to-b ${pedestalStyle} flex flex-col items-center justify-center p-2 anim-podium-rise relative overflow-hidden rg-sweep`}
                      style={{ animationDelay: `${rank === 1 ? 200 : rank === 2 ? 100 : 0}ms` }}
                    >
                      {rank === 1 ? (
                        <Trophy className="w-5 h-5 sm:w-6 sm:h-6 mb-0.5 text-[#5E3400] drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]" aria-hidden="true" />
                      ) : null}
                      <span className="font-display text-3xl sm:text-4xl font-extrabold leading-none tracking-tight">
                        #{rank}
                      </span>
                      <span className="font-mono text-xs sm:text-sm font-extrabold tabular-nums mt-1.5 px-2 py-0.5 rounded-full bg-black/15">
                        <AnimatedScore target={player.score} duration={rank === 1 ? 1150 : 900} /> pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {teamsEnabled && (
          <div className="space-y-2.5">
            <h2 className="font-display text-sm font-bold text-[var(--rg-ink-muted)]">Team standings</h2>
            <ol className="space-y-2">
              {rankedTeams.map((team, idx) => {
                const tColor = team.teamId === 'team-blue' ? '#22E1FF' : '#FFC83D';
                return (
                  <li
                    key={team.teamId}
                    className="rounded-2xl p-3 bg-[#0F092A]/80 border flex items-center justify-between gap-3"
                    style={{ borderColor: idx === 0 ? '#FFC83D' : `${tColor}55` }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-sm font-extrabold text-[var(--rg-ink-muted)] w-6 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: tColor, boxShadow: `0 0 8px ${tColor}` }}
                        aria-hidden="true"
                      />
                      <span className="font-display text-base font-bold text-white truncate">
                        {team.name}
                      </span>
                    </div>
                    <span className="font-mono text-lg font-extrabold text-white tabular-nums">
                      {team.score} pts
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        <div className="space-y-2.5">
          {teamsEnabled && (
            <h2 className="font-display text-sm font-bold text-[var(--rg-ink-muted)]">Player standings</h2>
          )}
          <ol className="space-y-2">
            {ranked.map((p, idx) => {
              const team = teamsEnabled ? party.teamScores.find((t) => t.teamId === p.teamId) : null;
              return (
                <li
                  key={p.id}
                  className={`rounded-2xl p-3 border flex items-center justify-between gap-3 ${
                    idx === 0
                      ? 'bg-[#FFC83D]/18 border-[#FFC83D]/70'
                      : 'bg-[#0F092A]/75 border-white/12'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-sm font-extrabold text-[var(--rg-ink-muted)] w-6 tabular-nums flex items-center justify-center">
                      {idx === 0 ? <CrownIcon size={20} /> : `#${idx + 1}`}
                    </span>
                    <AvatarGlyph avatarId={p.avatarId} size="md" />
                    <span className="font-display text-base font-bold text-white truncate flex items-center gap-1.5">
                      {team && (
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: team.teamId === 'team-blue' ? '#22E1FF' : '#FFC83D' }}
                          aria-label={team.name}
                        />
                      )}
                      <span className="truncate">{p.nickname}</span>
                      {p.id === myPlayerId && (
                        <span className="text-xs font-bold text-[#22E1FF]">(you)</span>
                      )}
                    </span>
                  </div>
                  <span className="font-mono text-lg font-extrabold text-white tabular-nums">
                    {p.score} pts
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        {party.awards.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-sm font-bold text-[var(--rg-ink-muted)]">Match awards</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {party.awards.map((award) => (
                <div
                  key={award.id}
                  className="rounded-2xl bg-gradient-to-b from-[#2A195E]/90 to-[#140B33]/90 border border-[#FFC83D]/40 p-3.5 space-y-1 shadow-[0_4px_0_rgba(0,0,0,0.45)]"
                >
                  <div className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-[#FFC83D]">
                    <Award className="w-4 h-4" />
                    <span>{award.title}</span>
                  </div>
                  <div className="font-display text-base font-bold text-white">{award.playerName}</div>
                  <div className="text-xs font-semibold text-[var(--rg-ink-muted)]">{award.detail}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {isHost ? (
            <button
              type="button"
              onClick={onRematch}
              className="rg-btn-pink rg-sweep flex-1 inline-flex items-center justify-center gap-2 text-lg"
            >
              <RotateCcw className="w-5 h-5" />
              <span>{isSolo ? 'Play again' : 'Rematch'}</span>
            </button>
          ) : (
            <p className="text-sm font-semibold text-[var(--rg-ink-muted)] flex-1 flex items-center justify-center sm:justify-start">
              Waiting for host to start a rematch...
            </p>
          )}
          <button
            type="button"
            onClick={onLeave}
            className="rg-btn-secondary inline-flex items-center justify-center gap-2 text-[#FFD1E0]"
          >
            <ExitDoorIcon size={18} />
            <span>Back to home</span>
          </button>
        </div>
      </section>
    </main>
  );
}
