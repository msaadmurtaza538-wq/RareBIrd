import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, Mail, Play, Search } from 'lucide-react';
import {
  AVATAR_OPTIONS,
  DIFFICULTY_OPTIONS,
  ROUND_OPTIONS,
  TIER_LABELS,
  TIME_OPTIONS_SEC,
  type CategorySummary,
  type Difficulty,
  type PartySettings,
} from '../types/game';
import {
  NICKNAME_MAX_LEN,
  NICKNAME_MIN_LEN,
  PARTY_CODE_LENGTH,
  normalizePartyCode,
  validateNickname,
} from '../logic/lobby';
import type { ConnectionState } from '../hooks/usePartySocket';
import { AvatarGlyph } from './AvatarGlyph';
import { BirdLogo, ConfusedBird } from './arcade/BirdLogo';
import { CircularLightning } from './arcade/CircularLightning';
import {
  CategoryIcon,
  DifficultyIcon,
  NestPlusIcon,
  TicketIcon,
  TierGemIcon,
} from './arcade/ArcadeIcons';
import { MusicControls } from './arcade/MusicControls';
import { CREATOR_INFO, InfoModal, type InfoModalType } from './arcade/InfoModals';

type EntryMode = 'create' | 'join' | 'quick';

const PROFILE_STORAGE_KEY = 'rarebird_player_profile_v1';
const TITLE_LETTERS = ['R', 'a', 'r', 'e', 'B', 'i', 'r', 'd'];

interface SavedProfile {
  nickname: string;
  avatarId: string;
}

function readSavedProfile(): SavedProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { nickname: '', avatarId: AVATAR_OPTIONS[0].id };
    const parsed = JSON.parse(raw) as Partial<SavedProfile>;
    const validAvatar = AVATAR_OPTIONS.some((a) => a.id === parsed.avatarId)
      ? (parsed.avatarId as string)
      : AVATAR_OPTIONS[0].id;
    return {
      nickname: typeof parsed.nickname === 'string' ? parsed.nickname.slice(0, NICKNAME_MAX_LEN) : '',
      avatarId: validAvatar,
    };
  } catch {
    return { nickname: '', avatarId: AVATAR_OPTIONS[0].id };
  }
}

function saveProfile(profile: SavedProfile): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

interface HomeScreenProps {
  initialCode: string;
  categories: CategorySummary[];
  connectionState: ConnectionState;
  serverError: string | null;
  muted: boolean;
  onToggleMute: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onCreateParty: (nickname: string, avatarId: string) => void;
  onStartQuickPlay: (nickname: string, avatarId: string, settings?: Partial<PartySettings>) => void;
  onJoinParty: (code: string, nickname: string, avatarId: string) => void;
  onClearError: () => void;
}

