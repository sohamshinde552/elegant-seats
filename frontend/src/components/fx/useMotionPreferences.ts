import { useEffect, useState } from 'react';

export interface MotionPreferences {
  reducedMotion: boolean;
  canHover: boolean;
}

export function useMotionPreferences(): MotionPreferences {
  const [prefs, setPrefs] = useState<MotionPreferences>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return { reducedMotion: false, canHover: true };
    }
    return {
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      canHover: window.matchMedia('(hover: hover) and (pointer: fine)').matches,
    };
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

    const update = () => {
      setPrefs({
        reducedMotion: motionQuery.matches,
        canHover: hoverQuery.matches,
      });
    };

    update();
    motionQuery.addEventListener('change', update);
    hoverQuery.addEventListener('change', update);
    return () => {
      motionQuery.removeEventListener('change', update);
      hoverQuery.removeEventListener('change', update);
    };
  }, []);

  return prefs;
}
