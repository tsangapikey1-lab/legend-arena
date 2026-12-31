import React,{useEffect,useMemo,useRef,useState} from 'react';
import {CARDS,ELEMENTS} from './data/cards.js';
import {createGame,beginTurn,rollDice,useItem,chooseDirection,previewLanding,tollFor,occupy,ownTerritory,payToll,attackTerritory,resolveDefense,finishCombat,resolveQuiz,aiPrepareMove,aiResolveLanding,aiTurnDirectorKey,cardOf,finalStandings,isFinalFever,FEVER_EVENTS,UPGRADE_COST} from './engine/arena.js';
import {startBgm,setBgmEnabled,setBgmMode} from './engine/bgm.js';
import {profileWithTitle,recordGameResult} from './engine/profile.js';
import LegendCard from './components/LegendCard.jsx';
import IsoBoard,{centerOf} from './components/IsoBoard.jsx';
import Dice3D from './components/Dice3D.jsx';
import {sfx,setMuted} from './engine/sfx.js';

const SKY={backgroundImage:"url('./world/sky_backdrop.webp')",backgroundSize:'cover',backgroundPosition:'center'};
function Rules({onClose}){return <div className="fixed inset-0 bg-black/50 grid place-items-center z-50 p-3" onClick={onClose}>
  <div className="rpg-parchment max-w-lg rounded-2xl p-5 text-sm leading-relaxed max-h-[92vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
  <h2 className="font-black text-xl mb-2">📜 規則速覽</h2>
  <ul className="list-disc pl-5 space-y-1">
    <li>4 人對局 8／12 回合，每人 2,000 點、30 張卡組、起始 5 手牌（上限 6）。</li>
    <li>回合：抽 1 卡 → 可用 1 張道具 → 擲骰 → <b>揀順時針／逆時針方向</b>移動（可直接點棋盤發光落點）。</li>
    <li>先過 🚩 折返點（北門 Tile 10）再經起點先 +200（飛鷹召還哨例外）；補給驛站 +120 抽 1 卡；智能地域 5 秒挑戰 +180／-100。</li>
    <li>空地派角色卡佔領 +50；自己領地領收益 +80、換駐守，或升級要塞 Lv2（250 點）／Lv3（450 點，守軍加成、通行費 350／650、終局估值 450／800）。通行費 = 要塞基礎費 × 同色連鎖倍率（1／1.4／2.0，3 格獨佔），終盤再 ×1.5；或攻城決鬥，攻破後要塞重置 Lv1。</li>
    <li>12 隻角色各有招牌被動絕技（卡面 ⚡ 標示）；AI 攻城時底牌暗蓋，開戰同時翻牌揭曉。</li>
    <li>最後 3 回合 🔥 終盤決戰：隨機全場奇遇（黃金起點 +400／元素狂潮相剋 ×1.45／豪賭擂台攻城 +200）。</li>
    <li>AI 攻打你領地時有防守準備，可揀精靈＋輔助迎戰。</li>
    <li>決鬥：各可附身 1 精靈＋1 輔助；地形共鳴 HP+15 ATK+10；屬性相剋 🔥火&gt;🌿森&gt;💨風&gt;💧水&gt;🔥火 ×1.2（元素狂潮 ×1.45）；闖入者先攻，上限 10 回合平手守方勝。用完／戰敗卡全部退回牌庫底，永不消失。</li>
    <li>終局總分 = 點數 + 領地估值（Lv1 200／Lv2 450／Lv3 800，同色共鳴額外 +100）。最高分成為傳說之王 👑，局外累積傳說金幣與段位稱號。</li>
  </ul><button className="rpg-btn mt-4 w-full py-2" onClick={onClose}>明白，開戰！</button></div></div>;}

function Quiz({onDone}){
  const colors=[['紅','#dc2626'],['藍','#2563eb'],['黃','#ca8a04'],['綠','#16a34a']];
  const [q]=useState(()=>{const word=Math.floor(Math.random()*4);let ink=Math.floor(Math.random()*4);if(ink===word)ink=(ink+1)%4;return{word,ink};});
  const [leftMs,setLeftMs]=useState(5000);const done=useRef(false);
  useEffect(()=>{const t=setInterval(()=>setLeftMs(v=>{const n=v-50;if(n<=0){clearInterval(t);if(!done.current){done.current=true;onDone(false);}return 0;}return n;}),50);return()=>clearInterval(t);},[]);
  return <div className="fixed inset-0 bg-black/50 grid place-items-center z-50 p-3"><div className="rpg-parchment rounded-2xl p-6 text-center w-[340px] max-w-[94vw]">
    <h3 className="font-black text-lg">❓ 智能地域 · 極速反應</h3>
    <p className="text-sm mt-1">唔好讀字義！揀出文字嘅<b>墨水顏色</b>（{(leftMs/1000).toFixed(1)} 秒）</p>
    <div className="h-2.5 bg-[#d8c491] rounded overflow-hidden mt-2"><div className="h-full bg-violet-600" style={{width:`${leftMs/50}%`,transition:'width 50ms linear'}}/></div>
    <div className="text-7xl font-black my-4" style={{color:colors[q.ink][1]}}>{colors[q.word][0]}</div>
    <div className="grid grid-cols-4 gap-2">{colors.map(([n,c],i)=><button key={n} className="py-2 rounded-lg text-white font-black border-b-4 border-black/30" style={{background:c}}
      onClick={()=>{if(!done.current){done.current=true;onDone(i===q.ink);}}}>{n}</button>)}</div>
  </div></div>;
}

