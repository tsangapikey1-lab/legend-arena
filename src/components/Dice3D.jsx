import React from 'react';

// Pure CSS 3D carved ivory-and-gold die (supports md=54px pedestal & lg=84px center-stage flying toss).
const ROT = {
  1: 'rotateX(-14deg) rotateY(16deg)',
  2: 'rotateX(-104deg) rotateY(0deg) rotateZ(-14deg)',
  3: 'rotateX(-14deg) rotateY(-76deg)',
  4: 'rotateX(-14deg) rotateY(104deg)',
  5: 'rotateX(76deg) rotateY(0deg) rotateZ(14deg)',
  6: 'rotateX(-14deg) rotateY(196deg)',
};

const PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export default function Dice3D({ value = 1, rolling = false, steps = null, size = 'md' }) {
  const v = Math.min(6, Math.max(1, value || 1));
  const half = size === 'lg' ? 42 : 27;
  const faces = [
    [1, `translateZ(${half}px)`],
    [6, `rotateY(180deg) translateZ(${half}px)`],
    [3, `rotateY(90deg) translateZ(${half}px)`],
    [4, `rotateY(-90deg) translateZ(${half}px)`],
    [2, `rotateX(90deg) translateZ(${half}px)`],
    [5, `rotateX(-90deg) translateZ(${half}px)`],
  ];

  return (
    <div className="relative grid place-items-center" aria-label={`骰仔 ${v} 點`}>
      {rolling && (
        <svg
          className="pointer-events-none absolute -inset-5 w-[calc(100%+40px)] h-[calc(100%+40px)] animate-spin"
          style={{ animationDuration: '1.4s' }}
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <circle cx="50" cy="50" r="44" fill="none" stroke="#fde047" strokeWidth="2" strokeDasharray="8 10" opacity="0.85" />
          <polygon points="50,2 53,11 50,8 47,11" fill="#fef08a" />
          <polygon points="98,50 89,53 92,50 89,47" fill="#fef08a" />
          <polygon points="50,98 47,89 50,92 53,89" fill="#fef08a" />
          <polygon points="2,50 11,47 8,50 11,53" fill="#fef08a" />
        </svg>
      )}
      <div className={size === 'lg' ? 'dice-scene-lg' : 'dice-scene'}>
        <div className={`dice-cube ${rolling ? 'dice-rolling' : ''}`} style={{ transform: rolling ? undefined : ROT[v] }}>
          {faces.map(([n, t]) => (
            <div key={n} className="dice-face" style={{ transform: t }}>
              {Array.from({ length: 9 }, (_, i) => (
                <span
                  key={i}
                  className={
                    PIPS[n].includes(i)
                      ? n === 1
                        ? 'dice-pip dice-pip-one'
                        : 'dice-pip'
                      : 'dice-pip dice-pip-off'
                  }
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      {steps != null && steps !== v && (
        <span className="absolute -bottom-2.5 whitespace-nowrap rounded-full bg-gradient-to-b from-amber-200 to-amber-500 border border-amber-900 px-2 py-0.5 text-[10.5px] font-num font-black text-amber-950 shadow-md">
          {v} × 2 = {steps} 步
        </span>
      )}
    </div>
  );
}
