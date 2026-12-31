import React,{useState} from 'react';
import {ELEMENTS} from '../data/cards.js';
import {cardOf,tollFor} from '../engine/arena.js';
import {CHECKPOINT_INDEX} from '../data/board.js';

// v0.3.0 sample-grade hand-painted map: 20 big tiles, 6x6 diamond ring.
export const TILE_W=166,TILE_H=83,ORIGIN_X=600,ORIGIN_Y=158,SLAB_H=24;
export const rcOf=i=>{
  if(i<=5)return[5,5-i];        // tile 0 south gate -> west corner
  if(i<=9)return[10-i,0];       // west -> north
  if(i<=15)return[0,i-10];      // tile 10 north checkpoint -> east
  return[i-15,5];               // east -> south
};
export const centerOf=i=>{const[r,c]=rcOf(i);return{cx:ORIGIN_X+(c-r)*(TILE_W/2),cy:ORIGIN_Y+(c+r)*(TILE_H/2),r,c};};

const FACE={
  fire:{top:'#fca5a5',top2:'#dc2626',left:'#991b1b',right:'#b91c1c',gem:'#fee2e2'},
  water:{top:'#93c5fd',top2:'#2563eb',left:'#1e3a8a',right:'#1d4ed8',gem:'#dbeafe'},
  wind:{top:'#fde047',top2:'#ca8a04',left:'#854d0e',right:'#a16207',gem:'#fef9c3'},
  forest:{top:'#86efac',top2:'#16a34a',left:'#14532d',right:'#15803d',gem:'#dcfce7'},
  start:{top:'#fde68a',top2:'#f59e0b',left:'#92400e',right:'#b45309',gem:'#fff7ed'},
  quiz:{top:'#d8b4fe',top2:'#9333ea',left:'#581c87',right:'#7e22ce',gem:'#f3e8ff'},
  supply:{top:'#5eead4',top2:'#0d9488',left:'#134e4a',right:'#0f766e',gem:'#ccfbf1'},
};
const ICON={start:'⭐',quiz:'❓',supply:'✨',fire:'🔥',water:'💧',wind:'💨',forest:'🌿'};
const dia=(cx,cy,w,h)=>`${cx},${cy-h/2} ${cx+w/2},${cy} ${cx},${cy+h/2} ${cx-w/2},${cy}`;
const TOWER_SIZE={1:[76,104],2:[94,98],3:[94,132]};

function Tower({cx,cy,color,guardian,level=1}){
  const[w,h]=TOWER_SIZE[level]||TOWER_SIZE[1];
  const tx=cx-16,baseY=cy+16,topY=baseY-h;
  return <g pointerEvents="none">
    {level===3&&<ellipse cx={tx} cy={cy+14} rx="52" ry="13" fill="#f5c542" opacity=".5"/>}
    <image href={`./world/tower_lv${level}.webp`} x={tx-w/2} y={topY} width={w} height={h}/>
    <line x1={tx} y1={topY+6} x2={tx} y2={topY-20} stroke="#5c3a1e" strokeWidth="3"/>
    <polygon points={`${tx},${topY-20} ${tx+24},${topY-13} ${tx},${topY-6}`} fill={color} stroke="#fff" strokeWidth="1.2"/>
    <text x={tx} y={cy+30} textAnchor="middle" fontSize="15" fontWeight="900" fill="#f5c542" stroke="#7c4a03" strokeWidth="0.6">{'★'.repeat(level)}</text>
    {guardian&&<g>
      <clipPath id={`gclip-${guardian.uid}`}><circle cx={cx+40} cy={cy-34} r="17"/></clipPath>
      <circle cx={cx+40} cy={cy-34} r="19" fill="#f5c542" stroke="#7c4a03" strokeWidth="2"/>
      <image href={guardian.card.img} x={cx+23} y={cy-51} width="34" height="34" clipPath={`url(#gclip-${guardian.uid})`} preserveAspectRatio="xMidYMid slice"/>
      <rect x={cx+18} y={cy-16} width="46" height="17" rx="8" fill="#fff8e6" stroke="#b47b1e"/>
      <text x={cx+41} y={cy-3.5} textAnchor="middle" fontSize="12" fontWeight="900" fill="#7c2d12">❤️{guardian.card.hp+((level||1)>=2?20:0)+((level||1)>=3?20:0)}</text>
    </g>}
  </g>;
}

