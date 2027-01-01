import React from 'react';
import { ElementGem, StatIcon, StarRow, HudIcon } from './Icons.jsx';

const TYPE_TAG = { character: '角色', spirit: '精靈', item: '道具', support: '輔助' };

// Element & card-type bespoke metallic TCG frame palettes (inspired by classic 2004 fantasy TCGs)
const FRAME_THEME = {
  fire: {
    outer: 'linear-gradient(155deg, #fde68a 0%, #dc2626 28%, #7f1d1d 72%, #f59e0b 100%)',
    header: 'linear-gradient(90deg, #691111 0%, #b91c1c 55%, #7f1d1d 100%)',
    border: '#f59e0b',
    paper: 'linear-gradient(180deg, #fff9ed 0%, #fdebd2 100%)',
    badgeBg: '#fef2f2',
    accent: '#991b1b',
  },
  water: {
    outer: 'linear-gradient(155deg, #e0f2fe 0%, #2563eb 28%, #1e3a8a 72%, #93c5fd 100%)',
    header: 'linear-gradient(90deg, #152c6b 0%, #1d4ed8 55%, #1e3a8a 100%)',
    border: '#bae6fd',
    paper: 'linear-gradient(180deg, #f8fcff 0%, #e0effe 100%)',
    badgeBg: '#eff6ff',
    accent: '#1e3a8a',
  },
  wind: {
    outer: 'linear-gradient(155deg, #fef9c3 0%, #d97706 30%, #78350f 74%, #fde047 100%)',
    header: 'linear-gradient(90deg, #6b340a 0%, #b45309 55%, #78350f 100%)',
    border: '#fde68a',
    paper: 'linear-gradient(180deg, #fffdf0 0%, #faecc4 100%)',
    badgeBg: '#fefce8',
    accent: '#854d0e',
  },
  forest: {
    outer: 'linear-gradient(155deg, #dcfce7 0%, #16a34a 28%, #14532d 72%, #eab308 100%)',
    header: 'linear-gradient(90deg, #0f3d21 0%, #15803d 55%, #14532d 100%)',
    border: '#bbf7d0',
    paper: 'linear-gradient(180deg, #f7fff9 0%, #dcf5e3 100%)',
    badgeBg: '#f0fdf4',
    accent: '#14532d',
  },
  spirit: {
    outer: 'linear-gradient(155deg, #f3e8ff 0%, #9333ea 30%, #4c1d95 74%, #f5c542 100%)',
    header: 'linear-gradient(90deg, #3b0764 0%, #7e22ce 55%, #4c1d95 100%)',
    border: '#e9d5ff',
    paper: 'linear-gradient(180deg, #fdfaff 0%, #efe1fc 100%)',
    badgeBg: '#faf5ff',
    accent: '#581c87',
  },
  item: {
    outer: 'linear-gradient(155deg, #fef3c7 0%, #b47b1e 30%, #5c3a1e 74%, #fde68a 100%)',
    header: 'linear-gradient(90deg, #45230b 0%, #854d0e 55%, #5c3a1e 100%)',
    border: '#fde68a',
    paper: 'linear-gradient(180deg, #fffcf0 0%, #f5e5be 100%)',
    badgeBg: '#fffbeb',
    accent: '#78350f',
  },
  support: {
    outer: 'linear-gradient(155deg, #e0f2fe 0%, #0d9488 30%, #134e4a 74%, #f5c542 100%)',
    header: 'linear-gradient(90deg, #113c39 0%, #0f766e 55%, #134e4a 100%)',
    border: '#99f6e4',
    paper: 'linear-gradient(180deg, #f5fffe 0%, #d8f5f0 100%)',
    badgeBg: '#f0fdfa',
    accent: '#134e4a',
  },
};

