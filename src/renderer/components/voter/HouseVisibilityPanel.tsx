import { useState, useEffect } from 'react';
import type { House } from '../../../types';
import { setVisibleHouses, showAllHouses } from '../../../services/localSettings';

interface HouseVisibilityPanelProps {
  houses: House[];
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export default function HouseVisibilityPanel({ houses, isOpen, onClose, onSave }: HouseVisibilityPanelProps) {
  const [selectedOption, setSelectedOption] = useState<string>(() => {
    const raw = localStorage.getItem('evm-house-visibility');
    if (!raw) return 'ALL';
    try {
      const settings = JSON.parse(raw);
      if (!settings.visibleHouseIds || settings.visibleHouseIds.length === 0) {
        return 'ALL';
      }
      return settings.visibleHouseIds[0] || 'ALL';
    } catch {
      return 'ALL';
    }
  });

  // Re-read when opened just in case
  useEffect(() => {
    if (isOpen) {
      const raw = localStorage.getItem('evm-house-visibility');
      if (!raw) {
        setSelectedOption('ALL');
      } else {
        try {
          const settings = JSON.parse(raw);
          setSelectedOption(settings.visibleHouseIds?.[0] || 'ALL');
        } catch {
          setSelectedOption('ALL');
        }
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    if (selectedOption === 'ALL' || selectedOption === 'all') {
      showAllHouses();
    } else if (selectedOption) {
      setVisibleHouses([selectedOption]);
    }
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[8000] flex items-center justify-center bg-black/75 font-sans">
      <div className="w-[480px] bg-white shadow-2xl flex flex-col border-t-4 border-[var(--color-saffron)]">
        
        {/* HEADER */}
        <div className="bg-[var(--color-navy)] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🖥</span>
            <h2 className="text-white font-bold text-sm tracking-wide">MACHINE DISPLAY SETTINGS</h2>
          </div>
          <span className="text-gray-400 text-xs">Ctrl+Shift+H to close</span>
        </div>
        <div className="h-[2px] w-full bg-[var(--color-saffron)] shrink-0" />

        {/* BODY */}
        <div className="p-5 bg-[var(--color-cream)] flex-1 overflow-y-auto">
          <h3 className="font-serif text-[var(--color-navy)] text-base font-bold">SELECT HOUSE FOR THIS MACHINE</h3>
          <p className="text-gray-500 text-xs mt-1 mb-4">Only selected house will be visible to voters on this machine.</p>

          <div className="flex flex-col gap-4">
            {/* Option 1: Show All */}
            <label 
              className={`flex items-center gap-3 bg-white border p-3 cursor-pointer select-none transition-colors ${
                selectedOption === 'ALL' ? 'border-l-4 border-l-[var(--color-navy)] bg-blue-50 border-[var(--color-border-key)]' : 'border-[var(--color-border-key)]'
              }`}
            >
              <input 
                type="radio" 
                name="houseVisibility" 
                value="ALL"
                checked={selectedOption === 'ALL'}
                onChange={() => setSelectedOption('ALL')}
                className="w-4 h-4 text-[var(--color-navy)] cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="font-bold text-[var(--color-navy)] text-sm">Show All Houses</span>
                <span className="text-gray-500 text-xs">Default — all houses visible</span>
              </div>
            </label>

            {/* Option 2: Specific Houses */}
            <div className="flex flex-col">
              <span className="text-gray-400 text-[11px] font-bold uppercase tracking-wider mb-2">OR SELECT ONE HOUSE:</span>
              
              {houses.map(house => (
                <label 
                  key={house.id}
                  className={`flex items-center gap-3 bg-white border border-[var(--color-border-key)] p-3 mb-1 cursor-pointer select-none transition-colors ${
                    selectedOption === house.id ? 'border-l-4 bg-[#FFF8E7]' : ''
                  }`}
                  style={selectedOption === house.id ? { borderLeftColor: house.color } : {}}
                >
                  <input 
                    type="radio" 
                    name="houseVisibility" 
                    value={house.id}
                    checked={selectedOption === house.id}
                    onChange={() => setSelectedOption(house.id)}
                    className="w-4 h-4 cursor-pointer"
                    style={{ accentColor: house.color }}
                  />
                  <div className="w-4 h-4 rounded-full flex-shrink-0" style={{ backgroundColor: house.color }} />
                  <div className="flex flex-col flex-1">
                    <span className="font-bold text-[var(--color-navy)] text-sm uppercase">{house.name}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="p-5 border-t border-[var(--color-border-key)] bg-white flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <button 
              onClick={handleSave}
              className="bg-[var(--color-india-green)] text-white font-bold h-12 w-[160px] uppercase tracking-wider hover:bg-green-700 transition-colors"
            >
              SAVE & CLOSE
            </button>
            <button 
              onClick={onClose}
              className="bg-white border border-[var(--color-border-key)] text-[var(--color-navy)] font-bold h-12 w-[120px] uppercase tracking-wider hover:bg-gray-50 transition-colors"
            >
              CANCEL
            </button>
          </div>
          
          <div className="flex flex-col gap-1 mt-1">
            <span className="text-[#D97706] text-[11px] flex items-center gap-1 font-medium">
              ⚠ Changes take effect immediately on this screen.
            </span>
            <span className="text-gray-400 text-[10px] italic">
              Settings are saved permanently on this machine.
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