function PlayerHud({game,i,className=''}){
  const p=game.players[i];const row=finalStandings(game).find(r=>r.player===i);
  const active=game.current===i&&!game.finished;
  return <div className={`rpg-wood rounded-2xl px-2 py-1.5 flex items-center gap-2 ${className}`}>
    <img src={`./world/avatar_p${i}.webp`} alt={p.name} className={`w-11 h-11 lg:w-14 lg:h-14 rounded-full object-cover border-[3px] shrink-0 ${active?'gold-pulse border-amber-300':'border-[#b47b1e]'}`}/>
    <div className="min-w-0 leading-tight">
      <div className="font-black text-[13px] lg:text-sm truncate" style={{color:p.color==='#2563eb'?'#93c5fd':p.color}}>{p.name}{active?' ▶':''}</div>
      <div className="font-black text-base lg:text-xl tabular-nums text-amber-300 leading-none">{row.total}<span className="text-[10px] text-amber-100/80"> 總分</span></div>
      <div className="text-[10px] lg:text-[11px] font-bold tabular-nums whitespace-nowrap">💰{p.points} 🏰{row.lands} ⚔️{p.wins} 🃏{p.hand.length}{p.checkpointCleared?' 🚩':''}{p.skipNext?' 💤':''}</div>
    </div>
  </div>;
}

