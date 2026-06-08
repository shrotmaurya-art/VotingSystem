import { useEffect } from 'react';
import { SUCCESS_OVERLAY_DURATION_MS } from '../../../config/timing';

interface VoteSuccessOverlayProps {
  onComplete: () => void;
}

export default function VoteSuccessOverlay({ onComplete }: VoteSuccessOverlayProps) {
  useEffect(() => {
    // Auto-dismiss based on central configuration
    const timer = setTimeout(() => {
      onComplete();
    }, SUCCESS_OVERLAY_DURATION_MS);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--color-india-green)]/90 anim-fade-in"
      style={{ backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)' }}
    >
      <div className="flex flex-col items-center text-center" style={{ animation: 'successBounce 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards' }}>
        
        {/* Large checkmark SVG with draw animation */}
        <div className="w-40 h-40 bg-white rounded-full flex items-center justify-center mb-8 shadow-2xl relative overflow-hidden">
          <svg 
            className="w-20 h-20 text-[var(--color-india-green)]" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={3} 
              d="M5 13l4 4L19 7" 
              style={{
                strokeDasharray: 48,
                strokeDashoffset: 48,
                animation: 'drawCheckmark 0.6s ease-out forwards 0.2s'
              }}
            />
          </svg>
        </div>

        <h1 className="text-white text-6xl font-bold drop-shadow-lg font-serif uppercase tracking-widest mb-4">
          Vote Recorded
        </h1>
        
        <div className="bg-[var(--color-navy)] px-6 py-2 border border-[var(--color-border-key)]">
          <p className="text-[var(--color-saffron)] text-sm uppercase tracking-[0.3em] font-bold">
            Thank you for participating
          </p>
        </div>

      </div>
    </div>
  );
}
