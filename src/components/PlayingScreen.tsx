import React, { useEffect, useRef, useState } from 'react';
import { Copy, Lightbulb, Send } from 'lucide-react';
import {
  TIER_LABELS,
  type AnswerFeedback,
  type MyAnswerEntry,
  type PartySnapshot,
} from '../types/game';
import { AvatarGlyph } from './AvatarGlyph';
import { BirdLogo, ConfusedBird } from './arcade/BirdLogo';
import {
  CategoryIcon,
  DifficultyIcon,
  ExitDoorIcon,
  HourglassIcon,
  StampCheckIcon,
  TierGemIcon,
} from './arcade/ArcadeIcons';
import { MusicControls } from './arcade/MusicControls';
import { playSfx } from '../utils/sound';

interface PlayingScreenProps {
  party: PartySnapshot;
  myPlayerId: string;
  myAnswers: MyAnswerEntry[];
  answerFeedback: AnswerFeedback | null;
  serverClockOffsetMs: number;
  muted: boolean;
  onToggleMute: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onUrgencyChange: (urgency: number, isUrgent: boolean) => void;
  onSubmitAnswer: (text: string, confirmAnswerId?: string) => void;
  onSetDone: (isDone: boolean) => void;
  onLeave: () => void;
  onCopyCode: () => void;
}

