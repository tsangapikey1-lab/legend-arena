import React,{useEffect,useMemo,useRef,useState} from 'react';
import {CARDS,CARD_BY_ID,ELEMENTS} from './data/cards.js';
import {createGame,beginTurn,rollDice,useItem,chooseDirection,previewLanding,tollFor,occupy,ownTerritory,payToll,attackTerritory,resolveDefense,finishCombat,resolveQuiz,aiTakeTurn,cardOf,finalStandings} from './engine/arena.js';
import LegendCard from './components/LegendCard.jsx';
import {sfx,setMuted} from './engine/sfx.js';

const posOf=i=>{ // 7x7 perimeter
  if(i<=6)return[0,i]; if(i<=11)return[i-6,6]; if(i<=18)return[6,18-i]; return[24-i,0];
};
const TILE_BG={start:'bg-amber-300',quiz:'bg-violet-200',supply:'bg-emerald-200'};
function Rules({onClose}){return <div className="fixed inset-0 bg-black/50 grid place-items-center z-50" onClick={onClose}>
  <div className="bg-[#fff8e6] max-w-lg rounded-2xl p-5 shadow-2xl text-sm leading-relaxed" onClick={e=>e.stopPropagation()}>
  <h2 className="font-black text-xl mb-2">📜 規則速覽</h2>
  <ul className="list-disc pl-5 space-y-1">
    <li>4 人對局 8／12 回合，每人 2,000 點、30 張卡組、起始 5 手牌（上限 6）。</li>
    <li>回合：抽 1 卡 → 可用 1 張道具 → 擲骰 → <b>揀順時針／逆時針方向</b>移動。</li>
    <li>先過 🚩 折返點（Tile 12）再經起點先 +200（飛鷹召還哨例外）；補給驛站 +120 抽 1 卡；智能地域 5 秒挑戰 +180／-100。</li>
    <li>空地派角色卡佔領 +50；自己領地領收益 +80 或換駐守；敵地繳通行費（同色 1–4 格：150／220／320／450）或攻城決鬥。</li>
    <li>AI 攻打你領地時有防守準備，可揀精靈＋輔助迎戰。</li>
    <li>決鬥：各可附身 1 精靈＋1 輔助；地形共鳴 HP+15 ATK+10；屬性相剋 ×1.2；闖入者先攻，上限 10 回合平手守方勝。用完／戰敗卡全部退回牌庫底，永不消失。</li>
    <li>終局總分 = 點數 + 每格領地 200（同色共鳴 300）。最高分成為傳說之王 👑</li>
  </ul><button className="mt-4 w-full py-2 rounded-xl bg-blue-700 text-white font-black" onClick={onClose}>明白，開戰！</button></div></div>;}

function Quiz({onDone}){
  const colors=[['紅','#dc2626'],['藍','#2563eb'],['黃','#ca8a04'],['綠','#16a34a']];
  const [q]=useState(()=>{const word=Math.floor(Math.random()*4);let ink=Math.floor(Math.random()*4);if(ink===word)ink=(ink+1)%4;return{word,ink};});
  const [leftMs,setLeftMs]=useState(5000);const done=useRef(false);
  useEffect(()=>{const t=setInterval(()=>setLeftMs(v=>{const n=v-50;if(n<=0){clearInterval(t);if(!done.current){done.current=true;onDone(false);}return 0;}return n;}),50);return()=>clearInterval(t);},[]);
  return <div className="fixed inset-0 bg-black/50 grid place-items-center z-50"><div className="bg-white rounded-2xl p-6 text-center shadow-2xl w-[340px]">
    <h3 className="font-black text-lg">❓ 智能地域 · 極速反應</h3>
    <p className="text-sm mt-1">唔好讀字義！揀出文字嘅<b>墨水顏色</b>（{(leftMs/1000).toFixed(1)} 秒）</p>
    <div className="h-2.5 bg-slate-200 rounded overflow-hidden mt-2"><div className="h-full bg-violet-600" style={{width:`${leftMs/50}%`,transition:'width 50ms linear'}}/></div>
    <div className="text-7xl font-black my-4" style={{color:colors[q.ink][1]}}>{colors[q.word][0]}</div>
    <div className="grid grid-cols-4 gap-2">{colors.map(([n,c],i)=><button key={n} className="py-2 rounded-lg text-white font-black" style={{background:c}}
      onClick={()=>{if(!done.current){done.current=true;onDone(i===q.ink);}}}>{n}</button>)}</div>
  </div></div>;
}

