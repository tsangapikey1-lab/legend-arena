import React from 'react';
import {ELEMENTS} from '../data/cards.js';
const SHORT={character:'角',spirit:'靈',item:'道',support:'輔'};
export default function LegendCard({card,size='md',selected,onClick,dim,onPreview}){
  const w=size==='sm'?'w-[142px]':size==='lg'?'w-[230px]':'w-[176px]';
  const el=card.element?ELEMENTS[card.element]:null;
  const star=card.type==='spirit'?`LV${card.level||1}`:`★${card.stars||1}`;
  return <div className={`relative ${w} shrink-0`}>
    <button type="button" onClick={onClick} disabled={!onClick}
      className={`w-full flex flex-col text-left rounded-xl p-[3px] bg-gradient-to-b from-amber-200 via-yellow-600 to-amber-800 shadow-[0_4px_10px_rgba(0,0,0,.35)] ${selected?'ring-4 ring-sky-400 -translate-y-2':''} ${dim?'opacity-50':''} transition-transform`}>
      <div className="rounded-[9px] overflow-hidden bg-[#fff8e6] border border-amber-900/40 flex flex-col w-full">
        <div className="flex items-center gap-1 px-1.5 h-[24px] shrink-0 bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] text-white overflow-hidden">
          <span className="text-[10px] bg-amber-400 text-amber-950 font-black rounded px-1 shrink-0">{SHORT[card.type]}</span>
          <span className="font-black text-[12px] leading-none whitespace-nowrap">{card.name}</span>
          <span className="ml-auto text-[11px] font-black text-amber-300 shrink-0">{star}</span>
        </div>
        <img src={card.img} alt={card.name} className="w-full aspect-[4/3] object-cover block shrink-0"/>
        <div className={`${card.type==='character'?'h-[66px]':'h-[48px]'} shrink-0 px-1.5 py-1 bg-gradient-to-b from-white to-amber-50 overflow-hidden`}>
          {card.type==='character'
            ? <div className="flex flex-col h-full">
                <div className="flex items-center">
                <div className="grid grid-cols-2 gap-x-1.5 text-[11px] font-black tabular-nums text-slate-800 leading-[18px] whitespace-nowrap">
                  <span title="生命值">❤️{card.hp}</span><span title="攻擊力">⚔️{card.atk}</span>
                  <span title="防禦力">🛡️{card.def}</span><span title="速度">🪶{card.spd}</span>
                </div>
                <span className="ml-auto shrink-0 w-[26px] h-[26px] rounded-full grid place-items-center text-white text-[12px] font-black border-2 border-white shadow" style={{background:el.color}} title={el.label}>{el.label}</span>
                </div>
                {card.passive&&<p className="text-[9.5px] font-black leading-[11px] text-violet-900 mt-0.5">⚡{card.passive.name}：<span className="font-bold text-slate-700">{card.passive.desc}</span></p>}
              </div>
            : <p className="text-[10.5px] font-bold leading-[13.5px] text-slate-800">{card.effect}</p>}
        </div>
      </div>
    </button>
    {onPreview&&<button type="button" aria-label={`放大檢視 ${card.name}`} title="大卡檢視"
      className="absolute top-[28px] right-1 z-10 w-6 h-6 rounded-full bg-black/55 text-white text-[12px] grid place-items-center shadow"
      onClick={e=>{e.stopPropagation();onPreview(card);}}>🔍</button>}
  </div>;
}
export function CardBack({size='md'}){const w=size==='sm'?'w-[142px]':size==='lg'?'w-[230px]':'w-[176px]';
  return <img src="./cards/card_back.webp" alt="卡背" className={`${w} aspect-[3/4] object-cover rounded-xl shadow shrink-0`}/>;}
