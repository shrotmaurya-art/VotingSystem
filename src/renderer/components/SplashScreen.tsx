import { useEffect, useState } from 'react';
import { SPLASH_DURATION_MS } from '../../config/timing';
import schoolCrest from '../assets/school-crest.png';

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    // Start fading out slightly before the total duration
    const fadeOutTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, SPLASH_DURATION_MS - 500);

    const completeTimer = setTimeout(() => {
      onComplete();
    }, SPLASH_DURATION_MS);

    return () => {
      clearTimeout(fadeOutTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div 
      className={`fixed inset-0 bg-[#1A1A2E] z-[9999] flex items-center justify-center transition-opacity duration-500 ease-out border-[16px] border-[#4A0E4E] ${
        isFadingOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center max-w-2xl text-center px-8">
        
        {/* Crest/Logo (Fades in) */}
        <div className="w-48 h-48 rounded-full border-[6px] border-[#D4C9B0] bg-white mb-12 flex items-center justify-center overflow-hidden anim-fade-in shadow-2xl shrink-0">
          <img src={schoolCrest} alt="School Crest" className="w-full h-full object-cover" />
        </div>

        {/* Text Area (Slides up and fades in) */}
        <div className="anim-slide-up-fade flex flex-col gap-3">
          <h1 className="text-white font-serif font-bold uppercase text-5xl tracking-widest drop-shadow-md leading-tight">
            SETH GOVARDHAN BIYANI SCHOOL
          </h1>
          
          <div className="flex items-center justify-center gap-4 mt-2">
            <div className="h-[2px] w-16 bg-[#FF6200]" />
            <h2 className="text-[#FF6200] font-sans font-bold uppercase text-xl tracking-[0.3em]">
              ELECTION MANAGEMENT SYSTEM
            </h2>
            <div className="h-[2px] w-16 bg-[#FF6200]" />
          </div>
        </div>

      </div>
    </div>
  );
}
