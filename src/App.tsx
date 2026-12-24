import { useCallback, useEffect, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { CountdownScreen } from './components/CountdownScreen';
import { PlayingScreen } from './components/PlayingScreen';
import { RevealScreen } from './components/RevealScreen';
import { FinishedScreen } from './components/FinishedScreen';
import { TeamNameRequestModal } from './components/TeamNameRequestModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ArcadeBackdrop, FeatherSwipeTransition, type SkyMood } from './components/arcade/ArcadeBackdrop';
import { usePartySocket } from './hooks/usePartySocket';
import { testFirestoreConnection } from './firebase/config';
import { normalizePartyCode } from './logic/lobby';
import { playSfx } from './utils/sound';
import { musicEngine, type MusicTrack } from './utils/music';
import type { AnswerFeedback, PartyEventNotice } from './types/game';

const MUTE_KEY = 'rarebird_muted_v1';
const MUSIC_KEY = 'rarebird_music_v1';

function readInitialInviteCode(): string {
  const params = new URLSearchParams(window.location.search);
  return normalizePartyCode(params.get('code') ?? '');
}

function readInitialMute(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function readInitialMusicEnabled(): boolean {
  try {
    return window.localStorage.getItem(MUSIC_KEY) !== '0';
  } catch {
    return true;
  }
}

export default function App() {
  const [muted, setMuted] = useState<boolean>(() => readInitialMute());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => readInitialMusicEnabled());
  const [roundUrgency, setRoundUrgency] = useState<{ urgency: number; isUrgent: boolean }>({
    urgency: 0,
    isUrgent: false,
  });
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [initialCode] = useState<string>(() => readInitialInviteCode());

  const showToast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const handleNotice = useCallback(
    (event: PartyEventNotice) => {
      showToast(event.message);
      if (event.kind === 'join') playSfx('join', muted);
      else if (event.kind === 'leave' || event.kind === 'host_changed') playSfx('leave', muted);
      else if (event.kind === 'info') playSfx('start', muted);
    },
    [muted, showToast]
  );

  const handleFeedback = useCallback(
    (feedback: AnswerFeedback) => {
      if (feedback.status === 'accepted') {
        playSfx(feedback.answer.tier === 'ultra_rare' ? 'mythic' : 'accept', muted);
      } else if (feedback.status === 'rejected') {
        playSfx('reject', muted);
      }
    },
    [muted]
  );

  const handleUrgencyChange = useCallback((urgency: number, isUrgent: boolean) => {
    setRoundUrgency((prev) =>
      prev.isUrgent === isUrgent && Math.abs(prev.urgency - urgency) < 0.05
        ? prev
        : { urgency, isUrgent }
    );
  }, []);

  const {
    connectionState,
    categories,
    party,
    credentials,
    myAnswers,
    answerFeedback,
    serverClockOffsetMs,
    lastError,
    clearError,
    createParty,
    startQuickPlay,
    joinParty,
    leaveParty,
    setReady,
    createTeams,
    disbandTeams,
    assignTeam,
    requestTeamRename,
    respondTeamRename,
    updateSettings,
    startGame,
    submitAnswer,
    setDone,
    nextRound,
    rematch,
  } = usePartySocket(handleNotice, handleFeedback);

  useEffect(() => {
    testFirestoreConnection().catch(() => {});
  }, []);

  useEffect(() => {
    document.body.dataset.state = !party ? 'home' : party.phase;
    if (!party || party.phase !== 'playing') {
      setRoundUrgency({ urgency: 0, isUrgent: false });
    }
    if (party?.phase === 'reveal') {
      playSfx('reveal', muted);
    } else if (party?.phase === 'finished') {
      playSfx('win', muted);
    }
  }, [party?.phase, muted]);

  // Unlock adaptive Web Audio music engine on the first user gesture
  useEffect(() => {
    const unlock = () => musicEngine.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Sync adaptive music track & intensity to phase + remaining timer urgency
  useEffect(() => {
    let track: MusicTrack = 'dashboard';
    if (!party || party.phase === 'lobby') track = 'dashboard';
    else if (party.phase === 'countdown') track = 'countdown';
    else if (party.phase === 'playing') track = roundUrgency.isUrgent ? 'urgent' : 'playing';
    else if (party.phase === 'reveal') track = 'reveal';
    else if (party.phase === 'finished') track = 'finished';

    musicEngine.setState({
      track,
      urgency: party?.phase === 'playing' ? roundUrgency.urgency : 0,
      enabled: musicEnabled,
    });
  }, [party?.phase, roundUrgency.isUrgent, roundUrgency.urgency, musicEnabled]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (party?.code && party.mode === 'multiplayer') {
      url.searchParams.set('code', party.code);
      window.history.replaceState({}, '', url.toString());
    } else if (url.searchParams.has('code') && !initialCode) {
      url.searchParams.delete('code');
      window.history.replaceState({}, '', url.toString());
    }
  }, [party?.code, party?.mode, initialCode]);

  useEffect(() => {
    if (lastError) {
      playSfx('error', muted);
    }
  }, [lastError, muted]);

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(MUTE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleMusic = () => {
    musicEngine.unlock();
    setMusicEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(MUSIC_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleToggleReady = (nextReady: boolean) => {
    playSfx(nextReady ? 'ready' : 'unready', muted);
    setReady(nextReady);
  };

  const handleCopySuccess = (label: string) => {
    playSfx('copy', muted);
    showToast(label);
  };

  const handleCopyCode = async () => {
    if (!party?.code) return;
    try {
      await navigator.clipboard.writeText(party.code);
    } catch {
      // clipboard blocked in some contexts
    }
    handleCopySuccess(`Copied code ${party.code}`);
  };

  const myPlayerId = credentials?.playerId ?? '';
  const pendingRenameTeam =
    party?.settings.teamsEnabled
      ? party.teamScores.find(
          (t) => t.nameSetById === myPlayerId && t.pendingNameRequest !== null
        ) ?? null
      : null;

  const screenKey = !party ? 'home' : party.phase;
  const skyMood: SkyMood = !party
    ? 'home'
    : party.phase === 'playing' && roundUrgency.isUrgent
      ? 'urgent'
      : party.phase;

  return (
    <ErrorBoundary>
      <ArcadeBackdrop mood={skyMood} />
      <FeatherSwipeTransition phaseKey={screenKey} />
      <div className="relative z-10">
      {!party ? (
        <HomeScreen
          initialCode={initialCode}
          categories={categories}
          connectionState={connectionState}
          serverError={lastError?.message ?? null}
          muted={muted}
          onToggleMute={toggleMute}
          musicEnabled={musicEnabled}
          onToggleMusic={toggleMusic}
          onCreateParty={createParty}
          onStartQuickPlay={startQuickPlay}
          onJoinParty={joinParty}
          onClearError={clearError}
        />
      ) : party.phase === 'lobby' ? (
        <LobbyScreen
          party={party}
          myPlayerId={myPlayerId}
          serverError={lastError?.message ?? null}
          muted={muted}
          onToggleMute={toggleMute}
          musicEnabled={musicEnabled}
          onToggleMusic={toggleMusic}
          onToggleReady={handleToggleReady}
          onCreateTeams={createTeams}
          onDisbandTeams={disbandTeams}
          onAssignTeam={assignTeam}
          onRequestTeamRename={requestTeamRename}
          onUpdateSettings={updateSettings}
          onStartGame={startGame}
          onLeave={leaveParty}
          onCopySuccess={handleCopySuccess}
        />
      ) : party.phase === 'countdown' ? (
        <CountdownScreen
          party={party}
          serverClockOffsetMs={serverClockOffsetMs}
          muted={muted}
          onToggleMute={toggleMute}
          musicEnabled={musicEnabled}
          onToggleMusic={toggleMusic}
        />
      ) : party.phase === 'playing' ? (
        <PlayingScreen
          party={party}
          myPlayerId={myPlayerId}
          myAnswers={myAnswers}
          answerFeedback={answerFeedback}
          serverClockOffsetMs={serverClockOffsetMs}
          muted={muted}
          onToggleMute={toggleMute}
          musicEnabled={musicEnabled}
          onToggleMusic={toggleMusic}
          onUrgencyChange={handleUrgencyChange}
          onSubmitAnswer={submitAnswer}
          onSetDone={setDone}
          onLeave={leaveParty}
          onCopyCode={handleCopyCode}
        />
      ) : party.phase === 'reveal' ? (
        <RevealScreen
          party={party}
          myPlayerId={myPlayerId}
          serverClockOffsetMs={serverClockOffsetMs}
          muted={muted}
          onToggleMute={toggleMute}
          musicEnabled={musicEnabled}
          onToggleMusic={toggleMusic}
          onNextRound={nextRound}
          onLeave={leaveParty}
          onCopyCode={handleCopyCode}
        />
      ) : (
        <FinishedScreen
          party={party}
          myPlayerId={myPlayerId}
          muted={muted}
          onToggleMute={toggleMute}
          musicEnabled={musicEnabled}
          onToggleMusic={toggleMusic}
          onRematch={rematch}
          onLeave={leaveParty}
        />
      )}
      </div>

      {pendingRenameTeam && (
        <TeamNameRequestModal
          team={pendingRenameTeam}
          onRespond={respondTeamRename}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 sm:bottom-5 left-1/2 sm:left-auto sm:right-6 -translate-x-1/2 sm:translate-x-0 z-50 bg-[#20134D]/95 backdrop-blur-md text-white font-display font-semibold text-sm px-5 py-3 rounded-2xl border border-[#22E1FF]/45 shadow-[0_8px_28px_rgba(0,0,0,0.5),0_0_20px_rgba(34,225,255,0.22)] max-w-[92vw] truncate pointer-events-none anim-modal-pop"
        >
          {toast.text}
        </div>
      )}
    </ErrorBoundary>
  );
}