export default function App(){
  const [screen,setScreen]=useState('lobby');const [rounds,setRounds]=useState(12);
  const [game,setGame]=useState(null);const [sel,setSel]=useState(null);const [spirit,setSpirit]=useState(null);const [support,setSupport]=useState(null);
  const [compass,setCompass]=useState(3);const [speed,setSpeed]=useState(1);const [mutedUi,setMutedUi]=useState(false);const [rules,setRules]=useState(false);
  const [showCombat,setShowCombat]=useState(false);const [playerName,setPlayerName]=useState('冒險者');const [preview,setPreview]=useState(null);
  const [logOpen,setLogOpen]=useState(false);const [rolling,setRolling]=useState(false);
  const [bgmOn,setBgmOn]=useState(true);const [aiBubble,setAiBubble]=useState(null);const [popups,setPopups]=useState([]);
  const [camMode,setCamMode]=useState('follow');const [manualCam,setManualCam]=useState({zoom:1,x:0,y:0});
  const boardRef=useRef(null);const [boardSize,setBoardSize]=useState({w:0,h:0});
  const gameRef=useRef(null);gameRef.current=game;const speedRef=useRef(1);speedRef.current=speed;
  const dragRef=useRef(null);const draggedRef=useRef(false);const [dragging,setDragging]=useState(false);const [profile,setProfile]=useState(()=>profileWithTitle());
  const recordedRef=useRef('');
  const [anim,setAnim]=useState(null);const animSig=useRef('');
  const me=game?.players[0];const myTurn=game&&!game.finished&&game.current===0;
  const start=()=>{const s=beginTurn(createGame({seed:Math.floor(Math.random()*1e9),totalRounds:rounds,playerName:playerName.trim()||'冒險者'}));animSig.current='';setAnim(null);setGame(s);setScreen('game');setSel(null);setSpirit(null);setSupport(null);sfx.win();};
  // pawn hop animation along game.lastPath (player 250ms/tile, AI 260ms/tile at 1x)
  useEffect(()=>{
    if(!game||game.lastMover==null||!game.lastPath||game.lastPath.length<2)return;
    const sig=`${game.lastMover}|${game.lastPath.join(',')}|${game.log.length}`;
    if(animSig.current===sig)return;animSig.current=sig;
    if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    let idx=0;setAnim({pi:game.lastMover,pos:game.lastPath[0]});
    const t=setInterval(()=>{idx++;if(idx>=game.lastPath.length){clearInterval(t);setAnim(null);return;}
      setAnim({pi:game.lastMover,pos:game.lastPath[idx]});sfx.step();},[game.lastMover===0?250:260,160,80][speedRef.current-1]);
    return()=>clearInterval(t);
  },[game]);
  useEffect(()=>{const kick=()=>startBgm();window.addEventListener('pointerdown',kick,{once:true});return()=>window.removeEventListener('pointerdown',kick);},[]);
  useEffect(()=>{setBgmMode(showCombat||(game&&isFinalFever(game))?'battle':'board');},[showCombat,game?.round,game?.finished]);
  useEffect(()=>{if(game?.finished&&game.standings){const key=`${game.seed}-${game.totalRounds}-${game.standings[0].total}`;
    if(recordedRef.current!==key){recordedRef.current=key;const rank=game.standings.findIndex(r=>r.player===0)+1;setProfile(recordGameResult(rank));}}},[game?.finished]);
  // board container size for camera math
  useEffect(()=>{const el=boardRef.current;if(!el)return;const ro=new ResizeObserver(()=>setBoardSize({w:el.clientWidth,h:el.clientHeight}));ro.observe(el);setBoardSize({w:el.clientWidth,h:el.clientHeight});return()=>ro.disconnect();},[screen]);
  // floating popups from state diffs
  const prevGameRef=useRef(null);
  useEffect(()=>{const prev=prevGameRef.current;prevGameRef.current=game;if(!game||!prev||prev.seed!==game.seed)return;
    const adds=[];const stamp=Date.now()+Math.random();
    game.players.forEach((pl,i)=>{const d=pl.points-prev.players[i].points;
      if(d!==0)adds.push({id:`${stamp}-p${i}`,tile:pl.pos,text:`${d>0?'+':''}${d}!`,color:d>0?'#f59e0b':'#dc2626'});
      if(!prev.players[i].checkpointCleared&&pl.checkpointCleared)adds.push({id:`${stamp}-c${i}`,tile:10,text:'🚩 折返旗！',color:'#f59e0b'});});
    game.tiles.forEach((t,i)=>{if((t.level||0)>(prev.tiles[i].level||0)&&t.level>1)adds.push({id:`${stamp}-t${i}`,tile:i,text:`🏰 Lv${t.level}!`,color:'#f5c542'});});
    if(adds.length){setPopups(cur=>[...cur,...adds].slice(-8));
      setTimeout(()=>setPopups(cur=>cur.filter(x=>!adds.some(a=>a.id===x.id))),1150);}
  },[game]);
  // AI three-beat director: announce -> item/dice+hop -> resolve+settle.
  // aiTurnDirectorKey excludes phase so item->landing keeps this effect alive.
  const aiKeyRef=useRef('');const aiTokenRef=useRef(0);
  const aiTurnKey=aiTurnDirectorKey(game,screen);
  useEffect(()=>{if(!aiTurnKey||aiKeyRef.current===aiTurnKey)return;aiKeyRef.current=aiTurnKey;
    const token=++aiTokenRef.current;const alive=()=>aiTokenRef.current===token;
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    let rollTimer=null;
    (async()=>{const sp=speedRef.current;
      const announce=[750,360,140][sp-1],hopMs=[260,160,80][sp-1],settle=[1000,480,180][sp-1];
      const g0=gameRef.current;if(!g0)return;
      const ai=g0.players[g0.current];
      if(g0.phase==='landing'){await wait(settle);if(!alive())return;
        const resolved=aiResolveLanding(gameRef.current);
        if(resolved.phase==='defend'){setGame(resolved);setAiBubble(null);return;}
        setAiBubble(resolved.log[resolved.log.length-1]);
        await wait(settle);if(!alive())return;
        setGame(resolved);setAiBubble(null);return;}
      // beat 1: announce
      setAiBubble(`${['','🔥','🛡️','🧠'][g0.current]} ${ai.name} 嘅回合…`);sfx.click();
      await wait(announce);if(!alive())return;
      // beat 2: item/dice + hop
      const prepared=aiPrepareMove(gameRef.current);
      if(prepared.finished||prepared.current!==g0.current){
        // e.g. eagle whistle ends turn early: show result, settle, then apply
        setAiBubble(prepared.log[prepared.log.length-1]);
        await wait(settle);if(!alive())return;
        setGame(prepared);setAiBubble(null);return;
      }
      setGame(prepared);setRolling(true);sfx.dice();
      rollTimer=setTimeout(()=>setRolling(false),580);
      setAiBubble(prepared.lastItemUsed?`🃏 ${ai.name} 使用道具！`:`🎲 ${ai.name} 擲出 ${prepared.lastRoll} 點！`);
      await wait(announce);if(!alive())return;
      const hops=Math.max(0,(prepared.lastPath?.length||1)-1);
      const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      await wait(reduced?60:hops*hopMs+hopMs);if(!alive())return;
      // beat 3: show result + settle BEFORE applying, so switching current
      // does not trigger cleanup and skip the landing pause / bubble clear
      const resolved=aiResolveLanding(prepared);
      if(resolved.phase==='defend'){setGame(resolved);setAiBubble(null);return;}
      setAiBubble(resolved.log[resolved.log.length-1]);
      await wait(settle);if(!alive())return;
      setGame(resolved);setAiBubble(null);
    })();
    return()=>{aiTokenRef.current++;aiKeyRef.current='';if(rollTimer)clearTimeout(rollTimer);setRolling(false);setAiBubble(null);};
  },[aiTurnKey]);
  useEffect(()=>{if(game?.phase==='combatDone'&&(game.lastCombat?.attackerPi===0||game.lastCombat?.defenderPi===0)&&!anim)setShowCombat(true);},[game?.phase,game?.lastCombat,anim]);
  const act=(fn,sound)=>{try{setGame(g=>fn(g));setSel(null);setSpirit(null);setSupport(null);sound&&sound();}catch(e){alert(e.message);}};
  const doRoll=()=>{setRolling(true);act(g=>rollDice(g),sfx.dice);setTimeout(()=>setRolling(false),580);};
  const handCards=useMemo(()=>me?me.hand.map(uid=>({uid,card:cardOf(game,uid)})):[],[game]);

  if(screen==='lobby')return <div className="min-h-screen text-[#3e2410]" style={SKY}>
    <div className="max-w-6xl mx-auto px-3 pt-5 pb-8">
      <div className="relative text-center">
        <img src="./world/center_citadel.webp" alt="浮空島城堡" className="mx-auto w-[min(420px,80vw)] drop-shadow-2xl"/>
        <div className="rpg-wood rounded-3xl px-5 py-3 inline-block -mt-16 relative">
          <h1 className="text-3xl sm:text-4xl font-black text-amber-300 drop-shadow">🏟️ 傳說擂台 <span className="text-amber-100 text-xl sm:text-2xl">Legend Arena</span></h1>
          <p className="font-bold text-amber-100/90 text-sm mt-0.5">4 人鬥智領地戰 · 擲骰揀方向 · 派卡守地 · 攻城搶地</p>
        </div>
      </div>
      <div className="flex justify-center gap-3 sm:gap-5 mt-5">{[0,1,2,3].map(i=><div key={i} className="text-center">
        <img src={`./world/avatar_p${i}.webp`} alt="" className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-4 border-[#b47b1e] shadow-xl bg-white"/>
        <div className="rpg-parchment rounded-full px-2 py-0.5 text-xs font-black mt-1">{i===0?(playerName.trim()||'冒險者'):['','🔥炎炎阿強','🛡️穩陣阿明','🧠智將阿欣'][i]}</div>
        <div className="text-[11px] font-black text-white drop-shadow">{['你','進取搶地','儲同色連鎖','善用道具輔助'][i]}</div></div>)}</div>
      <section className="rpg-parchment rounded-3xl shadow-xl p-4 mt-5 flex flex-wrap items-center justify-center gap-3">
        <label className="font-black">玩家名稱 <input value={playerName} maxLength={12} onChange={e=>setPlayerName(e.target.value)} className="border-2 border-[#b47b1e] rounded-xl px-3 py-2 font-black w-36 bg-white/80" placeholder="冒險者"/></label>
        <span className="font-black">局數：</span>
        {[8,12].map(r=><button key={r} onClick={()=>setRounds(r)} className={rounds===r?'rpg-btn px-4 py-2':'rpg-btn-wood px-4 py-2'}>{r===8?'快速 8 回合':'標準 12 回合'}</button>)}
        <button className="rpg-btn-wood px-3 py-2" onClick={()=>setRules(true)}>📜 規則速覽</button>
        <button className="rpg-btn-wood px-3 py-2" onClick={()=>{const v=!bgmOn;setBgmOn(v);setBgmEnabled(v);}}>{bgmOn?'🎵 BGM 開':'🎵 BGM 關'}</button>
        <span className="font-black bg-white/70 rounded-full px-3 py-1.5">🏅 {profile.title} · 傳說金幣 {profile.coins} · {profile.games} 局 · {profile.crowns} 冠</span>
        <button onClick={start} className="rpg-btn px-8 py-3 text-xl">⚔️ 踏上浮空島！</button>
      </section>
      <h2 className="font-black text-2xl mt-6 mb-3 text-white drop-shadow-[0_2px_3px_rgba(0,0,0,.6)]">🖼️ 首發 24 卡賞畫圖鑑</h2>
      <div className="flex flex-wrap gap-3 justify-center sm:justify-start">{CARDS.map(c=><LegendCard key={c.id} card={c} size="sm" onClick={()=>setPreview(c)} onPreview={setPreview}/>)}</div>
      <p className="text-xs font-bold text-white/90 drop-shadow mt-4">《傳說擂台 Legend Arena》原創品牌與卡名美術 · v0.3.0</p>
    </div>{rules&&<Rules onClose={()=>setRules(false)}/>}{preview&&<CardPreview card={preview} onClose={()=>setPreview(null)}/>}</div>;

  const tile=game.tiles[me.pos];
  const previews=game.phase==='direction'&&myTurn&&!anim&&!rolling?[1,-1].map(d=>previewLanding(game,0,game.pendingSteps,d)):[];
  const selCard=sel?cardOf(game,sel):null;
  const displayPos=game.players.map((p,i)=>anim&&anim.pi===i?anim.pos:p.pos);
  const needChoice=!anim&&!rolling&&(game.finished||game.phase==='defend'||(myTurn&&((game.phase==='item'&&selCard?.type==='item')||['direction','occupy','own','enemy'].includes(game.phase))));

  const actionPanel=game.finished?<div className="text-center"><h2 className="font-black text-2xl">👑 傳說之王：{game.standings[0].name}</h2>
      <div className="mt-2 space-y-1">{game.standings.map((r,i)=><div key={r.player} className="flex justify-between gap-3 font-bold bg-white/70 rounded px-3 py-1 text-xs sm:text-sm"><span>{i+1}. {r.name}</span><span>點數 {r.points} + 領地 {r.lands} 格（{r.landScore}）· 勝場 {r.wins} = <b>{r.total}</b></span></div>)}</div>
      <p className="font-black mt-2">🏅 {profile.title} · 傳說金幣 {profile.coins} · {profile.games} 局 · {profile.crowns} 冠</p>
      <button onClick={start} className="rpg-btn mt-3 px-6 py-2">🔁 一鍵再戰</button></div>
    :game.phase==='defend'&&game.pendingDefense?<div><b className="text-red-700">⚔️ 敵人攻城！防守準備</b>
        {(()=>{const ac=cardOf(game,game.pendingDefense.attackerUid);return <p className="text-sm font-bold mt-1">{game.players[game.pendingDefense.attackerPi].name} 派「{ac.name}」（{ELEMENTS[ac.element].label}屬性{ac.passive?` · ⚡${ac.passive.name}`:''}）攻打你嘅 Lv{game.tiles[game.pendingDefense.tileIndex].level||1} 要塞「{game.tiles[game.pendingDefense.tileIndex].name}」<span className="block text-violet-900">🃏 對手已暗蓋底牌（翻牌後揭曉）</span></p>;})()}
        <p className="text-xs font-bold">撳手牌揀最多 1 精靈＋1 輔助迎戰{spirit?` · 精靈:${cardOf(game,spirit).name}`:''}{support?` · 輔助:${cardOf(game,support).name}`:''}</p>
        <div className="flex gap-2 mt-2 flex-wrap"><button className="rpg-btn px-5 py-2" onClick={()=>act(g=>resolveDefense(g,{defenderSpiritUid:spirit,defenderSupportUid:support}),sfx.hit)}>🛡️ 迎戰！</button>
        <button className="rpg-btn-wood px-4 py-2" onClick={()=>act(g=>resolveDefense(g,{}),sfx.hit)}>不加卡迎戰</button></div></div>
    :!myTurn?<p className="font-black">⏳ {game.players[game.current].name} 行動中…</p>
    :game.phase==='item'?<div><b>🎲 你嘅回合：可用 1 張道具，或撳金色大骰仔擲骰</b>
        <div className="flex flex-wrap gap-2 mt-2 items-center">
          <button className="rpg-btn px-5 py-2" onClick={doRoll}>🎲 擲骰 1–6</button>
          {game.itemUsedThisTurn?<span className="font-black text-violet-800">本回合已使用道具，請擲骰</span>:selCard?.type==='item'&&<>{selCard.id==='i_wind_compass'&&<span className="font-bold">步數 <input type="number" min="1" max="6" value={compass} onChange={e=>setCompass(+e.target.value)} className="w-14 border-2 border-[#b47b1e] rounded px-1 bg-white/80"/></span>}
            {selCard.id==='i_mud_trap'&&game.players.map((p,i)=>i>0&&<button key={i} className="rpg-btn-wood px-2 py-1 text-sm" onClick={()=>act(g=>useItem(g,sel,{target:i}),sfx.click)}>陷阱→{p.name}</button>)}
            {selCard.id!=='i_mud_trap'&&<button className="rpg-btn px-4 py-2" onClick={()=>{setRolling(true);act(g=>useItem(g,sel,{steps:compass}),sfx.dice);setTimeout(()=>setRolling(false),580);}}>使用「{selCard.name}」</button>}</>}
        </div><p className="text-xs font-bold opacity-70 mt-1">撳手牌中嘅道具卡揀選，或直接擲骰出發</p></div>
    :game.phase==='direction'?<div><b>🧭 擲出 {game.pendingSteps} 步！點棋盤發光落點，或揀方向：</b>
        <div className="flex gap-2 mt-2">{previews.map(p=><button key={p.dir} onClick={()=>act(g=>chooseDirection(g,p.dir),sfx.coin)}
          className="rpg-btn flex-1 py-2 px-1">{p.dir>0?'順時針 ↻':'逆時針 ↺'} →「{p.tile.name}」
          <span className="block text-xs font-bold">{p.passStart?`經起點 +${p.startBonus} · `:p.passesStart?'未過折返點，經起點無獎金 · ':''}{p.passesCheckpoint?'過🚩折返點 · ':''}{p.tile.type==='territory'?(p.tile.owner==null?'空地可佔領':p.tile.owner===0?'自己領地':`敵地 Lv${p.tile.level||1} 要塞通行費 ${p.toll}`):p.tile.type==='quiz'?'智能地域挑戰':p.tile.type==='supply'?'補給 +120 抽卡':'起點'}</span></button>)}</div></div>
    :game.phase==='quiz'?<b>❓ 智能地域挑戰中…</b>
    :game.phase==='occupy'?<div><b>🏳️ 空地「{tile.name}」：揀手牌角色卡佔領（+50），或放棄</b>
        <div className="flex gap-2 mt-2 flex-wrap"><button disabled={selCard?.type!=='character'} className="rpg-btn px-4 py-2" onClick={()=>act(g=>occupy(g,sel),sfx.win)}>派「{selCard?.name||'—'}」佔領</button>
        <button className="rpg-btn-wood px-4 py-2" onClick={()=>act(g=>occupy(g,null))}>放棄</button></div></div>
    :game.phase==='own'?<div><b>🏠 自己領地「{tile.name}」Lv{tile.level||1} 要塞</b><div className="flex gap-2 mt-2 flex-wrap">
        <button className="rpg-btn px-4 py-2" onClick={()=>act(g=>ownTerritory(g,'gain'),sfx.coin)}>領取收益 +80</button>
        {(tile.level||1)<3&&<button disabled={me.points<UPGRADE_COST[tile.level||1]} className="rpg-btn px-4 py-2" onClick={()=>act(g=>ownTerritory(g,'upgrade'),sfx.win)}>🏰 升級要塞 Lv{(tile.level||1)+1}（{UPGRADE_COST[tile.level||1]} 點）</button>}
        <button disabled={selCard?.type!=='character'} className="rpg-btn px-4 py-2" onClick={()=>act(g=>ownTerritory(g,'swap',sel))}>換「{selCard?.name||'—'}」駐守</button></div></div>
    :game.phase==='enemy'?<div><b>⚔️ 敵地 Lv{tile.level||1} 要塞「{tile.name}」（{game.players[tile.owner].name}，通行費 {tollFor(game,tile)}）</b>
        <p className="text-xs font-bold">揀角色卡攻城，可再揀 1 精靈＋1 輔助（撳手牌切換）{spirit?` · 精靈:${cardOf(game,spirit).name}`:''}{support?` · 輔助:${cardOf(game,support).name}`:''}</p>
        <div className="flex gap-2 mt-2 flex-wrap"><button className="rpg-btn-wood px-4 py-2" onClick={()=>act(g=>payToll(g),sfx.coin)}>繳付通行費免戰</button>
        <button disabled={selCard?.type!=='character'} className="rpg-btn px-4 py-2" onClick={()=>act(g=>attackTerritory(g,sel,{attackerSpiritUid:spirit,attackerSupportUid:support}),sfx.hit)}>派「{selCard?.name||'—'}」攻城！</button></div></div>
    :<b>結算中…</b>;

  // camera: follow current/moving pawn, pull back for direction choice
  const isMobile=typeof window!=='undefined'&&window.innerWidth<1024;
  let camTransform='none';const camRef={x:0,y:0,zoom:1};
  if(boardSize.w>0&&boardSize.h>0){
    const scale=Math.min(boardSize.w/1200,boardSize.h/840);
    const offX=(boardSize.w-1200*scale)/2,offY=(boardSize.h-840*scale)/2;
    let fx,fy;
    if(game.phase==='direction'&&previews.length){
      const pts=[centerOf(me.pos),...previews.map(pv=>centerOf(pv.pos))];
      fx=pts.reduce((a,c)=>a+c.cx,0)/pts.length;fy=pts.reduce((a,c)=>a+c.cy,0)/pts.length;
    }else{const c=centerOf(anim?anim.pos:game.players[game.current].pos);fx=c.cx;fy=c.cy;}
    const zoom=camMode==='pano'?1:camMode==='manual'?manualCam.zoom
      :(game.phase==='direction'?(isMobile?1.40:1.10):(isMobile?1.95:1.35));
    camRef.zoom=zoom;
    if(camMode==='manual'){camRef.x=manualCam.x;camRef.y=manualCam.y;}
    else if(camMode==='follow'){camRef.x=boardSize.w/2-(offX+fx*scale)*zoom;camRef.y=boardSize.h/2-(offY+fy*scale)*zoom;}
    camTransform=`translate(${camRef.x}px,${camRef.y}px) scale(${zoom})`;
  }
  const zoomBy=d=>{const z=Math.min(2.4,Math.max(0.95,camRef.zoom+d));
    const cx=boardSize.w/2,cy=boardSize.h/2,k=z/camRef.zoom;
    setManualCam({zoom:z,x:cx-(cx-camRef.x)*k,y:cy-(cy-camRef.y)*k});setCamMode('manual');};
  return <div className="h-[100dvh] overflow-hidden flex flex-col text-[#3e2410]" style={SKY}>
    <header className="rpg-wood h-[42px] shrink-0 flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 rounded-none border-x-0 border-t-0 z-40">
      <b className="text-sm sm:text-base text-amber-300 whitespace-nowrap">🏟️<span className="hidden sm:inline"> 傳說擂台</span></b>
      <span className="font-black text-xs sm:text-sm whitespace-nowrap">{Math.min(game.round,game.totalRounds)}/{game.totalRounds}<span className="hidden sm:inline"> 回合</span></span>
      <span className="hidden md:inline text-xs font-black bg-black/25 rounded-full px-2 py-0.5">🔥&gt;🌿&gt;💨&gt;💧&gt;🔥</span>
      {isFinalFever(game)&&<span className="fever-badge text-[11px] sm:text-xs font-black rounded-full px-2 py-0.5 whitespace-nowrap">🔥 終盤決戰 ×1.5{game.feverEvent?` · ${FEVER_EVENTS[game.feverEvent].name}`:''}</span>}
      <span className="hidden sm:inline text-xs font-bold truncate">{game.finished?'對局結束':game.phase==='defend'?'⚔️ 敵人攻城！':`輪到 ${game.players[game.current].name}`}</span>
      <div className="ml-auto flex gap-1 text-xs sm:text-sm shrink-0">
        <button className="rpg-btn-wood px-1.5 sm:px-2 py-0.5" aria-label="AI 速度" onClick={()=>setSpeed(speed%3+1)}>{speed}×<span className="hidden sm:inline"> {['電影','標準','疾速'][speed-1]}</span></button>
        <button className="rpg-btn-wood px-1.5 sm:px-2 py-0.5" aria-label="鏡頭追蹤或全景" onClick={()=>setCamMode(camMode==='follow'?'pano':'follow')}>{camMode==='follow'?'🗺️':'🔍'}<span className="hidden sm:inline"> {camMode==='follow'?'全景':'追蹤'}</span></button>
        <button className="rpg-btn-wood px-1.5 sm:px-2 py-0.5" aria-label="放大" onClick={()=>zoomBy(0.2)}>＋</button>
        <button className="rpg-btn-wood px-1.5 sm:px-2 py-0.5" aria-label="縮小" onClick={()=>zoomBy(-0.2)}>－</button>
        <button className="rpg-btn-wood px-1.5 sm:px-2 py-0.5" aria-label="BGM 開關" onClick={()=>{const v=!bgmOn;setBgmOn(v);setBgmEnabled(v);}}>{bgmOn?'🎵':'🎵̶'}<span className="hidden sm:inline"> BGM</span></button>
        <button className="rpg-btn-wood px-1.5 sm:px-2 py-0.5" aria-label={mutedUi?'取消靜音':'靜音'} onClick={()=>{const m=!mutedUi;setMutedUi(m);setMuted(m);}}>{mutedUi?'🔇':'🔊'}</button>
        <button className="rpg-btn-wood px-1.5 sm:px-2 py-0.5" aria-label="戰報" onClick={()=>setLogOpen(!logOpen)}>📜<span className="hidden sm:inline"> 戰報</span></button>
        <button className="rpg-btn-wood px-1.5 sm:px-2 py-0.5" aria-label="規則" onClick={()=>setRules(true)}>❓<span className="hidden sm:inline"> 規則</span></button>
        <button className="rpg-btn-wood px-1.5 sm:px-2 py-0.5" aria-label="大廳" onClick={()=>setScreen('lobby')}>🏠<span className="hidden sm:inline"> 大廳</span></button>
      </div>
    </header>

    {/* mobile HUD strip */}
    <div className="lg:hidden grid grid-cols-2 gap-1.5 p-1.5 shrink-0 z-20">
      {game.players.map((p,i)=><PlayerHud key={i} game={game} i={i}/>)}
    </div>

    <main className="relative flex-1 min-h-0">
      {/* latest action banner */}
      <div className="absolute top-1.5 left-1/2 -translate-x-1/2 z-30 rpg-parchment rounded-full px-3 py-1 text-xs sm:text-sm font-black max-w-[92%] truncate pointer-events-none">{aiBubble||(myTurn&&game.phase==='item'&&selCard?.type!=='item'&&!anim?'🎲 撳金色大骰仔擲骰，或點下方手牌使用道具卡':game.log[game.log.length-1])}</div>
      {/* desktop corner HUDs */}
      <PlayerHud game={game} i={0} className="hidden lg:flex absolute top-2 left-2 z-20 w-[215px]"/>
      <PlayerHud game={game} i={1} className="hidden lg:flex absolute top-2 right-2 z-20 w-[215px]"/>
      <PlayerHud game={game} i={2} className="hidden lg:flex absolute bottom-2 left-2 z-20 w-[215px]"/>
      <PlayerHud game={game} i={3} className="hidden lg:flex absolute bottom-2 right-2 z-20 w-[215px]"/>
      {/* board */}
      <div ref={boardRef} className="absolute left-0 right-0 top-[36px] bottom-[210px] lg:top-[22px] lg:bottom-[142px] overflow-hidden"
        onPointerDown={e=>{e.currentTarget.setPointerCapture?.(e.pointerId);
          dragRef.current={x:e.clientX,y:e.clientY,base:{...camRef}};draggedRef.current=false;}}
        onPointerMove={e=>{const d=dragRef.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
          if(Math.abs(dx)+Math.abs(dy)>6){draggedRef.current=true;setDragging(true);setCamMode('manual');
            const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
            setManualCam({zoom:d.base.zoom,
              x:clamp(d.base.x+dx,-boardSize.w*d.base.zoom+120,boardSize.w-120),
              y:clamp(d.base.y+dy,-boardSize.h*d.base.zoom+120,boardSize.h-120)});}}}
        onPointerUp={()=>{dragRef.current=null;setDragging(false);}}
        onPointerCancel={()=>{dragRef.current=null;setDragging(false);}}
        onLostPointerCapture={()=>{dragRef.current=null;setDragging(false);}}
        onClickCapture={e=>{if(draggedRef.current){e.preventDefault();e.stopPropagation();draggedRef.current=false;}}}>
        <div className={`camera-layer absolute inset-0 ${dragging?'dragging':''}`}
          style={{transform:camTransform,transformOrigin:'0 0'}}>
          <IsoBoard game={game} previews={previews} displayPos={displayPos} hopPi={anim?.pi} popups={popups}
            onPreview={p=>act(g=>chooseDirection(g,p.dir),sfx.coin)}/>
        </div>
      </div>
      {/* dice button */}
      <button type="button" disabled={!myTurn||game.phase!=='item'||!!anim} onClick={doRoll} aria-label="擲骰"
        className={`absolute z-30 right-2 lg:right-6 max-lg:top-8 max-lg:right-2 lg:bottom-[210px] w-[84px] h-[84px] lg:w-[104px] lg:h-[104px] rounded-full rpg-wood grid place-items-center ${myTurn&&game.phase==='item'&&!anim?'gold-pulse':''} disabled:opacity-80`}>
        <Dice3D value={game.lastRoll||1} rolling={rolling} steps={game.phase==='direction'?game.pendingSteps:null}/>
        <span className="absolute -bottom-1 text-[11px] font-black text-amber-300">{myTurn&&game.phase==='item'?'🎲 擲骰':game.lastRoll?`${game.lastRoll} 點`:'🎲'}</span>
      </button>
      {/* situational action ribbon */}
      {needChoice&&<div className="absolute z-30 left-1/2 -translate-x-1/2 bottom-[198px] lg:bottom-[208px] w-[min(640px,94vw)] rpg-parchment rounded-2xl px-3 py-2 max-h-[34dvh] overflow-y-auto thin-scroll">{actionPanel}</div>}
      {/* fan hand */}
      <div className="absolute z-20 bottom-0 left-1/2 -translate-x-1/2 w-full lg:w-auto max-w-full">
        <div className="text-center text-[11px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,.8)]">🃏 手牌 {me.hand.length}/6 · 牌庫 {me.deck.length}</div>
        <div className="flex lg:justify-center gap-2 lg:gap-0 overflow-x-auto lg:overflow-visible thin-scroll px-3 lg:px-2 pb-2 pt-1 lg:pt-7 lg:-mt-5">
          {handCards.map(({uid,card},idx)=>{
            const mid=(handCards.length-1)/2;const rot=(idx-mid)*2.5;const lift=Math.abs(idx-mid)*3;
            return <div key={uid} className="fan-card shrink-0 lg:-ml-1 first:lg:ml-0" style={{'--fan-rot':`${rot}deg`,'--fan-lift':`${lift}px`}}>
              <div className="w-[104px] h-[150px] lg:w-[118px] lg:h-[170px] relative">
                <div className="absolute top-0 left-0 origin-top-left scale-[0.73] lg:scale-[0.83]">
                  <LegendCard card={card} size="sm" onPreview={setPreview}
                    selected={sel===uid||spirit===uid||support===uid}
                    onClick={()=>{sfx.click();if(card.type==='spirit')setSpirit(spirit===uid?null:uid);else if(card.type==='support')setSupport(support===uid?null:uid);else setSel(sel===uid?null:uid);}}/>
                </div>
              </div>
            </div>;})}
        </div>
      </div>
      {/* log drawer */}
      {logOpen&&<div className="absolute z-40 top-0 right-0 h-full w-[min(340px,88vw)] rpg-parchment rounded-l-2xl p-3 flex flex-col">
        <div className="flex items-center"><b>📜 戰報</b><button className="rpg-btn-wood ml-auto px-2 py-0.5 text-sm" onClick={()=>setLogOpen(false)}>✕</button></div>
        <div className="flex-1 overflow-y-auto thin-scroll text-xs font-bold space-y-1 mt-2">
          {[...game.log].reverse().map((l,i)=><div key={i} className="bg-white/60 rounded px-2 py-1">{l}</div>)}
        </div>
      </div>}
    </main>
    {game.phase==='quiz'&&myTurn&&!anim&&<Quiz onDone={ok=>act(g=>resolveQuiz(g,ok),ok?sfx.win:sfx.hit)}/>}
    {showCombat&&game.lastCombat&&<CombatModal key={game.lastCombat.id} game={game} onClose={()=>{setShowCombat(false);if(game.phase==='combatDone')act(g=>finishCombat(g));}}/>}
    {rules&&<Rules onClose={()=>setRules(false)}/>}{preview&&<CardPreview card={preview} onClose={()=>setPreview(null)}/>}
  </div>;
}

function CardPreview({card,onClose}){
  const el=card.element?ELEMENTS[card.element]:null;
  return <div className="fixed inset-0 bg-black/60 grid place-items-center z-[60] p-3" onClick={onClose}>
    <div className="rpg-parchment rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-center sm:items-start max-w-[94vw] max-h-[92vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
      <LegendCard card={card} size="lg"/>
      <div className="w-[220px] text-sm font-bold space-y-1.5">
        <h3 className="font-black text-xl">{card.name}</h3>
        <div>種類：{card.type==='character'?'角色卡':card.type==='spirit'?'精靈卡':card.type==='item'?'道具卡':'輔助卡'}{card.level?` · LV${card.level}`:` · ★${card.stars}`}</div>
        {el&&<div>屬性：<span className="inline-grid place-items-center w-[26px] h-[26px] rounded-full text-white font-black align-middle" style={{background:el.color}}>{el.label}</span></div>}
        {card.type==='character'
          ?<><div className="tabular-nums">❤️ HP {card.hp}<br/>⚔️ ATK {card.atk}<br/>🛡️ DEF {card.def}<br/>🪶 SPD {card.spd}</div>
            {card.passive&&<p className="bg-violet-100 border border-violet-300 rounded-xl px-2 py-1.5">⚡ 絕技【{card.passive.name}】：{card.passive.fullDesc||card.passive.desc}</p>}</>
          :<p className="leading-snug">{card.effect}</p>}
        <button className="mt-2 w-full py-2 rounded-xl rpg-btn" onClick={onClose}>關閉</button>
      </div>
    </div></div>;
}

function CombatModal({game,onClose}){
  const c=game.lastCombat;const atk=cardOf(game,c.attackerUid),def=cardOf(game,c.defenderUid);
  const [step,setStep]=useState(0);const [flipping,setFlipping]=useState(true);
  useEffect(()=>{setStep(0);setFlipping(true);const t=setTimeout(()=>{setFlipping(false);sfx.flip();},1150);return()=>clearTimeout(t);},[c.id]);
  useEffect(()=>{if(flipping||step>=c.log.length)return;const t=setTimeout(()=>{setStep(step+1);sfx.hit();},950);return()=>clearTimeout(t);},[step,c.id,c.log.length,flipping]);
  const cur=c.log[Math.max(0,step-1)]||{attackerHp:c.attackerStats.hp,defenderHp:c.defenderStats.hp};
  const lastHit=step>0?c.log[step-1]:null;
  const bar=(hp,max,color)=><div className="h-3 bg-slate-300 rounded overflow-hidden"><div className="h-full transition-all" style={{width:`${Math.max(0,hp/max*100)}%`,background:color}}/></div>;
  const sideCard=(card,stats,hp,color,lunge,hitFlash)=>(
    <div className={`min-w-0 flex flex-col items-center ${lunge||''} ${hitFlash?'combat-hitflash rounded-xl':''}`}>
      <LegendCard card={card} size="sm"/>
      <div className="w-full mt-1">{bar(hp,stats.maxHp,color)}</div>
      <b className="tabular-nums text-sm">❤️{hp}/{stats.maxHp}</b>
      <div className="text-[11px] font-black tabular-nums">HP{stats.hp} ATK{stats.atk} DEF{stats.def} SPD{stats.spd}</div>
      {card.passive&&<div className="text-[11px] font-black text-violet-900">⚡{card.passive.name}</div>}
    </div>);
  const mistSide=(c.attackerSupportUid&&cardOf(game,c.attackerSupportUid).id==='a_mist_candle')?'守方':(c.defenderSupportUid&&cardOf(game,c.defenderSupportUid).id==='a_mist_candle')?'攻方':null;
  return <div className="fixed inset-0 bg-black/60 grid place-items-center z-50 p-2">
    <div key={step} className={`rpg-parchment rounded-2xl p-3 sm:p-4 w-[600px] max-w-[96vw] max-h-[92vh] overflow-y-auto ${lastHit?'combat-shake':''}`}>
    <h3 className="font-black text-lg sm:text-xl text-center">⚔️ 領地決鬥 · Lv{c.tileLevel||1} 要塞「{game.tiles[c.tileIndex].name}」</h3>
    {flipping?<div className="text-center py-4">
        <div className="font-black text-xl mb-3">🃏 雙方同時翻牌！</div>
        <div className="flex justify-center gap-6">
          {[0,1].map(i=><div key={i} className="combat-flip"><img src="./cards/card_back.webp" alt="暗蓋底牌" className="w-[104px] aspect-[3/4] object-cover rounded-xl shadow-xl"/></div>)}
        </div>
        <p className="font-bold text-sm mt-3">精靈卡＋輔助卡即將揭曉…</p>
      </div>
    :<>
    <div className="flex flex-wrap justify-center gap-1.5 my-1 text-xs font-black">
      {c.firstSide==='defender'&&<span className="bg-sky-200 rounded px-2">⚡閃電突襲：守方先攻</span>}
      {c.attackerStats.terrain&&<span className="bg-emerald-200 rounded px-2">攻方地形共鳴</span>}
      {c.defenderStats.terrain&&<span className="bg-emerald-200 rounded px-2">守方地形共鳴</span>}
      {(c.tileLevel||1)>=2&&<span className="bg-amber-300 rounded px-2">🏰 Lv{c.tileLevel} 要塞守軍加成</span>}
      {c.attackerSpiritUid&&<span className="bg-violet-200 rounded px-2">攻方精靈：{cardOf(game,c.attackerSpiritUid).name}</span>}
      {c.defenderSpiritUid&&<span className="bg-violet-200 rounded px-2">守方精靈：{cardOf(game,c.defenderSpiritUid).name}</span>}
      {c.attackerSupportUid&&<span className="bg-amber-200 rounded px-2">攻方輔助：{cardOf(game,c.attackerSupportUid).name}</span>}
      {c.defenderSupportUid&&<span className="bg-amber-200 rounded px-2">守方輔助：{cardOf(game,c.defenderSupportUid).name}</span>}
      {mistSide&&<span className="bg-slate-800 text-white rounded px-2">🕯️ 迷霧蠟燭反制！{mistSide}攻擊降至 60%</span>}
      {c.attackerStats.stagDebuff&&<span className="bg-lime-200 rounded px-2">⚡霸角震懾：攻方 DEF -40%</span>}
      {c.defenderStats.stagDebuff&&<span className="bg-lime-200 rounded px-2">⚡霸角震懾：守方 DEF -40%</span>}
    </div>
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
      {sideCard(atk,c.attackerStats,cur.attackerHp,'#2563eb',lastHit?.side==='attacker'?'combat-lunge-r':null,lastHit?.side==='defender')}
      <div className="text-center font-black text-xl sm:text-2xl">VS
        {lastHit&&<div className={`combat-dmg ${lastHit.mult>1||lastHit.passives?.length?'text-3xl text-red-600':'text-xl text-red-500'}`}>-{lastHit.damage}{lastHit.mult>1?'💥':''}</div>}
      </div>
      {sideCard(def,c.defenderStats,cur.defenderHp,'#dc2626',lastHit?.side==='defender'?'combat-lunge-l':null,lastHit?.side==='attacker')}
    </div>
    <div className="h-20 overflow-y-auto text-xs font-bold bg-white/70 rounded p-2 mt-2">
      {c.log.slice(0,step).map((l,i)=><div key={i}>回合{l.round} {l.side==='attacker'?'攻方':'守方'}造成 {l.damage} 傷害{l.mult>1?`（屬性克制 ×${l.mult}）`:''}{l.speedBonus?`（速度差 +${l.speedBonus}）`:''}{l.passives?.length?` ${l.passives.join(' ')}`:''}</div>)}
    </div>
    {step>=c.log.length?<div className="text-center mt-2"><div className="font-black text-2xl">{c.winner==='attacker'?'🏆 攻城成功！':'🛡️ 守城成功！'}</div>
      <button onClick={onClose} className="mt-2 px-6 py-2 rounded-xl rpg-btn">繼續</button></div>
    :<button onClick={()=>setStep(c.log.length)} className="mt-2 w-full py-1 rounded bg-slate-200 font-bold">跳過動畫</button>}
    </>}
    {flipping&&<button onClick={()=>{setFlipping(false);setStep(c.log.length);}} className="mt-2 w-full py-1 rounded bg-slate-200 font-bold">跳過動畫</button>}
  </div></div>;
}
