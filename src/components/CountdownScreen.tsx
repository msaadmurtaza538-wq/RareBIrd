import { useEffect, useMemo, useRef, useState } from 'react';
import type { PartySnapshot } from '../types/game';
import { playSfx } from '../utils/sound';
import { BirdLogo } from './arcade/BirdLogo';
import { AvatarGlyph } from './AvatarGlyph';
import { DifficultyIcon } from './arcade/ArcadeIcons';
import { MusicControls } from './arcade/MusicControls';

interface CountdownScreenProps {
  party: PartySnapshot;
  serverClockOffsetMs: number;
  muted: boolean;
  onToggleMute: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
}

type BeatKey = '3' | '2' | '1' | 'START';

function getBeatMeta(beat: BeatKey) {
  switch (beat) {
    case '3':
      return {
        label: '3',
        color: '#22E1FF',
        glow: 'rgba(34,225,255,0.75)',
        ring: 'border-[#22E1FF]',
        textGrad: 'from-[#A5F3FF] via-[#22E1FF] to-[#3B82F6]',
        sub: 'LOCK IN',
      };
    case '2':
      return {
        label: '2',
        color: '#FFC83D',
        glow: 'rgba(255,200,61,0.8)',
        ring: 'border-[#FFC83D]',
        textGrad: 'from-[#FFF4BD] via-[#FFC83D] to-[#F97316]',
        sub: 'THINK RARE',
      };
    case '1':
      return {
        label: '1',
        color: '#FF3DA5',
        glow: 'rgba(255,61,165,0.85)',
        ring: 'border-[#FF3DA5]',
        textGrad: 'from-[#FFD1EA] via-[#FF3DA5] to-[#B06BFF]',
        sub: 'READY TO FLY',
      };
    case 'START':
      return {
        label: 'START!',
        color: '#34F5B5',
        glow: 'rgba(52,245,181,0.9)',
        ring: 'border-[#34F5B5]',
        textGrad: 'from-[#22E1FF] via-[#FFC83D] to-[#FF3DA5]',
        sub: 'TYPE FAST!',
      };
  }
}

