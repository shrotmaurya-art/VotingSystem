import type { Candidate, House } from '../../../types/index';

interface ConfirmVoteModalProps {
  candidate: Candidate;
  house: House;
  isSubmitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmVoteModal({
  candidate,
  house,
  isSubmitting,
  onConfirm,
  onCancel
}: ConfirmVoteModalProps) {
  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--color-navy)]/40 transition-opacity duration-300 anim-fade-in"
      style={{ 
        backdropFilter: 'blur(6px)', 
        WebkitBackdropFilter: 'blur(6px)' 
      }}
    >
      <div className="bg-[var(--color-cream)] border border-[var(--color-border-key)] p-10 max-w-lg w-full flex flex-col items-center text-center anim-modal-entrance shadow-2xl relative">
        
        {/* Top edge border */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-[var(--color-saffron)]" />

        <h2 className="text-[var(--color-navy)] text-2xl font-bold font-serif mb-6 uppercase tracking-wider">
          Confirm Your Vote
        </h2>

        <div className="flex flex-col items-center mb-10 w-full">
          <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-4">
            You are voting for
          </p>
          <div className="w-full bg-white border border-[var(--color-border-key)] p-6 mb-4 relative flex items-center justify-center">
             {/* Left color bar matching house */}
             <div className="absolute left-0 top-0 bottom-0 w-2" style={{ backgroundColor: house.color }} />
             <h3 className="text-[var(--color-navy)] text-3xl font-bold font-serif leading-tight uppercase">
              {candidate.name}
            </h3>
          </div>
          
          <div className="flex items-center gap-2 border border-[var(--color-border-key)] px-4 py-1.5 bg-white">
            <span 
              className="text-[10px] uppercase tracking-widest font-bold text-white px-2 py-0.5"
              style={{ backgroundColor: house.color }}
            >
              {house.name}
            </span>
          </div>
        </div>

        <div className="flex w-full gap-4">
          <button
            onClick={onCancel}
            disabled={isSubmitting}
            className="flex-1 h-14 bg-white border-2 border-[var(--color-border-key)] text-gray-500 font-bold text-sm uppercase tracking-widest hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-sans"
          >
            CANCEL
          </button>
          <button
            onClick={onConfirm}
            disabled={isSubmitting}
            className="flex-1 h-14 bg-[var(--color-india-green)] text-white font-bold text-sm uppercase tracking-widest transition-all hover:bg-[#0f6b06] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-sans"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin" />
                <span>SUBMITTING...</span>
              </>
            ) : (
              'CONFIRM VOTE'
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
