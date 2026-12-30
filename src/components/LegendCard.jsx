import React from 'react';
import {ELEMENTS,TYPE_LABEL} from '../data/cards.js';
export default function LegendCard({card,size='md',selected,onClick,dim}){
  const w=size==='sm'?'w-[104px]':size==='lg'?'w-[210px]':'w-[150px]';
  const el=card.element?ELEMENTS[card.element]:null;
  return <button type="button" onClick={onClick} disabled={!onClick}
    className={`${w} shrink-0 text-left rounded-xl p-[3px] bg-gradient-to-b from-amber-200 via-yellow-600 to-amber-800 shadow-[0_4px_10px_rgba(0,0,0,.35)] ${selected?'ring-4 ring-sky-400 -translate-y-2':''} ${dim?'opacity-50':''} transition-transform`}>
    <div className="rounded-[9px] overflow-hidden bg-[#fff8e6] border border-amber-900/40">
      <div className="flex items-center gap-1 px-1.5 py-1 bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] text-white">
        <span className="text-[9px] bg-amber-400 text-amber-950 font-bold rounded px-1">{TYPE_LABEL[card.type]}</span>
        <span className="text-[10px] text-amber-300">{'★'.repeat(card.stars||1)}{card.level?` LV${card.level}`:''}</span>
        <span className="ml-auto font-black text-[12px] leading-none whitespace-nowrap">{card.name}</span>
      </div>
      <img src={card.img} alt={card.name} className="w-full aspect-[4/3] object-cover block"/>
      <div className="relative px-1.5 py-1 min-h-[34px] bg-gradient-to-b from-white to-amber-50">
        {card.type==='character'
          ? <div className="flex gap-1.5 text-[11px] font-black tabular-nums text-slate-800">
              <span>❤️{card.hp}</span><span>⚔️{card.atk}</span><span>🛡️{card.def}</span><span>🪶{card.spd}</span>
              <span className="ml-auto w-5 h-5 rounded-full grid place-items-center text-white text-[11px] border-2 border-white shadow" style={{background:el.color}} title={el.label}>{el.label}</span>
            </div>
          : <p className="text-[11px] font-bold leading-tight text-slate-800">{card.effect}</p>}
      </div>
    </div>
  </button>;
}
export function CardBack({size='md'}){const w=size==='sm'?'w-[104px]':'w-[150px]';
  return <img src="/cards/card_back.webp" alt="卡背" className={`${w} aspect-[3/4] object-cover rounded-xl shadow`}/>;}
