import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Link2, Play, Search, Users } from 'lucide-react';
import {
  DIFFICULTY_OPTIONS,
  MAX_PLAYERS,
  MAX_TEAM_SIZE,
  MIN_TEAM_SIZE,
  ROUND_OPTIONS,
  TIME_OPTIONS_SEC,
  type PartySettings,
  type PartySnapshot,
  type PlayerPublic,
} from '../types/game';
import { TEAM_NAME_MAX_LEN, TEAM_NAME_MIN_LEN, buildInviteUrl } from '../logic/lobby';
import { AvatarGlyph } from './AvatarGlyph';
import { BirdLogo, ConfusedBird } from './arcade/BirdLogo';
import {
  CategoryIcon,
  CrownIcon,
  DifficultyIcon,
  ExitDoorIcon,
  GearIcon,
  StampCheckIcon,
  TicketIcon,
} from './arcade/ArcadeIcons';
import { MusicControls } from './arcade/MusicControls';

interface LobbyScreenProps {
  party: PartySnapshot;
  myPlayerId: string;
  serverError: string | null;
  muted: boolean;
  onToggleMute: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onToggleReady: (nextReady: boolean) => void;
  onCreateTeams: () => void;
  onDisbandTeams: () => void;
  onAssignTeam: (targetPlayerId: string, teamId: string) => void;
  onRequestTeamRename: (teamId: string, name: string) => void;
  onUpdateSettings: (patch: Partial<PartySettings>) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onCopySuccess: (label: string) => void;
}