export function HomeScreen({
  initialCode,
  categories,
  connectionState,
  serverError,
  muted,
  onToggleMute,
  musicEnabled,
  onToggleMusic,
  onCreateParty,
  onStartQuickPlay,
  onJoinParty,
  onClearError,
}: HomeScreenProps) {
  const initialProfile = useMemo(() => readSavedProfile(), []);
  const [mode, setMode] = useState<EntryMode>(initialCode ? 'join' : 'create');
  const [nickname, setNickname] = useState(initialProfile.nickname);
  const [avatarId, setAvatarId] = useState(initialProfile.avatarId);
  const [partyCode, setPartyCode] = useState(normalizePartyCode(initialCode));
  const [soloCategories, setSoloCategories] = useState<string[]>(['general']);
  const [catQuery, setCatQuery] = useState('');
  const [soloTime, setSoloTime] = useState<number>(30);
  const [soloRounds, setSoloRounds] = useState<number>(3);
  const [soloDifficulty, setSoloDifficulty] = useState<Difficulty>('easy');
  const [localError, setLocalError] = useState<string | null>(null);
  const [errorShakeKey, setErrorShakeKey] = useState(0);
  const [infoModal, setInfoModal] = useState<InfoModalType | null>(null);
  const codeInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveProfile({ nickname, avatarId });
  }, [nickname, avatarId]);

  const errorMessage = localError ?? serverError;
  useEffect(() => {
    if (errorMessage) {
      setErrorShakeKey((k) => k + 1);
      if (mode === 'join') {
        requestAnimationFrame(() => codeInputRef.current?.focus());
      }
    }
  }, [errorMessage, mode]);

  const filteredCategories = useMemo(() => {
    const q = catQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) => cat.name.toLowerCase().includes(q) || cat.description.toLowerCase().includes(q)
    );
  }, [categories, catQuery]);

  const isOffline = connectionState !== 'connected';

  const toggleSoloCategory = (catId: string) => {
    setSoloCategories((prev) => {
      if (prev.includes(catId)) {
        return prev.length === 1 ? prev : prev.filter((id) => id !== catId);
      }
      return [...prev, catId];
    });
  };

  const selectAllSoloCategories = () => {
    if (categories.length === 0) return;
    setSoloCategories(categories.map((c) => c.id));
  };

  const clearSoloCategories = () => {
    const fallback = categories.find((c) => c.id === 'general')?.id ?? categories[0]?.id ?? 'general';
    setSoloCategories([fallback]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const nickCheck = validateNickname(nickname);
    if (!nickCheck.ok) {
      setLocalError(nickCheck.error);
      return;
    }

    saveProfile({ nickname: nickCheck.value, avatarId });

    if (mode === 'create') {
      onCreateParty(nickCheck.value, avatarId);
      return;
    }

    if (mode === 'quick') {
      onStartQuickPlay(nickCheck.value, avatarId, {
        categoryIds: soloCategories,
        timePerRoundSec: soloTime,
        totalRounds: soloRounds,
        difficulty: soloDifficulty,
      });
      return;
    }

    const cleanedCode = normalizePartyCode(partyCode);
    if (cleanedCode.length !== PARTY_CODE_LENGTH) {
      setLocalError(`Enter a ${PARTY_CODE_LENGTH}-character party code.`);
      requestAnimationFrame(() => codeInputRef.current?.focus());
      return;
    }
    onJoinParty(cleanedCode, nickCheck.value, avatarId);
  };

  return (
    <main className="min-h-dvh w-full flex flex-col justify-between p-4 sm:p-6 lg:p-10 relative">
      {/* Top bar */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BirdLogo size={42} wink />
          <span className="font-display text-2xl font-bold tracking-tight rg-title-shimmer whitespace-nowrap">
            RareBird
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setInfoModal('howto')}
            aria-label="How to play"
            className="rg-btn-secondary !min-h-[40px] !px-3 sm:!px-3.5 !py-1.5 inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#22E1FF] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">How to play</span>
          </button>

          <MusicControls
            musicEnabled={musicEnabled}
            onToggleMusic={onToggleMusic}
            muted={muted}
            onToggleMute={onToggleMute}
          />
        </div>
      </div>

      {/* Feather loading bar while connecting */}
      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="w-full max-w-md mx-auto mt-4 rg-surface p-3.5 flex items-center gap-3"
        >
          <ConfusedBird size={42} />
          <div className="flex-1 space-y-1.5 min-w-0">
            <div className="text-xs font-display font-bold text-[#FFC83D]">
              Connecting to the sky...
            </div>
            <div className="h-3 w-full rounded-full bg-[#0C0620] border border-[#22E1FF]/35 overflow-hidden relative">
              <div
                className="h-full w-1/2 rounded-full"
                style={{
                  background: 'linear-gradient(90deg, #22E1FF 0%, #FF3DA5 55%, #FFC83D 100%)',
                  animation: 'rg-loading-feather 1.5s ease-in-out infinite',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main arcade hero + entry card */}
      <section className="w-full max-w-5xl mx-auto my-auto py-6 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Mascot + Shimmering Title + Tier Gems */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left space-y-4">
          <div className="anim-fly-in relative flex items-center justify-center w-[210px] h-[210px] sm:w-[240px] sm:h-[240px]">
            <CircularLightning
              size={240}
              variant="hero"
              className="absolute inset-0 m-auto max-w-full max-h-full"
            />
            <BirdLogo size={132} animate wink className="relative z-10 sm:w-[152px] sm:h-[152px]" />
          </div>

          <div aria-label="RareBird" className="font-display font-bold leading-none tracking-tight select-none" style={{ fontSize: 'clamp(2.8rem, 6vw, 4.4rem)' }}>
            {TITLE_LETTERS.map((ch, idx) => (
              <span
                key={`${ch}-${idx}`}
                className="anim-letter-bounce rg-title-shimmer"
                style={{ animationDelay: `${idx * 45}ms` }}
              >
                {ch}
              </span>
            ))}
          </div>

          <h1
            className="font-display font-bold tracking-tight text-white leading-[1.12]"
            style={{ fontSize: 'clamp(1.45rem, 2.6vw, 2.05rem)', textWrap: 'balance' }}
          >
            Think fast. Pick the answers nobody else remembers.
          </h1>
          <p className="text-sm sm:text-base text-[var(--rg-ink-muted)] font-semibold leading-relaxed max-w-md">
            Play solo with Quick Play, team up in parties, and earn bigger points for rarer correct answers across {categories.length || 51} categories.
          </p>

          {/* Glossy 3D Rarity Gems strip */}
          <div className="pt-3 grid grid-cols-4 gap-2.5 w-full max-w-md border-t border-white/15">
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
                className="flex flex-col items-center lg:items-start gap-1 pt-1"
              >
                <div className="flex items-center gap-1.5">
                  <TierGemIcon tier={item.tier} size={20} />
                  <span className={`font-mono text-sm font-extrabold tabular-nums ${item.color}`}>
                    {item.pts}
                  </span>
                </div>
                <span className="text-xs font-bold text-[var(--rg-ink-muted)]">
                  {TIER_LABELS[item.tier]}
                </span>
              </div>
            ))}
          </div>

          {/* Huge quick-switch Pink Create & Cyan Join arcade buttons on desktop/mobile */}
          <div className="grid grid-cols-2 gap-3 w-full max-w-md pt-1">
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setLocalError(null);
                onClearError();
              }}
              className={`rg-btn-pink rg-sweep inline-flex items-center justify-center gap-2 text-sm sm:text-base whitespace-nowrap ${
                mode === 'create' ? 'ring-2 ring-white/80' : 'opacity-90'
              }`}
            >
              <NestPlusIcon size={22} />
              <span>Create Party</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('join');
                setLocalError(null);
                onClearError();
                window.setTimeout(() => codeInputRef.current?.focus(), 60);
              }}
              className={`rg-btn-cyan rg-sweep inline-flex items-center justify-center gap-2 text-sm sm:text-base whitespace-nowrap ${
                mode === 'join' ? 'ring-2 ring-white/80' : 'opacity-90'
              }`}
            >
              <TicketIcon size={22} />
              <span>Join Party</span>
            </button>
          </div>
        </div>

        {/* Right Entry Glass Card */}
        <div className="lg:col-span-7 flex items-center">
          <div className="rg-surface rg-card-beam w-full p-5 sm:p-7 space-y-5">
            <div
              role="tablist"
              aria-label="Play mode"
              className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#0D0726]/80 border border-white/10"
            >
              {(
                [
                  { id: 'create', label: 'Create' },
                  { id: 'join', label: 'Join' },
                  { id: 'quick', label: 'Quick Play' },
                ] as { id: EntryMode; label: string }[]
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMode(tab.id);
                      setLocalError(null);
                      onClearError();
                    }}
                    className={`min-h-[44px] rounded-xl font-display text-sm sm:text-base font-bold transition-all whitespace-nowrap px-2 ${
                      active
                        ? tab.id === 'create'
                          ? 'bg-gradient-to-b from-[#FF66B9] to-[#FF2A97] text-white shadow-[0_3px_0_#9B0F5C]'
                          : tab.id === 'join'
                            ? 'bg-gradient-to-b from-[#4AEBFF] to-[#13C8E8] text-[#071E30] shadow-[0_3px_0_#067395]'
                            : 'bg-gradient-to-b from-[#FFDC6A] to-[#FFB71B] text-[#2E1800] shadow-[0_3px_0_#A36300]'
                        : 'text-[var(--rg-ink-muted)] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === 'join' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="rg-party-code" className="block font-display text-sm font-bold text-white">
                      Party code
                    </label>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FFC83D]">
                      <TicketIcon size={16} />
                      6 characters
                    </span>
                  </div>

                  {/* Separate flipping arcade code boxes backed by the real input */}
                  <div
                    key={errorMessage ? `code-err-${errorShakeKey}` : 'code-ok'}
                    className={`relative ${errorMessage ? 'anim-shake' : ''}`}
                    onClick={() => codeInputRef.current?.focus()}
                  >
                    <div
                      aria-hidden="true"
                      className="grid grid-cols-6 gap-2 sm:gap-2.5 pointer-events-none"
                    >
                      {Array.from({ length: PARTY_CODE_LENGTH }, (_, idx) => {
                        const char = partyCode[idx] ?? '';
                        const isCursor = idx === Math.min(partyCode.length, PARTY_CODE_LENGTH - 1);
                        return (
                          <div
                            key={`${idx}-${char}`}
                            className={`h-14 sm:h-16 rounded-2xl flex items-center justify-center font-mono text-2xl sm:text-3xl font-extrabold uppercase transition-colors ${
                              char
                                ? 'bg-gradient-to-b from-[#342178] to-[#1B1047] border-2 border-[#22E1FF] text-[#FFE07A] shadow-[0_4px_0_#0A4E6E,0_0_16px_rgba(34,225,255,0.28)] anim-flip-box'
                                : isCursor
                                  ? 'bg-[#0C0620]/85 border-2 border-[#FF3DA5]/80 text-white/30 shadow-[0_4px_0_#1A0D3D]'
                                  : 'bg-[#0C0620]/70 border-2 border-white/15 text-white/25 shadow-[0_4px_0_#0A051B]'
                            }`}
                          >
                            {char || '·'}
                          </div>
                        );
                      })}
                    </div>
                    <input
                      ref={codeInputRef}
                      id="rg-party-code"
                      type="text"
                      value={partyCode}
                      onChange={(e) => {
                        setPartyCode(normalizePartyCode(e.target.value));
                        setLocalError(null);
                        if (serverError) onClearError();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Backspace' && errorMessage && partyCode.length > 0) {
                          e.preventDefault();
                          setPartyCode('');
                          setLocalError(null);
                          if (serverError) onClearError();
                          requestAnimationFrame(() => codeInputRef.current?.focus());
                        }
                      }}
                      placeholder="ABC123"
                      autoCapitalize="characters"
                      autoComplete="off"
                      maxLength={PARTY_CODE_LENGTH}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-text"
                    />
                  </div>
                  <p className="text-xs font-semibold text-[var(--rg-ink-muted)]">
                    You can join a lobby or jump straight into a running game.
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="rg-nickname" className="block font-display text-sm font-bold text-white">
                    Nickname
                  </label>
                  <span className="text-xs font-bold text-[var(--rg-ink-muted)] tabular-nums">
                    {NICKNAME_MIN_LEN}–{NICKNAME_MAX_LEN} characters
                  </span>
                </div>
                <input
                  id="rg-nickname"
                  type="text"
                  value={nickname}
                  onChange={(e) => {
                    setNickname(e.target.value);
                    setLocalError(null);
                  }}
                  placeholder="Enter your display name"
                  maxLength={NICKNAME_MAX_LEN}
                  autoComplete="nickname"
                  className="rg-input w-full text-base"
                />
              </div>

              <fieldset className="space-y-2.5">
                <legend className="font-display text-sm font-bold text-white">Choose your bird</legend>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                  {AVATAR_OPTIONS.map((option) => {
                    const selected = avatarId === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setAvatarId(option.id)}
                        aria-label={`Select ${option.label} avatar`}
                        aria-pressed={selected}
                        className={`rounded-2xl p-1 flex items-center justify-center transition-all ${
                          selected
                            ? 'ring-2 ring-[#FFC83D] ring-offset-2 ring-offset-[#190F3F] scale-110 shadow-[0_0_18px_rgba(255,200,61,0.45)]'
                            : 'opacity-78 hover:opacity-100 hover:-translate-y-0.5'
                        }`}
                      >
                        <AvatarGlyph avatarId={option.id} size="md" animated={selected} />
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {mode === 'quick' && (
                <div className="space-y-4 pt-3 border-t border-white/15">
                  <fieldset className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <legend className="text-xs font-bold text-[var(--rg-ink-muted)]">
                        Categories ({soloCategories.length} of {categories.length} selected)
                      </legend>
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={selectAllSoloCategories}
                          className="font-bold text-[#22E1FF] hover:underline"
                        >
                          Select all
                        </button>
                        <span aria-hidden="true" className="text-white/25">·</span>
                        <button
                          type="button"
                          onClick={clearSoloCategories}
                          className="font-bold text-[var(--rg-ink-muted)] hover:text-white"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="relative">
                      <Search className="w-4 h-4 text-[var(--rg-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={catQuery}
                        onChange={(e) => setCatQuery(e.target.value)}
                        placeholder="Search categories..."
                        aria-label="Search Quick Play categories"
                        className="rg-input w-full !min-h-[40px] !py-1.5 !pl-9 text-sm"
                      />
                    </div>

                    <div className="max-h-44 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {filteredCategories.map((cat) => {
                        const active = soloCategories.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleSoloCategory(cat.id)}
                            className={`min-h-[40px] px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-2 text-left ${
                              active
                                ? 'border-[#22E1FF] bg-[#22E1FF]/18 text-white shadow-[0_0_12px_rgba(34,225,255,0.28)] -rotate-[0.6deg]'
                                : 'border-white/12 bg-white/5 text-[var(--rg-ink-muted)] hover:text-white hover:bg-white/10'
                            }`}
                          >
                            <CategoryIcon categoryId={cat.id} size={18} />
                            <span className="truncate">{cat.name}</span>
                          </button>
                        );
                      })}
                      {filteredCategories.length === 0 && (
                        <p className="text-xs text-[var(--rg-ink-muted)] py-2 col-span-full text-center">
                          No categories match "{catQuery}".
                        </p>
                      )}
                    </div>
                  </fieldset>

                  <fieldset className="space-y-2">
                    <legend className="text-xs font-bold text-[var(--rg-ink-muted)]">
                      Time per round
                    </legend>
                    <div
                      role="radiogroup"
                      aria-label="Time per round"
                      className="grid grid-cols-5 gap-2"
                    >
                      {TIME_OPTIONS_SEC.map((sec) => {
                        const selected = soloTime === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setSoloTime(sec)}
                            className={`min-h-[44px] px-2 rounded-xl border font-display text-xs sm:text-sm font-bold tabular-nums flex items-center justify-center gap-1 transition-all ${
                              selected
                                ? 'border-[#22E1FF] bg-[#22E1FF]/22 text-white shadow-[0_3px_0_#0A6C8F,0_0_12px_rgba(34,225,255,0.26)]'
                                : 'border-white/15 bg-white/5 text-[var(--rg-ink-muted)] hover:text-white'
                            }`}
                          >
                            <span>{sec}s</span>
                            {selected && <Check className="w-3.5 h-3.5 text-[#22E1FF] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset className="space-y-2">
                    <legend className="text-xs font-bold text-[var(--rg-ink-muted)]">
                      Rounds
                    </legend>
                    <div
                      role="radiogroup"
                      aria-label="Rounds"
                      className="grid grid-cols-4 gap-2"
                    >
                      {ROUND_OPTIONS.map((rounds) => {
                        const selected = soloRounds === rounds;
                        return (
                          <button
                            key={rounds}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setSoloRounds(rounds)}
                            className={`min-h-[44px] px-2 rounded-xl border font-display text-sm font-bold tabular-nums flex items-center justify-center gap-1.5 transition-all ${
                              selected
                                ? 'border-[#FFC83D] bg-[#FFC83D]/22 text-white shadow-[0_3px_0_#9E6300,0_0_12px_rgba(255,200,61,0.24)]'
                                : 'border-white/15 bg-white/5 text-[var(--rg-ink-muted)] hover:text-white'
                            }`}
                          >
                            <span>{rounds}</span>
                            {selected && <Check className="w-3.5 h-3.5 text-[#FFC83D] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset className="space-y-2">
                    <legend className="text-xs font-bold text-[var(--rg-ink-muted)]">
                      Difficulty
                    </legend>
                    <div
                      role="radiogroup"
                      aria-label="Difficulty"
                      className="grid grid-cols-3 gap-2"
                    >
                      {DIFFICULTY_OPTIONS.map((diff) => {
                        const selected = soloDifficulty === diff.value;
                        return (
                          <button
                            key={diff.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setSoloDifficulty(diff.value)}
                            className={`min-h-[46px] px-2 rounded-xl border font-display text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
                              selected
                                ? 'border-[#FF3DA5] bg-[#FF3DA5]/22 text-white shadow-[0_3px_0_#96115B,0_0_14px_rgba(255,61,165,0.28)]'
                                : 'border-white/15 bg-white/5 text-[var(--rg-ink-muted)] hover:text-white'
                            }`}
                          >
                            <DifficultyIcon difficulty={diff.value} size={20} />
                            <span>{diff.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>
              )}

              {errorMessage && (
                <div
                  key={`err-${errorShakeKey}`}
                  role="alert"
                  className="text-sm font-bold text-[#FFD1E0] bg-[#FF3D77]/22 border border-[#FF5E8A]/60 rounded-2xl px-4 py-3 flex items-center gap-3 anim-shake"
                >
                  <ConfusedBird size={36} />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isOffline}
                data-start="true"
                className={`w-full inline-flex items-center justify-center gap-2.5 text-lg rg-sweep ${
                  mode === 'create'
                    ? 'rg-btn-pink'
                    : mode === 'quick'
                      ? 'rg-btn-gold'
                      : 'rg-btn-cyan'
                }`}
              >
                {mode === 'create' ? (
                  <>
                    <NestPlusIcon size={24} />
                    <span>{isOffline ? 'Connecting...' : 'Create party'}</span>
                  </>
                ) : mode === 'quick' ? (
                  <>
                    <Play className="w-5 h-5 fill-current" />
                    <span>{isOffline ? 'Connecting...' : 'Start Quick Play'}</span>
                  </>
                ) : (
                  <>
                    <TicketIcon size={24} />
                    <span>{isOffline ? 'Connecting...' : 'Join party'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>

      <footer className="w-full max-w-5xl mx-auto pt-4 mt-2 border-t border-white/10 text-xs font-bold text-[var(--rg-ink-muted)] space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1 text-center sm:text-left">
            <span>© 2026 RareBird</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span>
              Built by{' '}
              <span className="font-display font-bold bg-gradient-to-r from-[#22E1FF] via-[#FFF3B0] to-[#FF66B9] bg-clip-text text-transparent">
                {CREATOR_INFO.name}
              </span>
            </span>
          </div>

          <nav
            aria-label="Footer links"
            className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1"
          >
            <button
              type="button"
              onClick={() => setInfoModal('howto')}
              className="hover:text-[#22E1FF] transition-colors"
            >
              How to play
            </button>
            <span aria-hidden="true" className="text-white/25">·</span>
            <button
              type="button"
              onClick={() => setInfoModal('privacy')}
              className="hover:text-[#22E1FF] transition-colors"
            >
              Privacy
            </button>
            <span aria-hidden="true" className="text-white/25">·</span>
            <button
              type="button"
              onClick={() => setInfoModal('terms')}
              className="hover:text-[#22E1FF] transition-colors"
            >
              Terms
            </button>
          </nav>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 text-[11px]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5">
            <a
              href={CREATOR_INFO.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.98 10.98 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.4-5.26 5.68.41.35.78 1.05.78 2.12 0 1.53-.01 2.76-.01 3.14 0 .31.21.67.8.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <span>{CREATOR_INFO.githubHandle}</span>
            </a>

            <a
              href={CREATOR_INFO.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[#22E1FF] transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
                <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z" />
              </svg>
              <span>LinkedIn</span>
            </a>

            <a
              href={`mailto:${CREATOR_INFO.email}`}
              className="inline-flex items-center gap-1.5 hover:text-[#FFC83D] transition-colors"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{CREATOR_INFO.email}</span>
            </a>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                connectionState === 'connected' ? 'bg-[#34F5B5] shadow-[0_0_8px_#34F5B5]' : 'bg-[#FFC83D]'
              }`}
              aria-hidden="true"
            />
            <span>{connectionState === 'connected' ? 'Connected' : 'Reconnecting'}</span>
          </div>
        </div>
      </footer>

      <InfoModal type={infoModal} onClose={() => setInfoModal(null)} />
    </main>
  );
}
