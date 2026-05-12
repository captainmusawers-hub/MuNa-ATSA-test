import React, { useState } from 'react';

interface VirtualNumpadProps {
  onKeyPress?: (key: string) => void;
  showSpecialKeys?: boolean; // For Collision Mode: Delete and 0
  className?: string;
  disabled?: boolean;
}

export function VirtualNumpad({ onKeyPress, showSpecialKeys = true, className = '', disabled = false }: VirtualNumpadProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const handlePress = (key: string) => {
    if (disabled) return;
    setActiveKey(key);
    
    if (onKeyPress) {
      onKeyPress(key);
    } else {
      // Simulate physical keyboard event for modules that listen to window
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    }

    setTimeout(() => setActiveKey(null), 100);
    
    // Attempt subtle haptic feedback if supported (Android mostly)
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10); // 10ms subtle tick
    }
  };

  const rows = [
    ['7', '8', '9'],
    ['4', '5', '6'],
    ['1', '2', '3'],
    showSpecialKeys ? ['Delete', '0', 'Enter'] : ['', '0', '']
  ];

  return (
    <div className={`w-full max-w-[320px] mx-auto hud-glass-panel p-4 md:p-6 flex flex-col gap-3 md:gap-4 select-none touch-manipulation rounded-[2rem] md:rounded-[3rem] shadow-2xl relative overflow-hidden backdrop-blur-3xl border-white/10 ${className}`}>
      <div className="absolute top-0 inset-x-0 h-1/2 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
      
      {rows.map((row, rIdx) => (
        <div key={rIdx} className="flex-1 flex gap-3 md:gap-4 h-14 md:h-16">
          {row.map((key, cIdx) => {
            if (!key) return <div key={`empty-${cIdx}`} className="flex-1" />;
            
            const isEnter = key === 'Enter';
            const isDelete = key === 'Delete';
            const label = isDelete ? 'DEL' : isEnter ? 'ENT' : key;
            
            return (
              <button
                key={key}
                disabled={disabled}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handlePress(key);
                }}
                className={`flex-1 flex items-center justify-center text-xl md:text-2xl font-black italic transition-all rounded-xl md:rounded-2xl border relative overflow-hidden group ${
                  activeKey === key 
                    ? 'bg-atsa-green text-black border-atsa-green scale-95 shadow-[0_0_30px_rgba(0,242,255,0.6)]' 
                    : disabled
                      ? 'bg-black/50 text-white/10 border-white/5 cursor-not-allowed'
                      : isEnter
                        ? 'bg-atsa-green/10 text-atsa-green border-atsa-green/30 hover:bg-atsa-green hover:text-black'
                        : isDelete
                          ? 'bg-atsa-red/10 text-atsa-red border-atsa-red/30 hover:bg-atsa-red hover:text-black'
                          : 'bg-white/5 text-atsa-white/80 border-white/10 hover:bg-white/10 hover:border-white/20'
                }`}
              >
                <span className="relative z-10">{label}</span>
                <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            )
          })}
        </div>
      ))}
    </div>
  );
}
