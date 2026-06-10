import type { House } from '../../../types/index';

interface HouseHeaderRowProps {
  house: House;
  sectionIndex: number;
  isEnabled: boolean;
}

export default function HouseHeaderRow({ house, sectionIndex, isEnabled }: HouseHeaderRowProps) {
  return (
    <div className="flex items-center justify-between bg-[var(--color-navy)] w-full border border-[var(--color-border-key)]">
      {/* Content wrapper with left padding for the accent bar */}
      <div className="flex items-center gap-4 pl-4 pr-4 py-3">
        {house.logoBase64 ? (
          <img 
            src={house.logoBase64} 
            alt={house.name} 
            className="w-8 h-8 rounded-full object-contain bg-white shrink-0" 
          />
        ) : (
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-[10px] text-white shrink-0"
            style={{ backgroundColor: house.color }}
          >
            {house.name.substring(0, 2).toUpperCase()}
          </div>
        )}
        <h3 className="text-white text-[18px] font-bold tracking-widest uppercase font-serif">
          {house.name}
        </h3>

        {/* House voting status badge */}
        {isEnabled ? (
          <div className="ml-2 px-3 py-1 bg-[#138808] flex items-center gap-1.5">
            <span className="text-white text-[10px] font-bold uppercase tracking-wider font-sans">● OPEN</span>
          </div>
        ) : (
          <div className="ml-2 px-3 py-1 bg-[#6B7280] flex items-center gap-1.5">
            <span className="text-white text-[10px] font-bold uppercase tracking-wider font-sans">🔒 LOCKED</span>
          </div>
        )}
      </div>
      
      {/* Section Label */}
      <div className="pr-4">
        <div className="border border-[var(--color-border-key)] px-3 py-1">
          <span className="text-white text-[10px] uppercase font-bold tracking-widest font-sans">
            SECTION {sectionIndex}
          </span>
        </div>
      </div>
    </div>
  );
}
