import React, { useState, useEffect } from 'react';

// Single clean global trigger
let setProgressExternal = null;
let finishTimeout = null;

export function triggerLoader() {
  if (setProgressExternal) {
    if (finishTimeout) clearTimeout(finishTimeout);

    // Fast 3-stage progress: 35% -> 80% -> 100% -> vanish in ~350ms
    setProgressExternal(35);

    setTimeout(() => {
      if (setProgressExternal) setProgressExternal(80);
    }, 100);

    setTimeout(() => {
      if (setProgressExternal) setProgressExternal(100);
    }, 220);

    finishTimeout = setTimeout(() => {
      if (setProgressExternal) setProgressExternal(0);
    }, 450);
  }
}

export default function OneLineLoader({ isPageChanging = false }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgressExternal = (val) => setProgress(val);
    return () => {
      setProgressExternal = null;
      if (finishTimeout) clearTimeout(finishTimeout);
    };
  }, []);

  useEffect(() => {
    if (isPageChanging) {
      triggerLoader();
    }
  }, [isPageChanging]);

  if (progress === 0) return null;

  return (
    <div className="fixed top-0 left-0 right-0 h-[3.5px] z-[99999] pointer-events-none overflow-hidden bg-gold-400/20">
      <div
        className="h-full bg-gradient-to-r from-brand-700 via-gold-400 to-amber-300 transition-all duration-150 ease-out relative"
        style={{
          width: `${progress}%`,
          boxShadow: '0 0 10px #F59E0B, 0 0 5px #C62828'
        }}
      >
        {/* Glow at front edge */}
        <div className="absolute right-0 top-0 bottom-0 w-8 bg-white/70 blur-[1px]" />
      </div>
    </div>
  );
}