export default function LegendCard({ card, size = 'md', selected, onClick, dim, onPreview }) {
  const w = size === 'sm' ? 'w-[144px]' : size === 'lg' ? 'w-[236px]' : 'w-[180px]';
  const themeKey = card.type === 'character' ? (card.element || 'fire') : card.type;
  const th = FRAME_THEME[themeKey] || FRAME_THEME.item;
  const highRarity = (card.stars || 1) >= 4 || card.type === 'spirit';

  return (
    <div className={`relative ${w} shrink-0 select-none`}>
      <button
        type="button"
        onClick={onClick}
        disabled={!onClick}
        style={{ background: th.outer }}
        className={`group w-full flex flex-col text-left rounded-[13px] p-[3.5px] shadow-[0_6px_16px_rgba(20,10,2,0.48)] transition-all duration-150 ${
          selected ? 'ring-[3.5px] ring-amber-300 -translate-y-2.5 shadow-[0_12px_24px_rgba(245,158,11,0.55)]' : ''
        } ${dim ? 'opacity-45 grayscale-[0.35]' : ''} ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
      >
        <div
          className="relative rounded-[10px] overflow-hidden border border-amber-950/50 flex flex-col w-full"
          style={{ background: th.paper }}
        >
          {/* Holographic foil shimmer on 4-5★ and Spirit cards */}
          {highRarity && <div className="tcg-foil absolute inset-0 z-10" />}

          {/* Ornate Header Banner */}
          <div
            style={{ background: th.header, borderBottom: `1.5px solid ${th.border}` }}
            className="relative flex items-center gap-1 px-1.5 h-[25px] shrink-0 text-amber-50 overflow-hidden"
          >
            {card.element ? (
              <ElementGem element={card.element} size={17} className="-ml-0.5 drop-shadow" />
            ) : (
              <span className="text-[9.5px] bg-gradient-to-b from-amber-200 to-amber-400 text-amber-950 font-black rounded px-1 py-[0.5px] border border-amber-700/60 shrink-0 leading-tight">
                {TYPE_TAG[card.type]}
              </span>
            )}
            <span className="font-display font-black text-[12px] leading-none tracking-tight whitespace-nowrap drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
              {card.name}
            </span>
            <span className="ml-auto shrink-0 flex items-center">
              {card.type === 'spirit' ? (
                <span className="font-num text-[10px] font-black text-amber-200 bg-black/35 px-1 rounded border border-amber-300/40">
                  LV{card.level || 1}
                </span>
              ) : (
                <StarRow count={Math.min(5, card.stars || 1)} size={size === 'lg' ? 12 : 9.5} />
              )}
            </span>
          </div>

          {/* Framed Illustration Window */}
          <div className="relative mx-1 mt-1 rounded-[7px] overflow-hidden border-[1.5px] border-[#8c5e1a] shadow-inner bg-stone-900 shrink-0">
            <img src={card.img} alt={card.name} className="w-full aspect-[4/3] object-cover block" loading="eager" />
            <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_10px_rgba(0,0,0,0.42)]" />
            {/* Type pill in bottom-left of art frame */}
            <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-black/65 backdrop-blur-[1px] border border-amber-300/50 px-1 py-[0.5px] text-[9px] font-bold text-amber-100 leading-none">
              {TYPE_TAG[card.type]}
            </span>
          </div>

          {/* Parchment Stat & Ability Box */}
          <div className="h-[64px] shrink-0 px-1.5 py-1 flex flex-col justify-between overflow-hidden">
            {card.type === 'character' ? (
              <>
                <div className="grid grid-cols-4 gap-0.5 bg-amber-950/[0.07] border border-amber-900/20 rounded-md px-1 py-[2px]">
                  <span className="flex items-center justify-center gap-0.5 text-[10.5px] font-num font-black text-rose-900" title="生命值 HP">
                    <StatIcon kind="hp" size={11} />
                    {card.hp}
                  </span>
                  <span className="flex items-center justify-center gap-0.5 text-[10.5px] font-num font-black text-amber-950" title="攻擊力 ATK">
                    <StatIcon kind="atk" size={11} />
                    {card.atk}
                  </span>
                  <span className="flex items-center justify-center gap-0.5 text-[10.5px] font-num font-black text-blue-950" title="防禦力 DEF">
                    <StatIcon kind="def" size={11} />
                    {card.def}
                  </span>
                  <span className="flex items-center justify-center gap-0.5 text-[10.5px] font-num font-black text-amber-900" title="速度 SPD">
                    <StatIcon kind="spd" size={11} />
                    {card.spd}
                  </span>
                </div>
                {card.passive && (
                  <p className="text-[9.5px] leading-[11.5px] text-[#3a200c] line-clamp-2">
                    <span className="inline-flex items-center gap-0.5 font-black" style={{ color: th.accent }}>
                      <StatIcon kind="bolt" size={10} />
                      {card.passive.name}：
                    </span>
                    <span className="font-bold text-stone-700">{card.passive.desc}</span>
                  </p>
                )}
              </>
            ) : (
              <div className="h-full flex items-center rounded-md bg-amber-950/[0.05] border border-amber-900/15 px-1.5 py-1">
                <p className="text-[10.5px] font-bold leading-[13.5px] text-[#3a200c]">{card.effect}</p>
              </div>
            )}
          </div>
        </div>
      </button>

      {onPreview && (
        <button
          type="button"
          aria-label={`放大檢視 ${card.name}`}
          title="放大檢視卡牌"
          className="absolute top-[31px] right-2 z-20 w-6 h-6 rounded-full bg-[#2b1606]/80 hover:bg-[#4a260b] border border-amber-300/75 text-amber-200 grid place-items-center shadow-md transition-transform hover:scale-110"
          onClick={(e) => {
            e.stopPropagation();
            onPreview(card);
          }}
        >
          <HudIcon kind="zoom" size={13} />
        </button>
      )}
    </div>
  );
}

export function CardBack({ size = 'md', label = null }) {
  const w = size === 'sm' ? 'w-[108px]' : size === 'lg' ? 'w-[210px]' : 'w-[152px]';
  return (
    <div className={`relative ${w} aspect-[3/4] rounded-[13px] p-[3px] bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-[0_8px_20px_rgba(0,0,0,0.55)] shrink-0`}>
      <img src="./cards/card_back.webp" alt="傳說卡背" className="w-full h-full object-cover rounded-[10px] block" />
      {label && (
        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#2b1606]/90 border border-amber-300/80 px-2.5 py-0.5 text-[10px] font-black text-amber-200 shadow">
          {label}
        </span>
      )}
    </div>
  );
}