export function CountdownScreen({
  party,
  serverClockOffsetMs,
  muted,
  onToggleMute,
  musicEnabled,
  onToggleMusic,
}: CountdownScreenProps) {
  const countdown = party.countdown;
  const endsAt = countdown?.countdownEndsAt ?? Date.now() + 3000;
  const [msLeft, setMsLeft] = useState<number>(() =>
    Math.max(0, endsAt - (Date.now() + serverClockOffsetMs))
  );
  const lastBeatRef = useRef<BeatKey | null>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const remaining = Math.max(0, endsAt - (Date.now() + serverClockOffsetMs));
      setMsLeft(remaining);
      if (remaining > 0) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [endsAt, serverClockOffsetMs]);

  const beat: BeatKey =
    msLeft > 2800 ? '3' : msLeft > 1800 ? '2' : msLeft > 800 ? '1' : 'START';

  useEffect(() => {
    if (lastBeatRef.current === beat) return;
    lastBeatRef.current = beat;
    if (beat === '3') playSfx('countdown_3', muted);
    else if (beat === '2') playSfx('countdown_2', muted);
    else if (beat === '1') playSfx('countdown_1', muted);
    else playSfx('countdown_go', muted);
  }, [beat, muted]);

  const meta = getBeatMeta(beat);

  const sparks = useMemo(
    () =>
      Array.from({ length: beat === 'START' ? 18 : 12 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / (beat === 'START' ? 18 : 12);
        const dist = beat === 'START' ? 155 + (i % 3) * 45 : 110 + (i % 2) * 38;
        return {
          id: i,
          tx: `${Math.round(Math.cos(angle) * dist)}px`,
          ty: `${Math.round(Math.sin(angle) * dist)}px`,
          color: i % 3 === 0 ? '#22E1FF' : i % 3 === 1 ? '#FF3DA5' : '#FFC83D',
          size: beat === 'START' ? 10 : 7,
        };
      }),
    [beat]
  );

  return (
    <main className="min-h-dvh w-full flex flex-col justify-between px-4 py-6 sm:p-8 relative overflow-hidden">
      {/* Top bar with audio controls */}
      <header className="w-full max-w-4xl mx-auto flex items-center justify-between relative z-20">
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-[#20134D]/80 border border-[#22E1FF]/35 backdrop-blur-md">
          <span className="font-display text-sm font-bold text-[#FFC83D] uppercase tracking-wider">
            Round {countdown?.roundNumber ?? party.currentRound} of{' '}
            {countdown?.totalRounds ?? party.settings.totalRounds}
          </span>
        </div>
        <MusicControls
          musicEnabled={musicEnabled}
          onToggleMusic={onToggleMusic}
          muted={muted}
          onToggleMute={onToggleMute}
          compact
        />
      </header>

      {/* Flying mascot jet-boost streak */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[24%] left-0 z-10 anim-bird-swoop flex items-center"
      >
        <div
          className="h-3 w-36 -mr-6 rounded-full opacity-75 blur-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,61,165,0.6) 45%, rgba(34,225,255,0.95) 100%)',
          }}
        />
        <BirdLogo size={68} />
      </div>

      {/* Center cinematic countdown arena */}
      <section className="flex-1 flex flex-col items-center justify-center relative z-20 my-6">
        {/* Category / Difficulty kinetic banner */}
        <div className="anim-banner-slide mb-8 flex flex-wrap items-center justify-center gap-3 px-6 py-3 rounded-3xl rg-surface border-[#22E1FF]/45 shadow-[0_12px_36px_rgba(0,0,0,0.45),0_0_28px_rgba(34,225,255,0.22)]">
          <span className="font-display text-lg sm:text-2xl font-bold text-white tracking-tight">
            {countdown?.categoryName ?? 'Get Ready'}
          </span>
          <span className="h-5 w-px bg-white/20" />
          <span className="inline-flex items-center gap-1.5 font-display text-sm sm:text-base font-bold uppercase tracking-wider text-[#FFC83D]">
            <DifficultyIcon
              difficulty={countdown?.difficulty ?? party.settings.difficulty}
              size={22}
            />
            {countdown?.difficulty ?? party.settings.difficulty}
          </span>
        </div>

        {/* Concentric shockwave & orbiting halo stage */}
        <div className="relative flex items-center justify-center w-64 h-64 sm:w-80 sm:h-80">
          {/* Slow orbiting dashed neon ring */}
          <div
            aria-hidden="true"
            className="absolute inset-4 rounded-full border-2 border-dashed border-[#22E1FF]/35 anim-orbit-spin"
          />
          <div
            aria-hidden="true"
            className="absolute inset-10 rounded-full border border-[#FF3DA5]/35 anim-orbit-spin-reverse"
          />

          {/* Ambient glow core */}
          <div
            aria-hidden="true"
            className="absolute inset-12 rounded-full blur-3xl opacity-55 transition-colors duration-200"
            style={{ backgroundColor: meta.color }}
          />

          {/* Expanding shockwaves re-triggered on each beat */}
          <div
            key={`wave-a-${beat}`}
            aria-hidden="true"
            className={`absolute inset-12 rounded-full border-4 ${meta.ring} anim-shockwave`}
          />
          <div
            key={`wave-b-${beat}`}
            aria-hidden="true"
            className={`absolute inset-16 rounded-full border-2 border-white/80 anim-shockwave-fast`}
          />

          {/* Radial spark particles bursting on each beat */}
          <div key={`sparks-${beat}`} aria-hidden="true" className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {sparks.map((sp) => (
              <span
                key={sp.id}
                className="absolute rounded-full anim-spark-burst"
                style={{
                  width: `${sp.size}px`,
                  height: `${sp.size}px`,
                  backgroundColor: sp.color,
                  boxShadow: `0 0 12px ${sp.color}`,
                  ['--tx' as string]: sp.tx,
                  ['--ty' as string]: sp.ty,
                }}
              />
            ))}
          </div>

          {/* Giant 3D slammed numeral / START! */}
          <div
            key={`num-${beat}`}
            className={`relative z-10 text-center select-none ${
              beat === 'START' ? 'anim-countdown-start' : 'anim-countdown-slam'
            }`}
          >
            <div
              className={`font-display font-bold leading-none bg-gradient-to-b ${meta.textGrad} bg-clip-text text-transparent ${
                beat === 'START'
                  ? 'text-[4.25rem] sm:text-[6.25rem] tracking-wide'
                  : 'text-[8.25rem] sm:text-[11rem]'
              }`}
              style={{
                filter: `drop-shadow(0 12px 0 rgba(16,8,44,0.85)) drop-shadow(0 0 38px ${meta.glow})`,
              }}
            >
              {meta.label}
            </div>
          </div>
        </div>

        {/* Sub callout */}
        <p
          key={`sub-${beat}`}
          className="mt-4 font-display text-lg sm:text-xl font-bold uppercase tracking-[0.28em] anim-modal-pop"
          style={{ color: meta.color, textShadow: `0 0 18px ${meta.glow}` }}
        >
          {meta.sub}
        </p>
      </section>

      {/* Bottom lineup of players perched & bouncing ready for takeoff */}
      <footer className="w-full max-w-4xl mx-auto relative z-20">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {party.players.slice(0, 12).map((p, idx) => (
            <div
              key={p.id}
              className="flex flex-col items-center gap-1 anim-perch-pop"
              style={{ animationDelay: `${idx * 45}ms` }}
            >
              <div
                className="relative p-1 rounded-full bg-[#1C1248]/90 border border-[#22E1FF]/40 shadow-[0_6px_18px_rgba(0,0,0,0.4)] anim-idle-bounce"
                style={{ animationDelay: `${idx * 120}ms` }}
              >
                <AvatarGlyph avatarId={p.avatarId} size="sm" />
              </div>
              <span className="font-display text-[11px] font-bold text-white/90 max-w-[70px] truncate">
                {p.nickname}
              </span>
            </div>
          ))}
        </div>
      </footer>
    </main>
  );
}
