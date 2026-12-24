import { Music } from 'lucide-react';
import { SoundIcon } from './ArcadeIcons';

interface MusicControlsProps {
  musicEnabled: boolean;
  onToggleMusic: () => void;
  muted: boolean;
  onToggleMute: () => void;
  compact?: boolean;
}

export function MusicControls({
  musicEnabled,
  onToggleMusic,
  muted,
  onToggleMute,
  compact = false,
}: MusicControlsProps) {
  const btnSize = compact ? 'w-10 h-10 rounded-xl' : 'w-11 h-11 rounded-2xl';
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onToggleMusic}
        aria-label={musicEnabled ? 'Mute music' : 'Play music'}
        title={musicEnabled ? 'Music on' : 'Music off'}
        className={`relative ${btnSize} bg-[#21154E]/80 backdrop-blur-md border flex items-center justify-center shadow-[0_6px_18px_rgba(0,0,0,0.38)] transition-all active:scale-95 ${
          musicEnabled
            ? 'border-[#22E1FF]/55 text-[#22E1FF] shadow-[0_0_16px_rgba(34,225,255,0.28)]'
            : 'border-white/20 text-[#9690C4]'
        }`}
      >
        {musicEnabled ? (
          <span className="flex items-end gap-[2.5px] h-4" aria-hidden="true">
            <span className="w-[3px] rounded-full bg-[#22E1FF] anim-eq-bar-1" />
            <span className="w-[3px] rounded-full bg-[#FF3DA5] anim-eq-bar-2" />
            <span className="w-[3px] rounded-full bg-[#FFC83D] anim-eq-bar-3" />
          </span>
        ) : (
          <Music className="w-4 h-4 opacity-55" />
        )}
      </button>

      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
        title={muted ? 'SFX off' : 'SFX on'}
        className={`${btnSize} bg-[#21154E]/80 backdrop-blur-md border border-[#22E1FF]/35 flex items-center justify-center shadow-[0_6px_18px_rgba(0,0,0,0.38)] hover:border-[#22E1FF]/70 active:scale-95 transition-all`}
      >
        <SoundIcon muted={muted} size={compact ? 18 : 20} />
      </button>
    </div>
  );
}