export function PlayingScreen({
  party,
  myPlayerId,
  myAnswers,
  answerFeedback,
  serverClockOffsetMs,
  muted,
  onToggleMute,
  musicEnabled,
  onToggleMusic,
  onUrgencyChange,
  onSubmitAnswer,
  onSetDone,
  onLeave,
  onCopyCode,
}: PlayingScreenProps) {
  const [input, setInput] = useState('');
  const [remainingSec, setRemainingSec] = useState(() => {
    const r = party.activeRound;
    if (!r) return 0;
    return Math.ceil(Math.max(0, r.roundEndsAt - (Date.now() + serverClockOffsetMs)) / 1000);
  });
  const [showHint, setShowHint] = useState(false);
  const [popBurst, setPopBurst] = useState<{ key: number; points: number; label: string; isMythic: boolean } | null>(null);
  const lastFeedbackRef = useRef<AnswerFeedback | null>(null);
  const lastTickRef = useRef<number>(-1);
  const lastSecRef = useRef<number>(-1);
  const lastUrgentBucketRef = useRef<string>('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const progressCircleRef = useRef<SVGCircleElement | null>(null);
  const sparkDotRef = useRef<SVGCircleElement | null>(null);

  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;

  const round = party.activeRound;
  const me = party.players.find((p) => p.id === myPlayerId);
  const isSolo = party.mode === 'solo';
  const teamsEnabled = party.settings.teamsEnabled;

  const focusAnswerInput = () => {
    if (me?.isDone) return;
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el && !el.disabled) {
        el.focus({ preventScroll: true });
      }
    });
  };

  useEffect(() => {
    setShowHint(false);
    setPopBurst(null);
    window.scrollTo(0, 0);
  }, [round?.roundNumber]);

  useEffect(() => {
    if (!answerFeedback || answerFeedback === lastFeedbackRef.current) return;
    lastFeedbackRef.current = answerFeedback;
    focusAnswerInput();

    if (answerFeedback.status === 'accepted') {
      const key = Date.now() + Math.random();
      setPopBurst({
        key,
        points: answerFeedback.answer.basePoints,
        label: TIER_LABELS[answerFeedback.answer.tier],
        isMythic: answerFeedback.answer.tier === 'ultra_rare',
      });
      const id = window.setTimeout(() => {
        setPopBurst((prev) => (prev?.key === key ? null : prev));
      }, 1150);
      return () => window.clearTimeout(id);
    }
    if (answerFeedback.status === 'rejected') {
      // Trigger shake imperatively so <input> is never unmounted and never loses focus
      formRef.current?.animate?.(
        [
          { transform: 'translateX(0)' },
          { transform: 'translateX(-8px)' },
          { transform: 'translateX(8px)' },
          { transform: 'translateX(-5px)' },
          { transform: 'translateX(5px)' },
          { transform: 'translateX(0)' },
        ],
        { duration: 360, easing: 'ease-in-out' }
      );
    }
  }, [answerFeedback]);

  useEffect(() => {
    if (!round) return;
    lastTickRef.current = -1;
    lastSecRef.current = -1;
    lastUrgentBucketRef.current = '';
    const totalMs = Math.max(1000, round.durationSec * 1000);
    let rafId = 0;

    const frame = () => {
      const serverNow = Date.now() + serverClockOffsetMs;
      const ms = Math.max(0, round.roundEndsAt - serverNow);
      const exactRatio = Math.max(0, Math.min(1, ms / totalMs));

      // Smooth 60fps direct SVG mutation (zero React re-renders per frame)
      if (progressCircleRef.current) {
        const offset = ringCircumference * (1 - exactRatio);
        progressCircleRef.current.setAttribute('stroke-dashoffset', String(offset));
      }
      if (sparkDotRef.current) {
        if (exactRatio > 0.015) {
          const angle = Math.PI * 2 * exactRatio;
          sparkDotRef.current.setAttribute('cx', String(44 + Math.cos(angle) * ringRadius));
          sparkDotRef.current.setAttribute('cy', String(44 + Math.sin(angle) * ringRadius));
          sparkDotRef.current.setAttribute('opacity', '1');
        } else {
          sparkDotRef.current.setAttribute('opacity', '0');
        }
      }

      const secs = Math.ceil(ms / 1000);
      if (secs !== lastSecRef.current) {
        lastSecRef.current = secs;
        setRemainingSec(secs);
      }

      const isUrgentNow = secs <= 10 && secs > 0;
      const urgency = isUrgentNow ? Math.max(0, Math.min(1, (10000 - ms) / 10000)) : 0;
      const urgentBucket = isUrgentNow ? `${Math.round(urgency * 20)}` : '0';
      if (urgentBucket !== lastUrgentBucketRef.current) {
        lastUrgentBucketRef.current = urgentBucket;
        onUrgencyChange(urgency, isUrgentNow);
      }

      if (secs <= 5 && secs > 0 && secs !== lastTickRef.current) {
        lastTickRef.current = secs;
        playSfx('timer_tick', muted);
      }

      if (ms > 0) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [round, serverClockOffsetMs, onUrgencyChange, muted, ringCircumference]);

  const isRoundActive = remainingSec > 0 && !me?.isDone;
  useEffect(() => {
    if (isRoundActive) {
      focusAnswerInput();
    }
  }, [round?.roundNumber, isRoundActive]);

  if (!round) return null;

  const isUrgent = remainingSec <= 10;
  const initialRatio = Math.max(
    0,
    Math.min(1, (round.roundEndsAt - (Date.now() + serverClockOffsetMs)) / Math.max(1000, round.durationSec * 1000))
  );
  const initialOffset = ringCircumference * (1 - initialRatio);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || me?.isDone) return;
    onSubmitAnswer(input);
    setInput('');
    inputRef.current?.focus({ preventScroll: true });
    focusAnswerInput();
  };

  return (
    <main className="min-h-dvh w-full flex flex-col p-2.5 sm:p-6 lg:p-8 pb-5 sm:pb-8">
      <div className="w-full max-w-4xl mx-auto space-y-2.5 sm:space-y-5 flex-1 flex flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <BirdLogo size={30} className="sm:w-[34px] sm:h-[34px] shrink-0" />
            <span className="font-display text-sm sm:text-lg font-bold tracking-tight rg-title-shimmer truncate">
              {isSolo ? 'RareBird · Quick Play' : `RareBird · ${party.code}`}
            </span>
            {!isSolo && (
              <button
                type="button"
                onClick={onCopyCode}
                aria-label="Copy party code"
                className="rg-btn-secondary !min-h-[34px] !px-2 sm:!px-2.5 !py-1 text-xs inline-flex items-center gap-1.5 shrink-0"
              >
                <Copy className="w-3.5 h-3.5 text-[#22E1FF]" />
                <span className="hidden sm:inline">Copy code</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
              className="rg-btn-secondary !min-h-[36px] !px-2.5 sm:!px-3.5 inline-flex items-center gap-1.5 text-sm text-[#FFD1E0] whitespace-nowrap"
            >
              <ExitDoorIcon size={18} />
              <span className="hidden sm:inline">Leave</span>
            </button>
          </div>
        </div>

        {/* Glowing Question Banner + Circular Liquid Timer */}
        <section
          className="rg-surface p-3 sm:p-6 space-y-2.5 sm:space-y-4 relative overflow-hidden"
          style={{
            borderColor: isUrgent ? '#FF3DA5' : '#22E1FF',
            boxShadow: isUrgent
              ? '0 0 32px rgba(255, 61, 165, 0.35), 0 12px 32px rgba(6,2,20,0.55)'
              : '0 0 30px rgba(34, 225, 255, 0.24), 0 12px 32px rgba(6,2,20,0.55)',
          }}
        >
          <div className="flex items-center justify-between gap-3 sm:gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm font-bold text-[var(--rg-ink-muted)]">
                <span className="font-mono text-[#FFC83D] tabular-nums">
                  Round {round.roundNumber}/{round.totalRounds}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-white">
                  <CategoryIcon categoryId={round.categoryId} size={18} />
                  {round.categoryName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 capitalize text-white">
                  <DifficultyIcon difficulty={round.difficulty} size={16} />
                  {round.difficulty}
                </span>
              </div>

              {round.hint && (
                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  aria-expanded={showHint}
                  data-testid="hint-toggle"
                  className={`min-h-[36px] px-3 rounded-xl border font-display text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
                    showHint
                      ? 'border-[#FFC83D] bg-[#FFC83D]/22 text-[#FFE899]'
                      : 'border-white/18 bg-white/8 text-[var(--rg-ink-muted)] hover:text-white'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 text-[#FFC83D]" />
                  <span>{showHint ? 'Hide hint' : 'Hint'}</span>
                </button>
              )}
            </div>

            {/* Circular Liquid Timer (cyan -> pink, heartbeat in last 10s, shake in last 5s) */}
            <div
              data-testid="round-timer"
              className={`relative w-[68px] h-[68px] sm:w-[92px] sm:h-[92px] shrink-0 flex items-center justify-center ${
                remainingSec <= 5 && remainingSec > 0
                  ? 'anim-urgent-shake'
                  : isUrgent
                    ? 'anim-heartbeat'
                    : ''
              }`}
            >
              {isUrgent && remainingSec > 0 && (
                <span
                  key={`pulse-${remainingSec}`}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full border-2 border-[#FF3DA5]/80 anim-shockwave-fast pointer-events-none"
                />
              )}
              <svg viewBox="0 0 88 88" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
                <defs>
                  <linearGradient id="rb-timer-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={isUrgent ? '#FF3DA5' : '#22E1FF'} />
                    <stop offset="100%" stopColor={isUrgent ? '#FFC83D' : '#5BEAFF'} />
                  </linearGradient>
                </defs>
                <circle
                  cx="44"
                  cy="44"
                  r={ringRadius}
                  fill="rgba(12, 6, 32, 0.78)"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="8"
                />
                <circle
                  ref={progressCircleRef}
                  cx="44"
                  cy="44"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#rb-timer-grad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={initialOffset}
                  style={{
                    transition: 'stroke 300ms ease',
                    filter: isUrgent ? 'drop-shadow(0 0 8px #FF3DA5)' : 'drop-shadow(0 0 6px #22E1FF)',
                  }}
                />
                {/* Orbiting spark tip smoothly driven at 60fps */}
                <circle
                  ref={sparkDotRef}
                  cx={44 + Math.cos(Math.PI * 2 * initialRatio) * ringRadius}
                  cy={44 + Math.sin(Math.PI * 2 * initialRatio) * ringRadius}
                  r="4.5"
                  fill="#FFFFFF"
                  opacity={initialRatio > 0.015 ? 1 : 0}
                  style={{
                    filter: isUrgent ? 'drop-shadow(0 0 8px #FFC83D)' : 'drop-shadow(0 0 8px #22E1FF)',
                  }}
                />
              </svg>
              <div className="relative flex flex-col items-center leading-none">
                <span
                  className={`font-display text-xl sm:text-3xl font-bold tabular-nums ${
                    isUrgent ? 'text-[#FF66B9]' : 'text-white'
                  }`}
                >
                  {remainingSec}s
                </span>
                <HourglassIcon size={12} />
              </div>
            </div>
          </div>

          <h1
            className="font-display text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-snug sm:leading-tight drop-shadow-[0_2px_10px_rgba(34,225,255,0.22)]"
            style={{ textWrap: 'balance' }}
          >
            {round.prompt}
          </h1>

          {showHint && round.hint && (
            <div
              role="note"
              data-testid="round-hint-box"
              className="rounded-2xl bg-[#FFC83D]/16 border border-[#FFC83D]/45 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#FFF3C4] flex items-start gap-2 anim-answer-fly"
            >
              <Lightbulb className="w-4 h-4 text-[#FFC83D] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{round.hint}</span>
            </div>
          )}
        </section>

        {/* Answer input + accepted answers panel (normal flow so mobile keyboard NEVER hides the question) */}
        <section className="rg-surface p-3 sm:p-6 space-y-3 sm:space-y-4 flex-1 relative">
          {/* Floating points pop + radial spark burst when answer accepted */}
          {popBurst && (
            <div
              key={popBurst.key}
              aria-hidden="true"
              className="pointer-events-none absolute right-6 top-4 z-20 flex items-center justify-center"
            >
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const d = popBurst.isMythic ? 76 : 48;
                return (
                  <span
                    key={deg}
                    className="absolute w-2 h-2 rounded-full anim-spark-burst"
                    style={{
                      backgroundColor: popBurst.isMythic ? '#FFC83D' : '#34F5B5',
                      boxShadow: popBurst.isMythic ? '0 0 10px #FFC83D' : '0 0 8px #34F5B5',
                      ['--tx' as string]: `${Math.round(Math.cos(rad) * d)}px`,
                      ['--ty' as string]: `${Math.round(Math.sin(rad) * d)}px`,
                    }}
                  />
                );
              })}
              <span
                className={`font-display text-2xl sm:text-3xl font-extrabold anim-pop-points whitespace-nowrap ${
                  popBurst.isMythic
                    ? 'text-[#FFC83D] drop-shadow-[0_4px_14px_rgba(255,200,61,0.7)]'
                    : 'text-[#34F5B5] drop-shadow-[0_4px_12px_rgba(52,245,181,0.55)]'
                }`}
              >
                +{popBurst.points} {popBurst.label}!
              </span>
            </div>
          )}

          {/* Answer input form — sits directly below the question on BOTH mobile and desktop */}
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="flex items-center gap-2 sm:gap-3 w-full"
          >
            <label htmlFor="rg-answer-input" className="sr-only">
              Type an answer
            </label>
            <input
              ref={inputRef}
              id="rg-answer-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => {
                if (window.innerWidth < 640 && window.scrollY > 0) {
                  window.requestAnimationFrame(() => window.scrollTo(0, 0));
                }
              }}
              disabled={Boolean(me?.isDone) || remainingSec === 0}
              placeholder={me?.isDone ? 'You marked yourself done' : 'Type an answer...'}
              maxLength={80}
              autoComplete="off"
              enterKeyHint="send"
              className="rg-input flex-1 min-w-0 text-base"
            />
            <button
              type="submit"
              disabled={!input.trim() || Boolean(me?.isDone) || remainingSec === 0}
              aria-label="Submit answer"
              className="rg-btn-pink rg-sweep shrink-0 inline-flex items-center justify-center gap-2 whitespace-nowrap !px-4 sm:!px-6"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Submit</span>
            </button>
          </form>

          {answerFeedback && (
            <div
              role="status"
              data-testid="answer-feedback"
              className={`rounded-2xl px-4 py-3 text-sm font-bold border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                answerFeedback.status === 'accepted'
                  ? 'bg-[#34F5B5]/16 border-[#34F5B5]/50 text-[#A8FFE0] anim-answer-fly'
                  : answerFeedback.status === 'duplicate'
                    ? 'bg-[#FFC83D]/16 border-[#FFC83D]/50 text-[#FFE9A6]'
                    : answerFeedback.status === 'did_you_mean'
                      ? 'bg-[#22E1FF]/18 border-[#22E1FF]/55 text-[#CCF7FF]'
                      : 'bg-[#FF3D77]/20 border-[#FF5E8A]/60 text-[#FFD1E0] anim-shake'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {answerFeedback.status === 'rejected' && <ConfusedBird size={30} />}
                <span>{answerFeedback.message}</span>
              </div>
              {answerFeedback.status === 'did_you_mean' && (
                <button
                  type="button"
                  onClick={() => {
                    onSubmitAnswer(answerFeedback.suggestionLabel, answerFeedback.suggestionId);
                    focusAnswerInput();
                  }}
                  className="rg-btn-cyan !min-h-[38px] !py-1.5 !px-3.5 text-xs whitespace-nowrap"
                >
                  Use "{answerFeedback.suggestionLabel}"
                </button>
              )}
            </div>
          )}

          {/* My accepted answers (other players stay hidden) */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--rg-ink-muted)]">
              <span>Your accepted answers ({myAnswers.length})</span>
              {!isSolo && <span>Other players’ answers stay hidden until reveal</span>}
            </div>

            {myAnswers.length === 0 ? (
              <p className="text-sm font-semibold text-[var(--rg-ink-muted)] py-6 text-center border-2 border-dashed border-white/15 rounded-2xl">
                No accepted answers yet. Rarer answers earn more points.
              </p>
            ) : (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" data-testid="my-answers-list">
                {myAnswers.map((ans) => (
                  <li
                    key={ans.id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#0F092A]/85 border border-white/15 anim-answer-fly shadow-[0_3px_0_rgba(0,0,0,0.45)]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <TierGemIcon tier={ans.tier} size={20} />
                      <span className="font-display text-sm font-bold text-white truncate">
                        {ans.canonical}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-mono font-extrabold tabular-nums whitespace-nowrap ${
                        ans.tier === 'ultra_rare'
                          ? 'text-[#FFC83D]'
                          : ans.tier === 'very_rare'
                            ? 'text-[#C894FF]'
                            : ans.tier === 'rare'
                              ? 'text-[#22E1FF]'
                              : 'text-[#C5CFE3]'
                      }`}
                    >
                      {TIER_LABELS[ans.tier]} · {ans.basePoints}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Player status strip + I'm done stamp */}
        <section className="rg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {party.players.map((p) => {
              const team = teamsEnabled ? party.teamScores.find((t) => t.teamId === p.teamId) : null;
              return (
                <div key={p.id} className="flex items-center gap-2 pr-2">
                  <AvatarGlyph avatarId={p.avatarId} size="sm" animated={p.isConnected && !p.isDone} />
                  <div className="leading-tight">
                    <div className="font-display text-xs font-bold text-white flex items-center gap-1.5">
                      {team && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: team.teamId === 'team-blue' ? '#22E1FF' : '#FFC83D' }}
                          title={team.name}
                          aria-label={team.name}
                        />
                      )}
                      <span>
                        {p.nickname}
                        {p.joinedMidGame && (
                          <>
                            {' '}
                            <span className="text-[#22E1FF] font-normal">(joined live)</span>
                          </>
                        )}
                      </span>
                    </div>
                    <div className="text-[11px] font-bold text-[var(--rg-ink-muted)] tabular-nums">
                      {p.score} pts · {p.isDone ? 'Done' : `${p.acceptedCountThisRound} found`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onSetDone(!me?.isDone)}
            aria-pressed={Boolean(me?.isDone)}
            className={`min-h-[50px] px-6 inline-flex items-center justify-center gap-2 whitespace-nowrap text-base ${
              me?.isDone ? 'rg-btn-success' : 'rg-btn-secondary'
            }`}
          >
            {me?.isDone ? (
              <StampCheckIcon size={22} />
            ) : (
              <span className="w-5 h-5 rounded-full border-2 border-white/40" aria-hidden="true" />
            )}
            <span className={me?.isDone ? 'anim-stamp-check' : ''}>
              {me?.isDone ? 'Waiting for others' : "I'm done"}
            </span>
          </button>
        </section>
      </div>
    </main>
  );
}
