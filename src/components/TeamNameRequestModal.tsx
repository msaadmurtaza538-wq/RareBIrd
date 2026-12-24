import type { TeamScorePublic } from '../types/game';
import { ConfusedBird } from './arcade/BirdLogo';

interface TeamNameRequestModalProps {
  team: TeamScorePublic;
  onRespond: (teamId: string, approved: boolean) => void;
}

export function TeamNameRequestModal({ team, onRespond }: TeamNameRequestModalProps) {
  const req = team.pendingNameRequest;
  if (!req) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-rename-modal-title"
      data-testid="team-rename-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#08031A]/75 backdrop-blur-sm"
    >
      <div className="rg-surface w-full max-w-md p-6 space-y-5 shadow-[0_20px_50px_rgba(0,0,0,0.65),0_0_32px_rgba(34,225,255,0.22)] anim-modal-pop">
        <div className="flex items-start gap-3">
          <ConfusedBird size={48} />
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FFC83D]">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: team.color, boxShadow: `0 0 8px ${team.color}` }}
                aria-hidden="true"
              />
              <span>Team name request</span>
            </div>
            <h2 id="team-rename-modal-title" className="font-display text-xl font-bold text-white leading-snug">
              {req.requesterName} wants to change your team name
            </h2>
          </div>
        </div>

        <p className="text-sm font-semibold text-[var(--rg-ink-muted)] leading-relaxed bg-[#0C0620]/65 border border-white/10 rounded-2xl px-4 py-3">
          Change <span className="font-extrabold text-white">{team.name}</span> to{' '}
          <span className="font-extrabold text-[#22E1FF]">"{req.requestedName}"</span>?
        </p>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onRespond(team.teamId, false)}
            data-testid="rename-decline-btn"
            className="rg-btn-secondary w-full text-sm text-[#FFD1E0]"
          >
            No, decline
          </button>
          <button
            type="button"
            onClick={() => onRespond(team.teamId, true)}
            data-testid="rename-approve-btn"
            className="rg-btn-success w-full text-sm rg-sweep"
          >
            Yes, allow
          </button>
        </div>
      </div>
    </div>
  );
}