export default function IsoBoard({game,previews=[],onPreview,displayPos,hopPi,popups=[]}){
  const[hover,setHover]=useState(null);
  const positions=game.players.map((p,i)=>displayPos?.[i]??p.pos);
  const tileGroup=t=>{
    const{cx,cy}=centerOf(t.index);const f=FACE[t.type==='territory'?t.element:t.type];
    const prev=previews.find(p=>p.pos===t.index);
    const here=positions.map((pos,i)=>pos===t.index?i:-1).filter(i=>i>=0);
    const quad=[[-32,-8],[32,-8],[-32,18],[32,18]];
    const guardian=t.guardianUid?{uid:t.guardianUid,card:cardOf(game,t.guardianUid)}:null;
    const w=TILE_W-7,h=TILE_H-3.5; // 3.5px inset grout gap
    const nameW=t.name.length*14+22;
    return <g key={t.index} className={prev?'iso-preview':undefined}
      transform={prev?'translate(0,-8)':undefined}
      onClick={prev?()=>onPreview(prev):()=>setHover(hover===t.index?null:t.index)}
      onMouseEnter={()=>setHover(t.index)} onMouseLeave={()=>setHover(null)}
      style={{cursor:'pointer'}} role="button"
      aria-label={prev?`${prev.dir>0?'順時針':'逆時針'}去${t.name}`:t.name}>
      <polygon points={`${cx-w/2},${cy} ${cx},${cy+h/2} ${cx},${cy+h/2+SLAB_H} ${cx-w/2},${cy+SLAB_H}`} fill={f.left}/>
      <polygon points={`${cx},${cy+h/2} ${cx+w/2},${cy} ${cx+w/2},${cy+SLAB_H} ${cx},${cy+h/2+SLAB_H}`} fill={f.right}/>
      <polygon points={dia(cx,cy,w,h)} fill={f.top} stroke={prev?'#f5c542':'#fff7ed'} strokeWidth={prev?5:2}/>
      <polygon points={dia(cx,cy,w*0.82,h*0.82)} fill={f.top2} opacity="0.6" stroke={f.gem} strokeWidth="1.6"/>
      <polygon points={dia(cx,cy-4,w*0.62,h*0.62)} fill="url(#gemSheen)" opacity="0.5"/>
      <polyline points={`${cx-w/2},${cy} ${cx},${cy-h/2} ${cx+w/2},${cy}`} fill="none" stroke="#ffffff" strokeWidth="2.6" opacity="0.8"/>
      {prev&&<polygon points={dia(cx,cy,TILE_W+10,TILE_H+10)} fill="none" stroke="#22d3ee" strokeWidth="4" className="iso-preview-ring"/>}
      <text x={cx} y={cy+2} textAnchor="middle" fontSize="30" pointerEvents="none"
        style={{filter:'drop-shadow(0 2px 2px rgba(0,0,0,.45))'}}>{ICON[t.type==='territory'?t.element:t.type]}</text>
      <g pointerEvents="none">
        <rect x={cx-nameW/2} y={cy+h/2-4} width={nameW} height="19" rx="9" fill="rgba(62,36,16,.82)" stroke="#f5c542" strokeWidth="1"/>
        <text x={cx} y={cy+h/2+10} textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#fff8e6">{t.name}</text>
      </g>
      {t.index===CHECKPOINT_INDEX&&<g pointerEvents="none"><rect x={cx-46} y={cy-64} width="92" height="22" rx="11" fill="#f59e0b" stroke="#fff" strokeWidth="2"/>
        <text x={cx} y={cy-48.5} textAnchor="middle" fontSize="14" fontWeight="900" fill="#451a03">🚩 折返點</text></g>}
      {t.owner!=null&&guardian&&<Tower cx={cx} cy={cy} color={game.players[t.owner].color} guardian={guardian} level={t.level||1}/>}
      {here.map((pi,k)=>{const[qx,qy]=here.length>1?quad[k]:[0,0];const dx=qx+(guardian?22:0),dy=qy+(guardian?10:0);return <g key={pi} pointerEvents="none"
        className={hopPi===pi?'iso-hop':undefined} style={{transformOrigin:`${cx+dx}px ${cy+dy}px`}}>
        <ellipse cx={cx+dx} cy={cy+dy+8} rx="25" ry="7.5" fill="rgba(0,0,0,.35)"/>
        <image href={`./world/pawn_p${pi}.webp`} x={cx+dx-41} y={cy+dy-74} width="82" height="82"/>
      </g>;})}
      {prev&&<g pointerEvents="none">
        <rect x={cx-66} y={cy-104} width="132" height="26" rx="13" fill={prev.dir>0?'#0369a1':'#7c2d12'} stroke="#f5c542" strokeWidth="2.5"/>
        <text x={cx} y={cy-86} textAnchor="middle" fontSize="15" fontWeight="900" fill="#fff">{prev.dir>0?'↻ 順時針':'↺ 逆時針'}</text>
      </g>}
      {hover===t.index&&!prev&&<g pointerEvents="none">
        <rect x={cx-92} y={cy-128} width="184" height={guardian?74:52} rx="12" fill="#fbf2d5" stroke="#b47b1e" strokeWidth="2.5"/>
        <text x={cx} y={cy-106} textAnchor="middle" fontSize="15" fontWeight="900" fill="#3e2410">{t.name}{t.type==='territory'?` · ${ELEMENTS[t.element].label}屬性`:''}</text>
        <text x={cx} y={cy-86} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#5c3a1e">
          {t.type==='territory'?(t.owner!=null?`領主 ${game.players[t.owner].name} · Lv${t.level||1} 要塞 · 過路費 ${tollFor(game,t)}`:'空地 · 可派角色卡佔領')
            :t.type==='start'?'起點營地 · 過折返點返嚟 +200'
            :t.type==='quiz'?(t.index===CHECKPOINT_INDEX?'🚩 折返點 · 智能地域挑戰':'智能地域 · 5 秒挑戰 +180/-100')
            :'補給驛站 · +120 點抽 1 卡'}</text>
        {guardian&&<text x={cx} y={cy-66} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#7c2d12">守軍 {guardian.card.name} ❤️{guardian.card.hp}</text>}
      </g>}
    </g>;
  };
  const sorted=[...game.tiles].sort((a,b)=>{const[ra,ca]=rcOf(a.index),[rb,cb]=rcOf(b.index);return(ra+ca)-(rb+cb);});
  const back=sorted.filter(t=>{const[r,c]=rcOf(t.index);return r+c<=4;});
  const front=sorted.filter(t=>{const[r,c]=rcOf(t.index);return r+c>=5;});
  return <svg viewBox="0 0 1200 840" className="w-full h-full" role="img" aria-label="2.5D 手繪浮空島棋盤" preserveAspectRatio="xMidYMid meet">
    <defs>
      <linearGradient id="gemSheen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity=".85"/><stop offset=".55" stopColor="#ffffff" stopOpacity=".12"/><stop offset="1" stopColor="#000000" stopOpacity=".18"/>
      </linearGradient>
    </defs>
    <ellipse cx="600" cy="812" rx="420" ry="24" fill="rgba(255,255,255,.5)"/>
    {/* Layer 1 hand-painted island base */}
    <image href="./world/island_full.webp" x="65" y="30" width="1070" height="767" pointerEvents="none"/>
    {/* Layer 2 back tiles */}
    {back.map(tileGroup)}
    {/* Layer 3 castle depth overlay */}
    <image href="./world/castle_overlay.webp" x="330" y="36" width="541" height="470" pointerEvents="none"/>
    {/* Layer 4 side + front tiles */}
    {front.map(tileGroup)}
    {/* floating event popups */}
    {popups.map(p=>{const{cx,cy}=centerOf(p.tile);return <text key={p.id} x={cx} y={cy-70} textAnchor="middle"
      fontSize="30" fontWeight="900" fill={p.color||'#f59e0b'} stroke="#451a03" strokeWidth="5" paintOrder="stroke"
      className="float-popup" pointerEvents="none">{p.text}</text>;})}
  </svg>;
}