export function LobbyScreen({
  party,
  myPlayerId,
  serverError,
  muted,
  onToggleMute,
  musicEnabled,
  onToggleMusic,
  onToggleReady,
  onCreateTeams,
  onDisbandTeams,
  onAssignTeam,
  onRequestTeamRename,
  onUpdateSettings,
  onStartGame,
  onLeave,
  onCopySuccess,
}: LobbyScreenProps) {
  const [catQuery, setCatQuery] = useState('');
  const [teamNameDrafts, setTeamNameDrafts] = useState<Record<string, string>>({});
  // Purely visual snapshot so leaving players animate flying off their perch
  const prevPlayersRef = useRef<PlayerPublic[]>(party.players);
  const [leavingPlayers, setLeavingPlayers] = useState<PlayerPublic[]>([]);

  useEffect(() => {
    const prev = prevPlayersRef.current;
    const currentIds = new Set(party.players.map((p) => p.id));
    const departed = prev.filter((p) => !currentIds.has(p.id));
    prevPlayersRef.current = party.players;
    if (departed.length > 0) {
      setLeavingPlayers((old) => [
        ...old.filter((p) => !departed.some((d) => d.id === p.id)),
        ...departed,
      ]);
      const id = window.setTimeout(() => {
        setLeavingPlayers((old) =>
          old.filter((p) => !departed.some((d) => d.id === p.id))
        );
      }, 560);
      return () => window.clearTimeout(id);
    }
  }, [party.players]);

  const me = party.players.find((p) => p.id === myPlayerId);
  const isHost = party.hostId === myPlayerId;
  const connectedCount = party.players.filter((p) => p.isConnected).length;
  const readyCount = party.players.filter((p) => p.isConnected && p.isReady).length;
  const teamsEnabled = party.settings.teamsEnabled;

  const filteredCategories = useMemo(() => {
    const q = catQuery.trim().toLowerCase();
    if (!q) return party.categories;
    return party.categories.filter(
      (cat) => cat.name.toLowerCase().includes(q) || cat.description.toLowerCase().includes(q)
    );
  }, [party.categories, catQuery]);

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      onCopySuccess(label);
    } catch {
      onCopySuccess(label);
    }
  };

  const toggleCategory = (categoryId: string) => {
    if (!isHost) return;
    const exists = party.settings.categoryIds.includes(categoryId);
    if (exists && party.settings.categoryIds.length === 1) {
      return;
    }
    const next = exists
      ? party.settings.categoryIds.filter((id) => id !== categoryId)
      : [...party.settings.categoryIds, categoryId];
    onUpdateSettings({ categoryIds: next });
  };

  const selectAllCategories = () => {
    if (!isHost || party.categories.length === 0) return;
    onUpdateSettings({ categoryIds: party.categories.map((c) => c.id) });
  };

  const clearCategories = () => {
    if (!isHost || party.categories.length === 0) return;
    onUpdateSettings({ categoryIds: [party.categories[0].id] });
  };

  const handleRenameSubmit = (e: React.FormEvent, teamId: string) => {
    e.preventDefault();
    const draft = (teamNameDrafts[teamId] ?? '').trim();
    if (!draft) return;
    onRequestTeamRename(teamId, draft);
    setTeamNameDrafts((prev) => ({ ...prev, [teamId]: '' }));
  };

  const inviteUrl = buildInviteUrl(window.location.origin + window.location.pathname, party.code);

  return (
    <main className="min-h-dvh w-full flex flex-col p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-5xl mx-auto space-y-6 flex-1 flex flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <BirdLogo size={38} />
            <span className="font-display text-xl font-bold tracking-tight rg-title-shimmer whitespace-nowrap">
              RareBird
            </span>
            <span aria-hidden="true" className="text-white/25">/</span>
            <span className="font-display text-sm font-semibold text-[var(--rg-ink-muted)] truncate">
              Party Lobby
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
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
              className="rg-btn-secondary inline-flex items-center gap-2 text-sm text-[#FFD1E0] whitespace-nowrap"
            >
              <ExitDoorIcon size={18} />
              <span>Leave</span>
            </button>
          </div>
        </div>

        {/* Golden Ticket Join Code Strip */}
        <section className="rg-surface-glow-gold rg-ticket-shine p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative overflow-hidden">
          {/* Decorative ticket notches */}
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#140B2E] border-r-2 border-[#FFF2B8]"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#140B2E] border-l-2 border-[#FFF2B8]"
          />

          <div className="space-y-1 sm:pl-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5A3000]">
              <TicketIcon size={18} />
              <span>Join code</span>
            </div>
            <div className="font-mono text-3xl sm:text-5xl font-extrabold tracking-[0.22em] text-[#2B1600] tabular-nums drop-shadow-[0_2px_0_rgba(255,255,255,0.65)]">
              {party.code}
            </div>
            <p className="text-sm font-bold text-[#5A3000] tabular-nums">
              {connectedCount} connected · {party.players.length}/{MAX_PLAYERS} players · {readyCount}/{connectedCount} ready
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0 sm:pr-2">
            <button
              type="button"
              onClick={() => copyText(party.code, 'Party code copied')}
              className="rg-btn-secondary flex-1 sm:flex-none inline-flex items-center justify-center gap-2 text-sm whitespace-nowrap"
            >
              <Copy className="w-4 h-4 text-[#22E1FF]" />
              <span>Copy code</span>
            </button>
            <button
              type="button"
              onClick={() => copyText(inviteUrl, 'Invite link copied')}
              className="rg-btn-pink flex-1 sm:flex-none inline-flex items-center justify-center gap-2 text-sm whitespace-nowrap rg-sweep"
            >
              <Link2 className="w-4 h-4" />
              <span>Copy invite link</span>
            </button>
          </div>
        </section>

        {serverError && (
          <div
            role="alert"
            className="text-sm font-bold text-[#FFD1E0] bg-[#FF3D77]/22 border border-[#FF5E8A]/60 rounded-2xl px-4 py-3 flex items-center gap-3 anim-shake"
          >
            <ConfusedBird size={36} />
            <span>{serverError}</span>
          </div>
        )}

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1">
          {/* Players on glowing perches + Host-controlled Teams */}
          <section aria-labelledby="players-heading" className="lg:col-span-5 rg-surface p-5 sm:p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="players-heading" className="font-display text-xl font-bold text-white flex items-center gap-2">
                <span>Players</span>
              </h2>
              <span className="font-mono text-sm font-extrabold text-[#22E1FF] tabular-nums">
                {party.players.length} / {MAX_PLAYERS}
              </span>
            </div>

            {/* Teams section (only after joining lobby; host creates/disbands/assigns) */}
            <div className="space-y-3 pb-4 border-b border-white/12">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-white">
                  <Users className="w-4 h-4 text-[#22E1FF]" aria-hidden="true" />
                  <span>Teams</span>
                </div>
                {isHost ? (
                  teamsEnabled ? (
                    <button
                      type="button"
                      onClick={onDisbandTeams}
                      data-testid="disband-teams-btn"
                      className="rg-btn-secondary !min-h-[34px] !px-3 !py-1 text-xs font-bold text-[#FFD1E0]"
                    >
                      Disband teams
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onCreateTeams}
                      data-testid="create-teams-btn"
                      className="rg-btn-primary !min-h-[34px] !px-3 !py-1 text-xs font-bold"
                    >
                      Create teams
                    </button>
                  )
                ) : (
                  <span className="text-xs font-bold text-[var(--rg-ink-muted)]">
                    {teamsEnabled ? '2 teams' : 'Individual play'}
                  </span>
                )}
              </div>

              {!teamsEnabled ? (
                <p className="text-xs font-semibold text-[var(--rg-ink-muted)]">
                  {isHost
                    ? `Split players into 2 teams (${MIN_TEAM_SIZE}–${MAX_TEAM_SIZE} members each).`
                    : 'Playing individually until the host creates teams.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3" data-testid="teams-panel">
                  {party.teamScores.map((team) => {
                    const members = party.players.filter((p) => p.teamId === team.teamId);
                    const isMyTeam = me?.teamId === team.teamId;
                    const isNameOwner = team.nameSetById === myPlayerId;
                    const pending = team.pendingNameRequest;
                    const draft = teamNameDrafts[team.teamId] ?? '';
                    const needsApproval = Boolean(team.nameSetById && !isNameOwner);
                    const iHavePendingRequest = pending?.requesterId === myPlayerId;
                    const accentColor = team.teamId === 'team-blue' ? '#22E1FF' : '#FFC83D';

                    return (
                      <div
                        key={team.teamId}
                        data-testid={`team-card-${team.teamId}`}
                        className="rounded-2xl border p-3.5 space-y-2.5 bg-[#0F0929]/75"
                        style={{
                          borderColor: isMyTeam ? accentColor : 'rgba(255,255,255,0.16)',
                          boxShadow: isMyTeam ? `0 0 18px ${accentColor}30` : undefined,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: accentColor, boxShadow: `0 0 8px ${accentColor}` }}
                              aria-hidden="true"
                            />
                            <span
                              data-testid={`team-name-${team.teamId}`}
                              className="font-display text-sm font-bold text-white truncate"
                            >
                              {team.name}
                            </span>
                          </div>
                          <span className="text-xs font-mono font-extrabold text-[var(--rg-ink-muted)] tabular-nums shrink-0">
                            {members.length}/{MAX_TEAM_SIZE}
                          </span>
                        </div>

                        {members.length === 0 ? (
                          <p className="text-xs text-[#FFC83D] font-bold">
                            Needs at least {MIN_TEAM_SIZE} player
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {members.map((m) => (
                              <span
                                key={m.id}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-white/10 border border-white/15 rounded-lg px-2.5 py-1"
                              >
                                <span className="truncate max-w-[120px]">{m.nickname}</span>
                              </span>
                            ))}
                          </div>
                        )}

                        {isMyTeam && (
                          <form
                            onSubmit={(e) => handleRenameSubmit(e, team.teamId)}
                            className="space-y-1.5 pt-2 border-t border-white/10"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={draft}
                                onChange={(e) =>
                                  setTeamNameDrafts((prev) => ({
                                    ...prev,
                                    [team.teamId]: e.target.value,
                                  }))
                                }
                                placeholder={
                                  needsApproval
                                    ? 'Request new team name'
                                    : 'Enter team name'
                                }
                                aria-label={`Team name for ${team.name}`}
                                maxLength={TEAM_NAME_MAX_LEN}
                                minLength={TEAM_NAME_MIN_LEN}
                                data-testid={`team-name-input-${team.teamId}`}
                                className="rg-input flex-1 !min-h-[38px] !py-1 !px-3 text-xs"
                              />
                              <button
                                type="submit"
                                disabled={draft.trim().length < TEAM_NAME_MIN_LEN || Boolean(pending)}
                                data-testid={`team-name-submit-${team.teamId}`}
                                className="rg-btn-secondary !min-h-[38px] !px-3 !py-1 text-xs font-bold whitespace-nowrap"
                              >
                                {needsApproval ? 'Request rename' : 'Set name'}
                              </button>
                            </div>
                            <p className="text-[11px] font-semibold text-[var(--rg-ink-muted)]">
                              {iHavePendingRequest
                                ? `Waiting for ${team.nameSetByName ?? 'teammate'} to approve "${pending?.requestedName}"...`
                                : pending && isNameOwner
                                  ? `${pending.requesterName} asked to rename this team to "${pending.requestedName}".`
                                  : isNameOwner
                                    ? 'You named this team.'
                                    : needsApproval
                                      ? `Needs approval from ${team.nameSetByName ?? 'teammate'} to change.`
                                      : 'Enter a name for your team.'}
                            </p>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Glowing Bird Perches */}
            <ul className="space-y-3" data-testid="player-list">
              {party.players.map((player) => {
                const isMe = player.id === myPlayerId;
                const team = teamsEnabled ? party.teamScores.find((t) => t.teamId === player.teamId) : null;
                const teamGlow =
                  team?.teamId === 'team-blue'
                    ? '#22E1FF'
                    : team?.teamId === 'team-gold'
                      ? '#FFC83D'
                      : player.isReady
                        ? '#34F5B5'
                        : 'rgba(130, 120, 210, 0.35)';
                return (
                  <li
                    key={player.id}
                    className="rounded-2xl p-3.5 space-y-2.5 bg-[#0F092A]/75 border anim-perch-pop relative overflow-hidden"
                    style={{
                      borderColor: teamGlow,
                      boxShadow: `inset 0 -3px 0 ${teamGlow}66, 0 6px 18px rgba(0,0,0,0.28)`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          {player.isConnected && player.isReady && (
                            <span
                              aria-hidden="true"
                              className="absolute -inset-1 rounded-full border-2 border-[#34F5B5]/70 anim-ready-ripple pointer-events-none"
                            />
                          )}
                          <AvatarGlyph avatarId={player.avatarId} size="md" animated={player.isConnected} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-display text-base font-bold text-white truncate">
                              {player.nickname}
                            </span>
                            {isMe && (
                              <span className="text-xs font-bold text-[#22E1FF]">
                                (you)
                              </span>
                            )}
                            {player.isHost && <CrownIcon size={17} />}
                          </div>
                          <div className="text-xs font-bold text-[var(--rg-ink-muted)] flex items-center gap-1.5 flex-wrap">
                            {team && (
                              <>
                                <span
                                  className="inline-flex items-center gap-1 font-extrabold"
                                  style={{ color: team.teamId === 'team-blue' ? '#22E1FF' : '#FFC83D' }}
                                >
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: team.teamId === 'team-blue' ? '#22E1FF' : '#FFC83D' }}
                                    aria-hidden="true"
                                  />
                                  {team.name}
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            {player.isHost && (
                              <>
                                <span className="text-[#FFC83D]">Host</span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span className="tabular-nums font-mono">{player.score} pts</span>
                            {!player.isConnected && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#FFC83D]">Disconnected</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-xs font-display font-bold">
                        {!player.isConnected ? (
                          <span className="text-[#FFC83D]">Away</span>
                        ) : player.isReady ? (
                          <span className="inline-flex items-center gap-1 text-[#34F5B5] anim-stamp-check">
                            <StampCheckIcon size={18} />
                            <span>Ready</span>
                          </span>
                        ) : (
                          <span className="text-[var(--rg-ink-muted)]">Not ready</span>
                        )}
                      </div>
                    </div>

                    {isHost && teamsEnabled && (
                      <div className="flex items-center gap-2 pl-14">
                        {party.teamScores.map((t) => {
                          const assigned = player.teamId === t.teamId;
                          const isFull = !assigned && t.memberCount >= MAX_TEAM_SIZE;
                          const tColor = t.teamId === 'team-blue' ? '#22E1FF' : '#FFC83D';
                          return (
                            <button
                              key={t.teamId}
                              type="button"
                              disabled={assigned || isFull}
                              onClick={() => onAssignTeam(player.id, t.teamId)}
                              data-testid={`assign-${player.nickname}-${t.teamId}`}
                              className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 transition-all ${
                                assigned
                                  ? 'text-white cursor-default'
                                  : isFull
                                    ? 'border-white/10 bg-white/5 text-[var(--rg-ink-muted)] opacity-45 cursor-not-allowed'
                                    : 'border-white/18 bg-white/5 text-[var(--rg-ink-muted)] hover:text-white hover:bg-white/12'
                              }`}
                              style={
                                assigned
                                  ? { borderColor: tColor, backgroundColor: `${tColor}24` }
                                  : undefined
                              }
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: tColor }}
                                aria-hidden="true"
                              />
                              <span className="truncate max-w-[100px]">{t.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </li>
                );
              })}

              {/* Visual-only fly-away ghost for players who just left */}
              {leavingPlayers.map((lp) => (
                <li
                  key={`leaving-${lp.id}`}
                  aria-hidden="true"
                  className="rounded-2xl p-3 bg-[#0F092A]/40 border border-white/10 flex items-center gap-3 anim-fly-away pointer-events-none"
                >
                  <AvatarGlyph avatarId={lp.avatarId} size="md" />
                  <span className="font-display text-base font-bold text-white/70 truncate">
                    {lp.nickname}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Match settings */}
          <section aria-labelledby="settings-heading" className="lg:col-span-7 rg-surface p-5 sm:p-6 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 id="settings-heading" className="font-display text-xl font-bold text-white inline-flex items-center gap-2">
                <GearIcon size={22} />
                <span>Match settings</span>
              </h2>
              <span className="text-xs font-bold text-[var(--rg-ink-muted)]">
                {isHost ? 'You control these' : 'Host sets these'}
              </span>
            </div>

            {/* Categories (tilt & glow when selected; NO question counts shown under names) */}
            <fieldset className="space-y-2.5" disabled={!isHost}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <legend className="font-display text-sm font-bold text-white">
                  Categories ({party.settings.categoryIds.length} of {party.categories.length} selected)
                </legend>
                {isHost && (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={selectAllCategories}
                      className="font-bold text-[#22E1FF] hover:underline"
                    >
                      Select all
                    </button>
                    <span aria-hidden="true" className="text-white/25">·</span>
                    <button
                      type="button"
                      onClick={clearCategories}
                      className="font-bold text-[var(--rg-ink-muted)] hover:text-white"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[var(--rg-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  disabled={false}
                  value={catQuery}
                  onChange={(e) => setCatQuery(e.target.value)}
                  placeholder="Search categories..."
                  aria-label="Search party categories"
                  className="rg-input w-full !min-h-[42px] !py-1.5 !pl-9 text-sm"
                />
              </div>

              <div className="max-h-64 overflow-y-auto pr-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredCategories.map((cat) => {
                  const selected = party.settings.categoryIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={!isHost}
                      aria-pressed={selected}
                      onClick={() => toggleCategory(cat.id)}
                      className={`min-h-[46px] px-3 py-2 rounded-2xl border text-left flex items-center justify-between gap-2 transition-all ${
                        selected
                          ? 'border-[#22E1FF] bg-gradient-to-r from-[#22E1FF]/24 to-[#FF3DA5]/16 text-white shadow-[0_3px_0_#0A6C8F,0_0_16px_rgba(34,225,255,0.28)] -rotate-[0.7deg] scale-[1.01]'
                          : 'border-white/14 bg-[#0D0726]/65 text-white/90 hover:bg-white/10 hover:border-white/28'
                      } disabled:cursor-default disabled:opacity-90`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CategoryIcon categoryId={cat.id} size={22} />
                        <span className="font-display text-sm font-semibold truncate">{cat.name}</span>
                      </div>
                      {selected && <Check className="w-4 h-4 text-[#22E1FF] shrink-0" />}
                    </button>
                  );
                })}
                {filteredCategories.length === 0 && (
                  <p className="text-xs text-[var(--rg-ink-muted)] py-3 col-span-full text-center font-semibold">
                    No categories match "{catQuery}".
                  </p>
                )}
              </div>
            </fieldset>

            {/* Time per round — chunky selectors */}
            <fieldset className="space-y-2" disabled={!isHost}>
              <legend className="font-display text-sm font-bold text-white">
                Time per round
              </legend>
              <div
                role="radiogroup"
                aria-label="Time per round"
                className="grid grid-cols-5 gap-2"
              >
                {TIME_OPTIONS_SEC.map((sec) => {
                  const selected = party.settings.timePerRoundSec === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      role="radio"
                      disabled={!isHost}
                      aria-checked={selected}
                      onClick={() => onUpdateSettings({ timePerRoundSec: sec })}
                      className={`min-h-[48px] px-2 rounded-2xl border font-display text-sm font-bold tabular-nums flex items-center justify-center gap-1 transition-all ${
                        selected
                          ? 'border-[#22E1FF] bg-gradient-to-b from-[#42EBFF]/30 to-[#1195BA]/30 text-white shadow-[0_4px_0_#0A6C8F,0_0_14px_rgba(34,225,255,0.28)]'
                          : 'border-white/15 bg-[#0D0726]/65 text-[var(--rg-ink-muted)] hover:text-white shadow-[0_3px_0_rgba(0,0,0,0.4)]'
                      } disabled:cursor-default disabled:opacity-90`}
                    >
                      <span>{sec}s</span>
                      {selected && <Check className="w-3.5 h-3.5 text-[#22E1FF] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Rounds — chunky selectors */}
            <fieldset className="space-y-2" disabled={!isHost}>
              <legend className="font-display text-sm font-bold text-white">
                Rounds
              </legend>
              <div
                role="radiogroup"
                aria-label="Rounds"
                className="grid grid-cols-4 gap-2"
              >
                {ROUND_OPTIONS.map((rounds) => {
                  const selected = party.settings.totalRounds === rounds;
                  return (
                    <button
                      key={rounds}
                      type="button"
                      role="radio"
                      disabled={!isHost}
                      aria-checked={selected}
                      onClick={() => onUpdateSettings({ totalRounds: rounds })}
                      className={`min-h-[48px] px-3 rounded-2xl border font-display text-sm font-bold tabular-nums flex items-center justify-center gap-1.5 transition-all ${
                        selected
                          ? 'border-[#FFC83D] bg-gradient-to-b from-[#FFDC6A]/30 to-[#D98200]/30 text-white shadow-[0_4px_0_#9E6300,0_0_14px_rgba(255,200,61,0.25)]'
                          : 'border-white/15 bg-[#0D0726]/65 text-[var(--rg-ink-muted)] hover:text-white shadow-[0_3px_0_rgba(0,0,0,0.4)]'
                      } disabled:cursor-default disabled:opacity-90`}
                    >
                      <span>{rounds}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-[#FFC83D] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Difficulty — Egg, Bird, Phoenix */}
            <fieldset className="space-y-2" disabled={!isHost}>
              <legend className="font-display text-sm font-bold text-white">
                Difficulty
              </legend>
              <div
                role="radiogroup"
                aria-label="Difficulty"
                className="grid grid-cols-3 gap-2.5"
              >
                {DIFFICULTY_OPTIONS.map((diff) => {
                  const selected = party.settings.difficulty === diff.value;
                  return (
                    <button
                      key={diff.value}
                      type="button"
                      role="radio"
                      disabled={!isHost}
                      aria-checked={selected}
                      onClick={() => onUpdateSettings({ difficulty: diff.value })}
                      className={`min-h-[54px] px-3 rounded-2xl border font-display text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                        selected
                          ? 'border-[#FF3DA5] bg-gradient-to-b from-[#FF66B9]/30 to-[#C11271]/30 text-white shadow-[0_4px_0_#96115B,0_0_16px_rgba(255,61,165,0.3)] scale-[1.02]'
                          : 'border-white/15 bg-[#0D0726]/65 text-[var(--rg-ink-muted)] hover:text-white shadow-[0_3px_0_rgba(0,0,0,0.4)]'
                      } disabled:cursor-default disabled:opacity-90`}
                    >
                      <DifficultyIcon difficulty={diff.value} size={24} />
                      <span>{diff.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs font-semibold text-[var(--rg-ink-muted)]">
                {DIFFICULTY_OPTIONS.find((d) => d.value === party.settings.difficulty)?.hint}
              </p>
            </fieldset>
          </section>
        </div>

        {/* Bottom action bar */}
        <div className="rg-surface p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onToggleReady(!me?.isReady)}
            aria-pressed={Boolean(me?.isReady)}
            className={`min-h-[52px] px-6 inline-flex items-center justify-center gap-2 whitespace-nowrap text-base ${
              me?.isReady ? 'rg-btn-success' : 'rg-btn-secondary'
            }`}
          >
            {me?.isReady ? <StampCheckIcon size={22} /> : <Check className="w-5 h-5" />}
            <span>{me?.isReady ? "I'm ready" : 'Mark ready'}</span>
          </button>

          {isHost ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              {party.startBlockedReason && (
                <span className="text-sm font-semibold text-[var(--rg-ink-muted)] text-center sm:text-right">
                  {party.startBlockedReason}
                </span>
              )}
              <button
                type="button"
                disabled={!party.canStart}
                onClick={onStartGame}
                data-testid="start-game-btn"
                className="rg-btn-pink rg-sweep inline-flex items-center justify-center gap-2 whitespace-nowrap text-lg px-7"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Start game</span>
              </button>
            </div>
          ) : (
            <p className="text-sm font-semibold text-[var(--rg-ink-muted)] text-center sm:text-right">
              {party.startBlockedReason ?? 'All players ready. Waiting for host to start.'}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