export default function App(){
  const [screen,setScreen]=useState('lobby');const [rounds,setRounds]=useState(12);
  const [game,setGame]=useState(null);const [sel,setSel]=useState(null);const [spirit,setSpirit]=useState(null);const [support,setSupport]=useState(null);
  const [compass,setCompass]=useState(3);const [speed,setSpeed]=useState(1);const [mutedUi,setMutedUi]=useState(false);const [rules,setRules]=useState(false);
  const [showCombat,setShowCombat]=useState(false);const [playerName,setPlayerName]=useState('冒險者');const [preview,setPreview]=useState(null);
  const me=game?.players[0];const myTurn=game&&!game.finished&&game.current===0;
  const start=()=>{const s=beginTurn(createGame({seed:Math.floor(Math.random()*1e9),totalRounds:rounds,playerName}));setGame(s);setScreen('game');setSel(null);sfx.win();};
  useEffect(()=>{if(!game||game.finished||game.current===0||game.phase==='defend')return;if(game.phase==='combatDone'&&(game.lastCombat?.attackerPi===0||game.lastCombat?.defenderPi===0))return;const t=setTimeout(()=>{setGame(g=>g&&g.current!==0&&!g.finished&&g.phase!=='defend'?aiTakeTurn(g):g);sfx.click();},speed===1?600:280);return()=>clearTimeout(t);},[game,speed]);
  useEffect(()=>{if(game?.phase==='combatDone'&&(game.lastCombat?.attackerPi===0||game.lastCombat?.defenderPi===0))setShowCombat(true);},[game?.phase,game?.lastCombat]);
  const act=(fn,sound)=>{try{setGame(g=>fn(g));setSel(null);setSpirit(null);setSupport(null);sound&&sound();}catch(e){alert(e.message);}};
  const handCards=useMemo(()=>me?me.hand.map(uid=>({uid,card:cardOf(game,uid)})):[],[game]);
  if(screen==='lobby')return <div className="min-h-screen bg-gradient-to-b from-[#fef3c7] via-[#ecfdf5] to-[#dbeafe] text-slate-900">
    <header className="max-w-6xl mx-auto px-4 pt-6 flex items-end gap-4">
      <div><h1 className="text-4xl font-black text-blue-900 drop-shadow">🏟️ 傳說擂台 <span className="text-amber-600">Legend Arena</span></h1>
      <p className="font-bold text-slate-600 mt-1">4 人鬥智領地戰 · 擲骰揀方向 · 派卡守地 · 攻城搶地</p></div>
      <div className="ml-auto flex gap-2"><button className="px-3 py-2 rounded-xl bg-white font-black shadow" onClick={()=>setRules(true)}>📜 規則速覽</button></div>
    </header>
    <section className="max-w-6xl mx-auto px-4 mt-4 bg-white/80 rounded-2xl shadow p-4 flex flex-wrap items-center gap-3">
      <label className="font-black">玩家名稱 <input value={playerName} maxLength={12} onChange={e=>setPlayerName(e.target.value)} className="border-2 border-amber-400 rounded-xl px-3 py-2 font-black w-36" placeholder="冒險者"/></label>
      <span className="font-black">局數：</span>
      {[8,12].map(r=><button key={r} onClick={()=>setRounds(r)} className={`px-4 py-2 rounded-xl font-black ${rounds===r?'bg-amber-400':'bg-slate-200'}`}>{r===8?'快速 8 回合':'標準 12 回合'}</button>)}
      <span className="text-sm font-bold text-slate-600">對手：🔥炎炎阿強（搶地）· 🛡️穩陣阿明（同色連鎖）· 🧠智將阿欣（道具輔助）</span>
      <button onClick={start} className="ml-auto px-8 py-3 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 border-b-4 border-amber-700 font-black text-xl shadow active:translate-y-0.5">🎲 開局大戰！</button>
    </section>
    <main className="max-w-6xl mx-auto px-4 py-5">
      <h2 className="font-black text-2xl mb-3">🖼️ 首發 24 卡賞畫圖鑑</h2>
      <div className="flex flex-wrap gap-3">{CARDS.map(c=><LegendCard key={c.id} card={c} size="sm" onClick={()=>setPreview(c)} onPreview={setPreview}/>)}</div>
      <p className="text-xs text-slate-500 mt-4">《傳說擂台 Legend Arena》原創品牌與卡名美術 · v0.1.0</p>
    </main>{rules&&<Rules onClose={()=>setRules(false)}/>}{preview&&<CardPreview card={preview} onClose={()=>setPreview(null)}/>}</div>;

  const tile=game.tiles[me.pos];
  const previews=game.phase==='direction'&&myTurn?[1,-1].map(d=>previewLanding(game,0,game.pendingSteps,d)):[];
  const selCard=sel?cardOf(game,sel):null;
  return <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-gradient-to-b from-[#fef3c7] to-[#d1fae5] text-slate-900 flex flex-col">
    <header className="min-h-[48px] shrink-0 flex flex-wrap items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 bg-[#1e3a8a] text-white shadow">
      <b className="text-base sm:text-lg">🏟️ 傳說擂台</b><span className="text-amber-300 font-black text-sm sm:text-base">第 {Math.min(game.round,game.totalRounds)}/{game.totalRounds} 回合</span>
      <span className="text-xs sm:text-sm">{game.finished?'對局結束':game.phase==='defend'?'⚔️ 敵人攻城！防守準備':`輪到 ${game.players[game.current].name}`}</span><span className="text-[11px] sm:text-xs font-black bg-white/15 rounded px-1.5 sm:px-2 py-0.5 sm:py-1">🔥火&gt;🌿森&gt;💨風&gt;💧水&gt;🔥火</span>
      <div className="ml-auto flex gap-1 sm:gap-1.5 text-xs sm:text-sm">
        <button className="px-2 py-1 rounded bg-white/15 font-bold" onClick={()=>setSpeed(speed===1?2:1)}>AI {speed}×</button>
        <button className="px-2 py-1 rounded bg-white/15 font-bold" onClick={()=>{const m=!mutedUi;setMutedUi(m);setMuted(m);}}>{mutedUi?'🔇':'🔊'}</button>
        <button className="px-2 py-1 rounded bg-white/15 font-bold" onClick={()=>setRules(true)}>📜 規則</button>
        <button className="px-2 py-1 rounded bg-white/15 font-bold" onClick={()=>setScreen('lobby')}>大廳</button>
      </div>
    </header>
    <div className="flex-1 lg:h-[calc(100vh-48px)] lg:overflow-hidden flex flex-col lg:flex-row gap-2 p-2">
      <section className="relative w-full max-w-[540px] mx-auto lg:mx-0 lg:max-w-none lg:w-[min(700px,calc(100vh-64px))] aspect-square shrink-0 bg-gradient-to-br from-emerald-600 to-emerald-800 rounded-2xl border-4 border-amber-500 shadow-xl p-1.5 sm:p-2">
        <div className="grid grid-cols-7 grid-rows-[repeat(7,minmax(0,1fr))] gap-1 h-full">
          {game.tiles.map(t=>{const[r,c]=posOf(t.index);const prevOpt=previews.find(p=>p.pos===t.index);const isPrev=!!prevOpt;
            const here=game.players.map((p,i)=>p.pos===t.index?i:-1).filter(i=>i>=0);
            return <div key={t.index} style={{gridRow:r+1,gridColumn:c+1,...(t.type==='territory'?{background:ELEMENTS[t.element].bg}:{})}}
              onClick={isPrev?()=>act(g=>chooseDirection(g,prevOpt.dir),sfx.coin):undefined}
              className={`relative overflow-hidden rounded-md sm:rounded-lg border-2 p-0.5 sm:p-1 text-[9px] sm:text-[11px] font-black leading-tight ${t.type==='territory'?'':TILE_BG[t.type]} ${isPrev?'border-sky-300 ring-4 ring-sky-300 animate-pulse z-10 cursor-pointer':'border-amber-900/30'}`}>
              <div className="truncate">{t.type==='territory'?`${ELEMENTS[t.element].label}·`:t.type==='quiz'?'❓':t.type==='supply'?'✨':'🏁'}{t.name}</div>{t.index===12&&<span className="inline-block bg-amber-400 text-amber-950 rounded px-0.5 sm:px-1 text-[8px] sm:text-[10px]">🚩折返</span>}
              {t.guardianUid&&<div className="flex items-center gap-0.5 sm:gap-1 mt-0.5"><img src={cardOf(game,t.guardianUid).img} className="w-5 h-5 sm:w-7 sm:h-7 rounded object-cover border border-white shrink-0"/>
                <span className="min-w-0 truncate">{cardOf(game,t.guardianUid).name}<br/>❤️{cardOf(game,t.guardianUid).hp}</span></div>}
              {t.owner!=null&&<span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-white" style={{background:game.players[t.owner].color}}/>}
              <div className="absolute bottom-0.5 right-0.5 flex gap-0.5 z-10">{here.map(i=><span key={i} title={game.players[i].name} className="w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 border-white text-white text-[9px] sm:text-[10px] font-black grid place-items-center shadow" style={{background:game.players[i].color}}>{i===0?game.players[0].name.slice(0,1):game.players[i].name.slice(-1)}</span>)}</div>
            </div>;})}
          <div className="col-start-2 col-end-7 row-start-2 row-end-7 flex flex-col items-center justify-center text-center text-white p-2">
            {myTurn&&game.phase==='item'
              ? <button type="button" onClick={()=>act(g=>rollDice(g),sfx.dice)}
                  className="px-5 py-3 sm:px-7 sm:py-4 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-900 border-b-4 border-amber-700 shadow-2xl hover:brightness-105 active:translate-y-0.5 transition">
                  <div className="text-4xl sm:text-5xl leading-none">🎲</div>
                  <div className="font-black text-base sm:text-xl mt-1">按此擲骰！</div>
                  <div className="text-[11px] font-bold text-amber-950/80">{game.itemUsedThisTurn?'已用道具，準備出發':'或先揀下方道具卡'}</div>
                </button>
              : myTurn&&game.phase==='direction'
              ? <div className="bg-black/45 rounded-2xl p-2.5 sm:p-3 max-w-[260px] w-full">
                  <div className="font-black text-sm sm:text-lg text-amber-300">🧭 擲出 {game.pendingSteps} 步！</div>
                  <div className="text-[11px] font-bold mb-2">點發光格仔或揀方向</div>
                  <div className="flex gap-1.5">{previews.map(p=><button key={p.dir} type="button" onClick={()=>act(g=>chooseDirection(g,p.dir),sfx.coin)}
                    className="flex-1 py-1.5 px-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-black text-xs sm:text-sm shadow">{p.dir>0?'順時針 ↻':'逆時針 ↺'}<span className="block text-[10px] font-bold opacity-90 truncate">{p.tile.name}</span></button>)}</div>
                </div>
              : <div className="pointer-events-none">
                  <div className="text-4xl sm:text-5xl">🎲</div>
                  <div className="font-black text-lg sm:text-xl drop-shadow">傳說擂台</div>
                  <div className="text-xs sm:text-sm font-bold">{game.lastRoll?`上次擲骰 ${game.lastRoll}`:'鬥智領地戰'}</div>
                </div>}
            <div className="mt-2 max-w-[280px] bg-black/45 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm font-black pointer-events-none">{game.log[game.log.length-1]}</div>
          </div>
        </div>
      </section>
      <aside className="flex-1 min-w-0 flex flex-col gap-2 lg:min-h-0">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 shrink-0">{game.players.map((p,i)=>{const row=finalStandings(game).find(r=>r.player===i);return <div key={i} className={`rounded-xl p-2 bg-white/90 shadow border-t-4 ${game.current===i&&!game.finished?'ring-2 ring-amber-400':''}`} style={{borderColor:p.color}}>
          <b className="text-sm">{p.name}</b><div className="font-black text-base sm:text-lg tabular-nums leading-tight">總分 {row.total}</div>
          <div className="text-[11px] font-bold text-slate-600 tabular-nums">現金 💰{p.points} · 領地 {row.lands}（估值 {row.landScore}）<br/>勝 {p.wins} · 手牌 {p.hand.length}{p.checkpointCleared?' · 🚩折返旗':''}{p.skipNext?' · 💤暫停':''}</div></div>;})}</div>
        <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto bg-[#fff8e6] rounded-xl shadow p-3">
          {game.finished?<div className="text-center"><h2 className="font-black text-2xl">👑 傳說之王：{game.standings[0].name}</h2>
            <div className="mt-2 space-y-1">{game.standings.map((r,i)=><div key={r.player} className="flex justify-between font-bold bg-white rounded px-3 py-1 text-xs sm:text-sm"><span>{i+1}. {r.name}</span><span>點數 {r.points} + 領地 {r.lands} 格（{r.landScore}）· 勝場 {r.wins} = <b>{r.total}</b></span></div>)}</div>
            <button onClick={start} className="mt-3 px-6 py-2 rounded-xl bg-amber-400 font-black border-b-4 border-amber-700">🔁 一鍵再戰</button></div>
          :game.phase==='defend'&&game.pendingDefense?<div><b className="text-red-700">⚔️ 敵人攻城！防守準備</b>
              <p className="text-sm font-bold mt-1">{game.players[game.pendingDefense.attackerPi].name} 派「{cardOf(game,game.pendingDefense.attackerUid).name}」攻打你嘅「{game.tiles[game.pendingDefense.tileIndex].name}」{game.pendingDefense.attackerSpiritUid?` · 攻方精靈:${cardOf(game,game.pendingDefense.attackerSpiritUid).name}`:''}{game.pendingDefense.attackerSupportUid?` · 攻方輔助:${cardOf(game,game.pendingDefense.attackerSupportUid).name}`:''}</p>
              <p className="text-xs font-bold text-slate-600">撳手牌揀最多 1 精靈＋1 輔助迎戰{spirit?` · 精靈:${cardOf(game,spirit).name}`:''}{support?` · 輔助:${cardOf(game,support).name}`:''}</p>
              <div className="flex gap-2 mt-2"><button className="px-5 py-2 rounded-xl bg-red-600 text-white font-black" onClick={()=>act(g=>resolveDefense(g,{defenderSpiritUid:spirit,defenderSupportUid:support}),sfx.hit)}>🛡️ 迎戰！</button>
              <button className="px-4 py-2 rounded-xl bg-slate-300 font-black" onClick={()=>act(g=>resolveDefense(g,{}),sfx.hit)}>不加卡迎戰</button></div></div>
          :!myTurn?<p className="font-black">⏳ {game.players[game.current].name} 行動中…</p>
          :game.phase==='item'?<div><b>🎲 你嘅回合：可用 1 張道具，或直接擲骰</b>
              <div className="flex flex-wrap gap-2 mt-2 items-center">
                <button className="px-5 py-2 rounded-xl bg-blue-700 text-white font-black" onClick={()=>act(g=>rollDice(g),sfx.dice)}>🎲 擲骰 1–6</button>
                {game.itemUsedThisTurn?<span className="font-black text-violet-700">本回合已使用道具，請擲骰</span>:selCard?.type==='item'&&<>{selCard.id==='i_wind_compass'&&<span>步數 <input type="number" min="1" max="6" value={compass} onChange={e=>setCompass(+e.target.value)} className="w-14 border rounded px-1"/></span>}
                  {selCard.id==='i_mud_trap'&&game.players.map((p,i)=>i>0&&<button key={i} className="px-2 py-1 rounded bg-violet-200 font-bold" onClick={()=>act(g=>useItem(g,sel,{target:i}),sfx.click)}>陷阱→{p.name}</button>)}
                  {selCard.id!=='i_mud_trap'&&<button className="px-4 py-2 rounded-xl bg-violet-600 text-white font-black" onClick={()=>act(g=>useItem(g,sel,{steps:compass}),sfx.dice)}>使用「{selCard.name}」</button>}</>}
              </div><p className="text-xs font-bold text-slate-500 mt-1">可直接撳棋盤中間粒 🎲 擲骰，或撳手牌中嘅道具卡揀選</p></div>
          :game.phase==='direction'?<div><b>🧭 擲出 {game.pendingSteps} 步！揀前進方向：</b>
              <div className="flex gap-2 mt-2">{previews.map(p=><button key={p.dir} onClick={()=>act(g=>chooseDirection(g,p.dir),sfx.coin)}
                className="flex-1 py-2 rounded-xl bg-sky-600 text-white font-black">{p.dir>0?'順時針 ↻':'逆時針 ↺'} →「{p.tile.name}」
                <span className="block text-xs">{p.passStart?'經起點 +200 · ':p.passesStart?'未過折返點，經起點無 +200 · ':''}{p.passesCheckpoint?'過🚩折返點 · ':''}{p.tile.type==='territory'?(p.tile.owner==null?'空地可佔領':p.tile.owner===0?'自己領地':`敵地通行費 ${p.toll}`):p.tile.type==='quiz'?'智能地域挑戰':p.tile.type==='supply'?'補給 +120 抽卡':'起點'}</span></button>)}</div></div>
          :game.phase==='quiz'?<b>❓ 智能地域挑戰中…</b>
          :game.phase==='occupy'?<div><b>🏳️ 空地「{tile.name}」：揀手牌角色卡佔領（+50），或放棄</b>
              <div className="flex gap-2 mt-2"><button disabled={selCard?.type!=='character'} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-black disabled:opacity-40" onClick={()=>act(g=>occupy(g,sel),sfx.win)}>派「{selCard?.name||'—'}」佔領</button>
              <button className="px-4 py-2 rounded-xl bg-slate-300 font-black" onClick={()=>act(g=>occupy(g,null))}>放棄</button></div></div>
          :game.phase==='own'?<div><b>🏠 自己領地「{tile.name}」</b><div className="flex gap-2 mt-2">
              <button className="px-4 py-2 rounded-xl bg-amber-400 font-black" onClick={()=>act(g=>ownTerritory(g,'gain'),sfx.coin)}>領取收益 +80</button>
              <button disabled={selCard?.type!=='character'} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-black disabled:opacity-40" onClick={()=>act(g=>ownTerritory(g,'swap',sel))}>換「{selCard?.name||'—'}」駐守</button></div></div>
          :game.phase==='enemy'?<div><b>⚔️ 敵地「{tile.name}」（{game.players[tile.owner].name}，通行費 {tollFor(game,tile)}）</b>
              <p className="text-xs font-bold text-slate-600">揀角色卡攻城，可再揀 1 精靈＋1 輔助（撳手牌切換）{spirit?` · 精靈:${cardOf(game,spirit).name}`:''}{support?` · 輔助:${cardOf(game,support).name}`:''}</p>
              <div className="flex gap-2 mt-2"><button className="px-4 py-2 rounded-xl bg-slate-300 font-black" onClick={()=>act(g=>payToll(g),sfx.coin)}>繳付通行費免戰</button>
              <button disabled={selCard?.type!=='character'} className="px-4 py-2 rounded-xl bg-red-600 text-white font-black disabled:opacity-40"
                onClick={()=>act(g=>attackTerritory(g,sel,{attackerSpiritUid:spirit,attackerSupportUid:support}),sfx.hit)}>派「{selCard?.name||'—'}」攻城！</button></div></div>
          :<b>結算中…</b>}
        </div>
        <div className="shrink-0 bg-white/70 rounded-xl shadow p-2">
          <div className="text-xs font-black mb-1">🃏 你嘅手牌（{me.hand.length}/6）· 牌庫 {me.deck.length} 張</div>
          <div className="flex gap-2 overflow-x-auto pb-1">{handCards.map(({uid,card})=><LegendCard key={uid} card={card} size="sm" onPreview={setPreview}
            selected={sel===uid||spirit===uid||support===uid}
            onClick={()=>{sfx.click();if(card.type==='spirit')setSpirit(spirit===uid?null:uid);else if(card.type==='support')setSupport(support===uid?null:uid);else setSel(sel===uid?null:uid);}}/>)}</div>
        </div>
        <div className="h-[110px] lg:h-[120px] shrink-0 bg-black/70 text-emerald-100 rounded-xl p-2 overflow-y-auto text-xs font-bold space-y-0.5">
          {[...game.log].slice(-30).reverse().map((l,i)=><div key={i}>{l}</div>)}
        </div>
      </aside>
    </div>
    {game.phase==='quiz'&&myTurn&&<Quiz onDone={ok=>act(g=>resolveQuiz(g,ok),ok?sfx.win:sfx.hit)}/>}
    {showCombat&&game.lastCombat&&<CombatModal key={game.lastCombat.id} game={game} onClose={()=>{setShowCombat(false);if(game.phase==='combatDone')act(g=>finishCombat(g));}}/>}
    {rules&&<Rules onClose={()=>setRules(false)}/>}{preview&&<CardPreview card={preview} onClose={()=>setPreview(null)}/>}
  </div>;
}
function CardPreview({card,onClose}){
  const el=card.element?ELEMENTS[card.element]:null;
  return <div className="fixed inset-0 bg-black/60 grid place-items-center z-[60] p-3" onClick={onClose}>
    <div className="bg-[#fff8e6] rounded-2xl p-4 shadow-2xl flex flex-col sm:flex-row gap-4 items-center sm:items-start max-w-[94vw] max-h-[92vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
      <LegendCard card={card} size="lg"/>
      <div className="w-[220px] text-sm font-bold space-y-1.5">
        <h3 className="font-black text-xl">{card.name}</h3>
        <div>種類：{card.type==='character'?'角色卡':card.type==='spirit'?'精靈卡':card.type==='item'?'道具卡':'輔助卡'}{card.level?` · LV${card.level}`:` · ★${card.stars}`}</div>
        {el&&<div>屬性：<span className="inline-grid place-items-center w-[26px] h-[26px] rounded-full text-white font-black align-middle" style={{background:el.color}}>{el.label}</span></div>}
        {card.type==='character'
          ?<div className="tabular-nums">❤️ HP {card.hp}<br/>⚔️ ATK {card.atk}<br/>🛡️ DEF {card.def}<br/>🪶 SPD {card.spd}</div>
          :<p className="leading-snug">{card.effect}</p>}
        <button className="mt-2 w-full py-2 rounded-xl bg-blue-700 text-white font-black" onClick={onClose}>關閉</button>
      </div>
    </div></div>;
}

