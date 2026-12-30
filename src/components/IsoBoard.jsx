import React from 'react';
import {ELEMENTS} from '../data/cards.js';
import {cardOf} from '../engine/arena.js';

// Strict 2:1 isometric projection per spec
export const TILE_W=114,TILE_H=57,ORIGIN_X=500,ORIGIN_Y=128,SLAB_H=22;
export const rcOf=i=>{if(i<=6)return[0,i];if(i<=11)return[i-6,6];if(i<=18)return[6,18-i];return[24-i,0];};
export const centerOf=i=>{const[r,c]=rcOf(i);return{cx:ORIGIN_X+(c-r)*(TILE_W/2),cy:ORIGIN_Y+(c+r)*(TILE_H/2),r,c};};

const FACE={
  fire:{top:'#f87171',top2:'#dc2626',left:'#991b1b',right:'#b91c1c',gem:'#fecaca'},
  water:{top:'#60a5fa',top2:'#2563eb',left:'#1e3a8a',right:'#1d4ed8',gem:'#bfdbfe'},
  wind:{top:'#facc15',top2:'#ca8a04',left:'#854d0e',right:'#a16207',gem:'#fef9c3'},
  forest:{top:'#4ade80',top2:'#16a34a',left:'#14532d',right:'#15803d',gem:'#bbf7d0'},
  start:{top:'#fde68a',top2:'#f59e0b',left:'#92400e',right:'#b45309',gem:'#fff7ed'},
  quiz:{top:'#c084fc',top2:'#9333ea',left:'#581c87',right:'#7e22ce',gem:'#f3e8ff'},
  supply:{top:'#5eead4',top2:'#0d9488',left:'#134e4a',right:'#0f766e',gem:'#ccfbf1'},
};
const ICON={start:'⭐',quiz:'❓',supply:'✨'};
const dia=(cx,cy,w=TILE_W,h=TILE_H)=>`${cx},${cy-h/2} ${cx+w/2},${cy} ${cx},${cy+h/2} ${cx-w/2},${cy}`;

function Tower({cx,cy,color,guardian,level=1}){
  // Base/glow/stars stay planted on the tile (cy+8/cy+12/cy+17); only the
  // tower top, crenellations, gold spire and flagpole grow upward by level.
  const rise=level===3?22:level===2?12:0;const gold=level===3;const top=cy-26-rise;
  return <g pointerEvents="none">
    {gold&&<ellipse cx={cx} cy={cy+12} rx="30" ry="9" fill="#f5c542" opacity=".55"/>}
    {level>=2&&<polygon points={`${cx-16},${cy+8} ${cx+16},${cy+8} ${cx+13},${cy-8} ${cx-13},${cy-8}`} fill="#c9b78f" stroke="#8a7350" strokeWidth="1.5"/>}
    <polygon points={`${cx-13},${cy+8} ${cx+13},${cy+8} ${cx+10},${top} ${cx-10},${top}`} fill={gold?'#f3d98b':'#d6c7a8'} stroke={gold?'#b47b1e':'#8a7350'} strokeWidth="1.5"/>
    <polygon points={`${cx+13},${cy+8} ${cx+10},${top} ${cx+16},${top-4} ${cx+18},${cy+4}`} fill="#b3a17e" stroke="#8a7350" strokeWidth="1.2"/>
    {[-11,-4,3,10].map(dx=><rect key={dx} x={cx+dx-2.5} y={top-8} width="5" height="9" fill={gold?'#f5c542':'#e7dcc0'} stroke="#8a7350"/>)}
    {level>=2&&[-8,0,8].map(dx=><rect key={'b'+dx} x={cx+dx-2.5} y={cy-16} width="5" height="7" fill={gold?'#f5c542':'#e7dcc0'} stroke="#8a7350"/>)}
    {gold&&<polygon points={`${cx-14},${top-8} ${cx+14},${top-8} ${cx},${top-26}`} fill="#f5c542" stroke="#b47b1e" strokeWidth="1.5"/>}
    <rect x={cx-12} y={top-1} width="26" height="4" fill="#c9b78f"/>
    <path d={`M${cx-4} ${cy+6} v-9 a4 4 0 0 1 8 0 v9 z`} fill="#4a311e"/>
    <line x1={cx+1} y1={top-8} x2={cx+1} y2={top-24} stroke="#5c3a1e" strokeWidth="2"/>
    <polygon points={`${cx+1},${top-24} ${cx+17},${top-19} ${cx+1},${top-14}`} fill={color} stroke="#fff" strokeWidth="0.8"/>
    <text x={cx} y={cy+17} textAnchor="middle" fontSize={level===3?12:10} fontWeight="900" fill="#f5c542" stroke="#7c4a03" strokeWidth="0.4">{'★'.repeat(level)}</text>
    {guardian&&<g>
      <clipPath id={`gclip-${guardian.uid}`}><circle cx={cx+24} cy={cy-18} r="13"/></clipPath>
      <circle cx={cx+24} cy={cy-18} r="14.5" fill="#f5c542" stroke="#7c4a03" strokeWidth="1.5"/>
      <image href={guardian.card.img} x={cx+11} y={cy-31} width="26" height="26" clipPath={`url(#gclip-${guardian.uid})`} preserveAspectRatio="xMidYMid slice"/>
      <rect x={cx+10} y={cy-6} width="30" height="13" rx="6" fill="#fff8e6" stroke="#b47b1e"/>
      <text x={cx+25} y={cy+4} textAnchor="middle" fontSize="10" fontWeight="900" fill="#7c2d12">❤️{guardian.card.hp+((level||1)>=2?20:0)+((level||1)>=3?20:0)}</text>
    </g>}
  </g>;
}

