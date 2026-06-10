import type { Candidate, House } from '../../../types/index';

interface CandidateVoteCardProps {
  candidate: Candidate;
  house: House;
  isVotingEnabled: boolean;
  onVoteClick: (candidate: Candidate) => void;
  index: number;
}

export default function CandidateVoteCard({
  candidate,
  house,
  isVotingEnabled,
  onVoteClick,
  index
}: CandidateVoteCardProps) {
  const getInitials = (fullName: string) => {
    const parts = fullName.trim().split(' ');
    if (parts.length === 0 || !parts[0]) return '??';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isVotingEnabled) return;
    // Apply the active shrink class on pointer down
    e.currentTarget.classList.add('button-click-shrink');
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.classList.remove('button-click-shrink');
  };

  // TODO: Replace (index + 1).toString().padStart(2, '0') with candidate.rollNumber once added
  const displayNo = (index + 1).toString().padStart(2, '0');

  // Delay the animation based on index
  const animationDelay = `${index * 80}ms`;

  return (
    <div
      className="flex items-center justify-between w-full bg-[var(--color-cream)] border-b border-[var(--color-border-key)] p-4 slide-in-row"
      style={{ animationDelay }}
    >
      {/* ── Left: Photo & Details ───────────────────────────── */}
      <div className="flex items-center gap-6">
        
        {/* Photo Box (56px square) */}
        <div 
          className="w-14 h-14 shrink-0 flex items-center justify-center overflow-hidden bg-white"
          style={{ border: `2px solid ${house.color}` }}
        >
          {candidate.photoBase64 ? (
            <img 
              src={candidate.photoBase64} 
              alt={candidate.name} 
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[var(--color-navy)] font-bold text-lg font-serif">
              {getInitials(candidate.name)}
            </span>
          )}
        </div>

        {/* Text Info */}
        <div className="flex flex-col items-start gap-1">
          <h4 className="text-[var(--color-navy)] text-xl font-bold font-serif leading-none uppercase tracking-wide">
            {candidate.name}
          </h4>
          <div className="flex items-center gap-2 mt-1">
            <span className="border border-[var(--color-border-key)] px-2 py-0.5 text-[10px] text-[var(--color-navy)] font-bold uppercase tracking-wider bg-white">
              {candidate.position}
            </span>
            <span 
              className="px-2 py-0.5 text-[10px] text-white font-bold uppercase tracking-wider"
              style={{ backgroundColor: house.color }}
            >
              {house.name}
            </span>
          </div>
        </div>
      </div>

      {/* ── Right: Number & Vote Button ──────────────────────── */}
      <div className="flex items-center gap-6">
        <span className="text-[var(--color-navy)] text-2xl font-bold font-serif">
          No. {displayNo}
        </span>
        
        <button
          onClick={() => onVoteClick(candidate)}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          disabled={!isVotingEnabled}
          className={`min-w-[140px] h-14 font-bold text-lg uppercase tracking-widest transition-colors font-sans ${
            isVotingEnabled 
              ? 'bg-[var(--color-india-green)] text-white hover:bg-[#0f6b06] pulse-glow' 
              : 'bg-gray-300 text-gray-500 cursor-not-allowed border border-gray-400'
          }`}
        >
          {isVotingEnabled ? 'VOTE' : 'LOCKED'}
        </button>
      </div>
    </div>
  );
}