function CombatModal({game,onClose}){
  const c=game.lastCombat;const atk=cardOf(game,c.attackerUid),def=cardOf(game,c.defenderUid);
  const [step,setStep]=useState(0);
  useEffect(()=>{setStep(0);},[c.id]);
  useEffect(()=>{if(step>=c.log.length)return;const t=setTimeout(()=>{setStep(step+1);sfx.hit();},650);return()=>clearTimeout(t);},[step,c.id,c.log.length]);
  const cur=c.log[Math.max(0,step-1)]||{attackerHp:c.attackerStats.hp,defenderHp:c.defenderStats.hp};
  const bar=(hp,max,color)=><div className="h-3 bg-slate-300 rounded overflow-hidden"><div className="h-full transition-all" style={{width:`${Math.max(0,hp/max*100)}%`,background:color}}/></div>;
  return <div className="fixed inset-0 bg-black/60 grid place-items-center z-50 p-2"><div className="bg-[#fff8e6] rounded-2xl p-3 sm:p-4 shadow-2xl w-[600px] max-w-[96vw] max-h-[92vh] overflow-y-auto">
    <h3 className="font-black text-lg sm:text-xl text-center">⚔️ 領地決鬥 · {game.tiles[c.tileIndex].name}</h3>
    <div className="flex flex-wrap justify-center gap-1.5 my-1 text-xs font-black">
      {c.attackerStats.terrain&&<span className="bg-emerald-200 rounded px-2">攻方地形共鳴</span>}
      {c.defenderStats.terrain&&<span className="bg-emerald-200 rounded px-2">守方地形共鳴</span>}
      {c.attackerSpiritUid&&<span className="bg-violet-200 rounded px-2">攻方精靈：{cardOf(game,c.attackerSpiritUid).name}</span>}
      {c.defenderSpiritUid&&<span className="bg-violet-200 rounded px-2">守方精靈：{cardOf(game,c.defenderSpiritUid).name}</span>}
      {c.attackerSupportUid&&<span className="bg-amber-200 rounded px-2">攻方輔助：{cardOf(game,c.attackerSupportUid).name}</span>}
      {c.defenderSupportUid&&<span className="bg-amber-200 rounded px-2">守方輔助：{cardOf(game,c.defenderSupportUid).name}</span>}
      {(cardOf(game,c.attackerSupportUid||c.attackerUid).id==='a_mist_candle'||(c.defenderSupportUid&&cardOf(game,c.defenderSupportUid).id==='a_mist_candle'))&&<span className="bg-slate-300 rounded px-2">迷霧蠟燭：敵方 ATK 降至 60%</span>}
    </div>
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
      <div className="min-w-0 flex flex-col items-center"><LegendCard card={atk} size="sm"/><div className="w-full mt-1">{bar(cur.attackerHp,c.attackerStats.maxHp,'#2563eb')}</div><b className="tabular-nums text-sm">❤️{cur.attackerHp}/{c.attackerStats.maxHp}</b><div className="text-[11px] font-black tabular-nums">HP{c.attackerStats.hp} ATK{c.attackerStats.atk} DEF{c.attackerStats.def} SPD{c.attackerStats.spd}</div></div>
      <div className="text-center font-black text-xl sm:text-2xl">VS{step>0&&c.log[step-1]&&<div className="text-red-600 text-lg sm:text-xl animate-bounce">-{c.log[step-1].damage}</div>}</div>
      <div className="min-w-0 flex flex-col items-center"><LegendCard card={def} size="sm"/><div className="w-full mt-1">{bar(cur.defenderHp,c.defenderStats.maxHp,'#dc2626')}</div><b className="tabular-nums text-sm">❤️{cur.defenderHp}/{c.defenderStats.maxHp}</b><div className="text-[11px] font-black tabular-nums">HP{c.defenderStats.hp} ATK{c.defenderStats.atk} DEF{c.defenderStats.def} SPD{c.defenderStats.spd}</div></div>
    </div>
    <div className="h-20 overflow-y-auto text-xs font-bold bg-white rounded p-2 mt-2">
      {c.log.slice(0,step).map((l,i)=><div key={i}>回合{l.round} {l.side==='attacker'?'攻方':'守方'}造成 {l.damage} 傷害{l.mult>1?'（屬性克制 ×1.2）':''}{l.speedBonus?`（速度差 +${l.speedBonus}）`:''}</div>)}
    </div>
    {step>=c.log.length?<div className="text-center mt-2"><div className="font-black text-2xl">{c.winner==='attacker'?'🏆 攻城成功！':'🛡️ 守城成功！'}</div>
      <button onClick={onClose} className="mt-2 px-6 py-2 rounded-xl bg-blue-700 text-white font-black">繼續</button></div>
    :<button onClick={()=>setStep(c.log.length)} className="mt-2 w-full py-1 rounded bg-slate-200 font-bold">跳過動畫</button>}
  </div></div>;
}