export default function IsoBoard({game,previews=[],onPreview,displayPos,hopPi}){
  const positions=game.players.map((p,i)=>displayPos?.[i]??p.pos);
  const tileGroup=t=>{
    const{cx,cy}=centerOf(t.index);const f=FACE[t.type==='territory'?t.element:t.type];
    const prev=previews.find(p=>p.pos===t.index);
    const here=positions.map((pos,i)=>pos===t.index?i:-1).filter(i=>i>=0);
    const quad=[[-16,-4],[16,-4],[-16,10],[16,10]];
    const guardian=t.guardianUid?{uid:t.guardianUid,card:cardOf(game,t.guardianUid)}:null;
    const label=t.type==='territory'?`${ELEMENTS[t.element].label}·${t.name}`:t.name;
    return <g key={t.index} className={prev?'iso-preview':undefined}
      transform={prev?'translate(0,-8)':undefined}
      onClick={prev?()=>onPreview(prev):undefined}
      style={prev?{cursor:'pointer'}:undefined} role={prev?'button':undefined}
      aria-label={prev?`${prev.dir>0?'順時針':'逆時針'}去${t.name}`:undefined}>
      <polygon points={`${cx-TILE_W/2},${cy} ${cx},${cy+TILE_H/2} ${cx},${cy+TILE_H/2+SLAB_H} ${cx-TILE_W/2},${cy+SLAB_H}`} fill={f.left}/>
      <polygon points={`${cx},${cy+TILE_H/2} ${cx+TILE_W/2},${cy} ${cx+TILE_W/2},${cy+SLAB_H} ${cx},${cy+TILE_H/2+SLAB_H}`} fill={f.right}/>
      <polygon points={dia(cx,cy)} fill={f.top} stroke={prev?'#f5c542':'#fff7ed'} strokeWidth={prev?4:1.6}/>
      <polygon points={dia(cx,cy,TILE_W*0.8,TILE_H*0.8)} fill={f.top2} opacity="0.55" stroke={f.gem} strokeWidth="1.2"/>
      <polyline points={`${cx-TILE_W/2},${cy} ${cx},${cy-TILE_H/2} ${cx+TILE_W/2},${cy}`} fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.75"/>
      {prev&&<polygon points={dia(cx,cy,TILE_W+8,TILE_H+8)} fill="none" stroke="#22d3ee" strokeWidth="3" className="iso-preview-ring"/>}
      <text x={cx} y={cy-(guardian?16:6)} textAnchor="middle" fontSize="15" pointerEvents="none">{t.type==='territory'?{fire:'🔥',water:'💧',wind:'💨',forest:'🌿'}[t.element]:ICON[t.type]}</text>
      <text x={cx} y={cy+(guardian?22:11)} textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#fff" stroke="rgba(0,0,0,.45)" strokeWidth="2.6" paintOrder="stroke" pointerEvents="none">{label}</text>
      {t.index===12&&<g pointerEvents="none"><rect x={cx-34} y={cy-46} width="68" height="17" rx="8" fill="#f59e0b" stroke="#fff" strokeWidth="1.5"/>
        <text x={cx} y={cy-33.5} textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#451a03">🚩 折返點</text></g>}
      {t.owner!=null&&guardian&&<Tower cx={cx-14} cy={cy-10} color={game.players[t.owner].color} guardian={guardian} level={t.level||1}/>}
      {here.map((pi,k)=>{const[qx,qy]=here.length>1?quad[k]:[0,0];const dx=qx+(guardian?10:0),dy=qy+(guardian?8:0);return <g key={pi} pointerEvents="none"
        className={hopPi===pi?'iso-hop':undefined} style={{transformOrigin:`${cx+dx}px ${cy+dy}px`}}>
        <ellipse cx={cx+dx} cy={cy+dy+16} rx="17" ry="5.5" fill="rgba(0,0,0,.35)"/>
        <image href={`./world/pawn_p${pi}.webp`} x={cx+dx-24} y={cy+dy-46} width="48" height="48"/>
      </g>;})}
      {prev&&<g pointerEvents="none">
        <rect x={cx-52} y={cy-72} width="104" height="20" rx="10" fill={prev.dir>0?'#0369a1':'#7c2d12'} stroke="#f5c542" strokeWidth="2"/>
        <text x={cx} y={cy-57.5} textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#fff">{prev.dir>0?'↻ 順時針':'↺ 逆時針'}</text>
      </g>}
    </g>;
  };
  const sorted=[...game.tiles].sort((a,b)=>{const[ra,ca]=rcOf(a.index),[rb,cb]=rcOf(b.index);return(ra+ca)-(rb+cb);});
  const back=sorted.filter(t=>{const[r,c]=rcOf(t.index);return r+c<=6;});
  const front=sorted.filter(t=>{const[r,c]=rcOf(t.index);return r+c>=7;});
  return <svg viewBox="0 0 1000 660" className="w-full h-full" role="img" aria-label="2.5D 浮空島棋盤" preserveAspectRatio="xMidYMid meet">
    <defs>
      <linearGradient id="grassEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#84cc16"/><stop offset="1" stopColor="#65a30d"/></linearGradient>
      <linearGradient id="rockWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8b6343"/><stop offset=".55" stopColor="#6b482e"/><stop offset="1" stopColor="#4a311e"/></linearGradient>
    </defs>
    {/* soft cloud shadow + floating crystals */}
    <ellipse cx="500" cy="636" rx="330" ry="20" fill="rgba(255,255,255,.55)"/>
    <ellipse cx="300" cy="624" rx="150" ry="14" fill="rgba(255,255,255,.45)"/>
    <ellipse cx="710" cy="626" rx="170" ry="15" fill="rgba(255,255,255,.45)"/>
    {[[150,520],[855,505],[215,575],[790,568]].map(([x,y],i)=><polygon key={i} points={`${x},${y-16} ${x+10},${y} ${x},${y+18} ${x-10},${y}`} fill="#7dd3fc" opacity=".85" stroke="#e0f2fe"/>)}
    {/* floating island foundation: jagged hand-cut rock strata */}
    <polygon points="118,330 500,140 882,330 828,386 792,382 760,470 706,458 668,522 596,548 548,596 500,640 452,596 404,548 332,522 294,458 240,470 208,382 172,386" fill="url(#rockWall)"/>
    <polygon points="172,386 240,470 294,458 332,522 404,548 452,596 500,640 500,470 382,430 300,392" fill="#4a311e" opacity=".72"/>
    <polygon points="828,386 760,470 706,458 668,522 596,548 548,596 500,640 500,470 618,430 700,392" fill="#6b482e" opacity=".78"/>
    <polygon points="208,382 300,392 382,430 500,470 452,596 404,548 332,522 294,458 240,470" fill="#7a5436" opacity=".55"/>
    <polygon points="792,382 700,392 618,430 500,470 548,596 596,548 668,522 706,458 760,470" fill="#8b6343" opacity=".5"/>
    <polyline points="240,470 330,492 404,548 500,574 596,548 670,492 760,470" fill="none" stroke="#3e2410" strokeWidth="3" opacity=".45"/>
    <polyline points="294,458 382,486 500,512 618,486 706,458" fill="none" stroke="#a67c52" strokeWidth="2.5" opacity=".55"/>
    <polygon points="118,330 500,140 882,330 840,352 500,182 160,352" fill="url(#grassEdge)"/>
    <polygon points="160,352 500,182 840,352 792,382 760,470 706,458 668,522 596,548 548,596 500,640 452,596 404,548 332,522 294,458 240,470 208,382" fill="#65a30d" opacity=".18"/>
    {/* painter's depth: back tiles (r+c<=5, plus side corners =6) -> citadel (depth 6) -> front tiles */}
    {back.map(tileGroup)}
    <image href="./world/center_citadel.webp" x="285" y="96" width="430" height="414" pointerEvents="none"/>
    {front.map(tileGroup)}
  </svg>;
}
