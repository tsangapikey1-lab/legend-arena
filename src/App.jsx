import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CARDS, ELEMENTS } from './data/cards.js';
import {
  createGame,
  beginTurn,
  rollDice,
  useItem,
  chooseDirection,
  previewLanding,
  tollFor,
  occupy,
  ownTerritory,
  payToll,
  attackTerritory,
  resolveDefense,
  finishCombat,
  resolveQuiz,
  aiPrepareMove,
  aiResolveLanding,
  aiTurnDirectorKey,
  cardOf,
  finalStandings,
  isFinalFever,
  FEVER_EVENTS,
  UPGRADE_COST,
} from './engine/arena.js';
import { resolveCombat } from './engine/combat.js';
import { startBgm, setBgmEnabled, setBgmMode } from './engine/bgm.js';
import { profileWithTitle, recordGameResult } from './engine/profile.js';
import LegendCard from './components/LegendCard.jsx';
import IsoBoard, { centerOf } from './components/IsoBoard.jsx';
import Dice3D from './components/Dice3D.jsx';
import CombatModal from './components/CombatModal.jsx';
import { ElementGem, StatIcon, StarRow, HudIcon } from './components/Icons.jsx';
import { sfx, setMuted } from './engine/sfx.js';

const SKY = {
  backgroundImage: "url('./world/sky_backdrop.webp')",
  backgroundSize: 'cover',
  backgroundPosition: 'center',
};

const ELEMENT_ORDER = ['fire', 'forest', 'wind', 'water'];

function useRollingNumber(target, duration = 420) {
  const [val, setVal] = useState(target);
  const fromRef = useRef(target);
  useEffect(() => {
    const from = fromRef.current;
    if (from === target) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const ease = 1 - Math.pow(1 - p, 3);
      const cur = Math.round(from + (target - from) * ease);
      setVal(cur);
      if (p < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      fromRef.current = target;
    };
  }, [target, duration]);
  return val;
}

function RulesModal({ onClose }) {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-[2px] grid place-items-center z-50 p-3" onClick={onClose}>
      <div
        className="rpg-parchment max-w-lg w-full rounded-3xl p-5 sm:p-6 text-sm leading-relaxed max-h-[90vh] overflow-y-auto thin-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-amber-800/30 pb-2.5 mb-3">
          <img src="./world/crest_emblem.webp" alt="" className="w-9 h-9 object-contain" />
          <div>
            <h2 className="font-display font-black text-xl text-[#3b1702]">傳說擂台 · 領主戰典</h2>
            <p className="text-xs font-bold text-amber-900/80">致敬香港經典鬥智遊戲卡擂台規則</p>
          </div>
        </div>
        <ul className="list-disc pl-5 space-y-1.5 font-medium text-[#3a200c]">
          <li>
            <b>開局配置</b>：4 位領主同場競技（8 或 12 回合），各擁 <b>2,000 點數</b>、30 張卡組、起手 5 張手牌（上限 6 張）。
          </li>
          <li>
            <b>雙向抉擇</b>：每回合抽 1 卡 → 可先出 1 張道具卡 → 擲骰 → <b>自由選擇順時針或逆時針路線</b>（可直接點擊棋盤發光石磚）。
          </li>
          <li>
            <b>北門折返旗</b>：通過北門（第 10 格）領取折返旗後，再次經過起點營地即可獲 <b>+200 凱旋獎金</b>；補給驛站 +120 點並抽 1 卡；智能地域 5 秒極速反應試煉（+180 / -100）。
          </li>
          <li>
            <b>要塞與同色連鎖</b>：空地派角色卡駐守拓荒 +50；踏上自己領地可領收益 +80、換守軍，或升級 <b>Lv2（250 點）／Lv3（450 點）石砌要塞</b>。通行費 = 要塞基礎費（150 / 350 / 650）× 同色連鎖倍率（1 格 ×1.0、2 格 ×1.4、<b>3 格獨佔 ×2.0</b>）。
          </li>
          <li>
            <b>天空擂台決鬥</b>：踏上敵方要塞可繳費免戰，或派角色卡＋最多 <b>1 張精靈卡＋1 張輔助卡</b>攻城！雙方暗蓋底牌同時翻開；同屬性地形共鳴（HP+15、ATK+10），屬性相剋（火&gt;森&gt;風&gt;水&gt;火）傷害 ×1.2。所有戰敗或用完卡牌均退回牌庫底，永不消失。
          </li>
          <li>
            <b>終盤決戰</b>：最後 3 回合通行費 ×1.5，並隨機觸發全場奇遇（黃金起點 +400／元素狂潮相剋 ×1.45／豪賭擂台攻城賞金 +200）。
          </li>
        </ul>
        <button type="button" className="rpg-btn mt-4 w-full py-2.5 text-base font-display" onClick={onClose}>
          明瞭戰典，返回戰場
        </button>
      </div>
    </div>
  );
}

function CompendiumModal({ onClose, onPreview }) {
  const [tab, setTab] = useState('all');
  const tabs = [
    ['all', '全部 (24)'],
    ['fire', '火系'],
    ['water', '水系'],
    ['wind', '風系'],
    ['forest', '森系'],
    ['spirit', '精靈'],
    ['tactical', '道具·輔助'],
  ];
  const list = CARDS.filter((c) => {
    if (tab === 'all') return true;
    if (tab === 'spirit') return c.type === 'spirit';
    if (tab === 'tactical') return c.type === 'item' || c.type === 'support';
    return c.element === tab;
  });

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-[2px] grid place-items-center z-50 p-2 sm:p-4" onClick={onClose}>
      <div
        className="rpg-parchment w-[980px] max-w-[96vw] max-h-[90vh] rounded-3xl p-4 sm:p-5 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-amber-800/30 pb-3">
          <img src="./world/crest_emblem.webp" alt="" className="w-8 h-8 object-contain" />
          <h2 className="font-display font-black text-xl sm:text-2xl text-[#3b1702]">傳說卡冊 · 首發 24 卡珍藏圖鑑</h2>
          <button type="button" className="rpg-btn-wood ml-auto px-3 py-1 text-sm" onClick={onClose}>
            關閉 ✕
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5 my-3">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                sfx.click();
                setTab(id);
              }}
              className={`px-3 py-1 text-xs sm:text-sm ${tab === id ? 'rpg-btn' : 'rpg-btn-wood opacity-85'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto thin-scroll pr-1">
          <div className="flex flex-wrap gap-3 justify-center py-1">
            {list.map((c) => (
              <LegendCard
                key={c.id}
                card={c}
                size="sm"
                onClick={() => {
                  sfx.flip();
                  onPreview(c);
                }}
                onPreview={onPreview}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Quiz({ onDone }) {
  const colors = [
    ['赤紅', '#dc2626'],
    ['蒼藍', '#2563eb'],
    ['琥珀', '#ca8a04'],
    ['翠綠', '#16a34a'],
  ];
  const [q] = useState(() => {
    const word = Math.floor(Math.random() * 4);
    let ink = Math.floor(Math.random() * 4);
    if (ink === word) ink = (ink + 1) % 4;
    return { word, ink };
  });
  const [leftMs, setLeftMs] = useState(5000);
  const done = useRef(false);

  useEffect(() => {
    const t = setInterval(() => {
      setLeftMs((v) => {
        const n = v - 50;
        if (n <= 0) {
          clearInterval(t);
          if (!done.current) {
            done.current = true;
            onDone(false);
          }
          return 0;
        }
        return n;
      });
    }, 50);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-[2px] grid place-items-center z-50 p-3">
      <div className="rpg-parchment rounded-3xl p-6 text-center w-[360px] max-w-[94vw]">
        <div className="text-xs font-black tracking-widest text-purple-900 uppercase">智能地域 · 符文試煉</div>
        <h3 className="font-display font-black text-xl text-[#3b1702] mt-0.5">辨識符文真實墨色</h3>
        <p className="text-xs font-bold text-amber-950/80 mt-1">
          忽略文字字義，揀出<b>文字顯示嘅顏色</b>（<span className="font-num">{(leftMs / 1000).toFixed(1)}</span> 秒）
        </p>
        <div className="h-2.5 bg-amber-950/20 rounded-full overflow-hidden mt-2.5 border border-amber-800/30">
          <div
            className="h-full bg-gradient-to-r from-purple-700 to-amber-500"
            style={{ width: `${leftMs / 50}%`, transition: 'width 50ms linear' }}
          />
        </div>
        <div
          className="font-display text-7xl font-black my-5 drop-shadow-[0_2px_2px_rgba(0,0,0,0.2)]"
          style={{ color: colors[q.ink][1] }}
        >
          {colors[q.word][0][0]}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {colors.map(([n, c], i) => (
            <button
              key={n}
              type="button"
              className="py-2.5 rounded-xl text-white font-display font-black text-sm border-b-4 border-black/35 shadow active:translate-y-0.5"
              style={{ background: c }}
              onClick={() => {
                if (!done.current) {
                  done.current = true;
                  onDone(i === q.ink);
                }
              }}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// Ornate Fantasy Corner Medallion HUD (inspired by approved concept art corners with 4 Elemental Gem Sockets!)
function PlayerHud({ game, i, className = '' }) {
  const p = game.players[i];
  const row = finalStandings(game).find((r) => r.player === i);
  const active = game.current === i && !game.finished;
  const animTotal = useRollingNumber(row.total);
  const animPoints = useRollingNumber(p.points);

  // Count owned territories per element so players can immediately spot 2x / 3x chain monopolies
  const elemCounts = { fire: 0, water: 0, wind: 0, forest: 0 };
  game.tiles.forEach((t) => {
    if (t.type === 'territory' && t.owner === i && elemCounts[t.element] != null) {
      elemCounts[t.element]++;
    }
  });

  const nameColor = p.color === '#2563eb' ? '#93c5fd' : p.color === '#16a34a' ? '#86efac' : p.color === '#9333ea' ? '#d8b4fe' : '#fca5a5';

  return (
    <div
      className={`rpg-wood rounded-2xl px-2 py-1.5 lg:px-2.5 lg:py-2 flex items-center gap-2 transition-shadow ${
        active ? 'gold-pulse' : ''
      } ${className}`}
    >
      {/* Sculpted Portrait Medallion */}
      <div className="relative shrink-0">
        <img
          src={`./world/avatar_p${i}.webp`}
          alt={p.name}
          className={`w-10 h-10 sm:w-11 sm:h-11 lg:w-[54px] lg:h-[54px] rounded-full object-cover border-[2.5px] shadow-md ${
            active ? 'border-amber-300' : 'border-[#c8902e]'
          }`}
        />
        {p.checkpointCleared && (
          <span
            title="已奪北門折返旗"
            className="absolute -top-1 -right-1 w-4 h-4 lg:w-5 lg:h-5 rounded-full bg-amber-400 border border-amber-950 grid place-items-center shadow"
          >
            <HudIcon kind="flag" size={10} />
          </span>
        )}
        {p.skipNext && (
          <span
            title="下回合泥濘暫停"
            className="absolute -bottom-1 -right-1 rounded-full bg-purple-900 border border-purple-300 px-1 text-[9px] font-black text-purple-100"
          >
            停
          </span>
        )}
      </div>

      {/* Stats & 4 Elemental Gem Sockets */}
      <div className="min-w-0 flex-1 leading-tight">
        <div className="flex items-baseline justify-between gap-1">
          <span className="font-display font-black text-xs lg:text-[13.5px] truncate" style={{ color: nameColor }}>
            {p.name}
            {active && <span className="text-amber-300 ml-1 text-[10px]">▶</span>}
          </span>
          <span className="font-num font-black text-sm lg:text-lg text-amber-300 shrink-0 leading-none">
            {animTotal}
            <span className="font-sans text-[9.5px] text-amber-100/75 ml-0.5">分</span>
          </span>
        </div>

        {/* Sculpted Resource Counters */}
        <div className="flex items-center gap-1.5 lg:gap-2 text-[10px] lg:text-[11px] font-num font-bold text-amber-100/95 mt-0.5 whitespace-nowrap">
          <span className="inline-flex items-center gap-0.5" title="持有點數">
            <HudIcon kind="coin" size={11} />
            {animPoints}
          </span>
          <span className="inline-flex items-center gap-0.5" title="佔領要塞數">
            <HudIcon kind="fort" size={11} />
            {row.lands}
          </span>
          <span className="inline-flex items-center gap-0.5" title="決鬥勝場">
            <HudIcon kind="sword" size={11} />
            {p.wins}
          </span>
          <span className="inline-flex items-center gap-0.5" title="手牌數量">
            <HudIcon kind="card" size={11} />
            {p.hand.length}
          </span>
        </div>

        {/* 4 Elemental Chain Gem Sockets (desktop & tablet; compact dots on mobile) */}
        <div className="flex items-center gap-1 mt-1">
          {ELEMENT_ORDER.map((el) => {
            const cnt = elemCounts[el];
            return (
              <span
                key={el}
                title={`${ELEMENTS[el].label}之領地：${cnt}/3 格${cnt === 3 ? '（獨佔 ×2.0！）' : cnt === 2 ? '（連鎖 ×1.4）' : ''}`}
                className={`inline-flex items-center gap-0.5 rounded-full px-1 py-[0.5px] border text-[9.5px] font-num font-black transition-all ${
                  cnt >= 3
                    ? 'bg-amber-400/30 border-amber-300 text-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.65)]'
                    : cnt > 0
                    ? 'bg-black/35 border-amber-400/60 text-amber-100'
                    : 'bg-black/25 border-white/10 opacity-35'
                }`}
              >
                <ElementGem element={el} size={11} />
                {cnt > 0 && <span>{cnt}</span>}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState('lobby');
  const [rounds, setRounds] = useState(12);
  const [game, setGame] = useState(null);
  const [sel, setSel] = useState(null);
  const [spirit, setSpirit] = useState(null);
  const [support, setSupport] = useState(null);
  const [compass, setCompass] = useState(3);
  const [speed, setSpeed] = useState(1);
  const [mutedUi, setMutedUi] = useState(false);
  const [rules, setRules] = useState(false);
  const [compendium, setCompendium] = useState(false);
  const [showCombat, setShowCombat] = useState(false);
  const [playerName, setPlayerName] = useState('冒險者');
  const [preview, setPreview] = useState(null);
  const [logOpen, setLogOpen] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [bgmOn, setBgmOn] = useState(true);
  const [aiBubble, setAiBubble] = useState(null);
  const [popups, setPopups] = useState([]);
  const [hoverDir, setHoverDir] = useState(null);
  const [camMode, setCamMode] = useState('follow');
  const [manualCam, setManualCam] = useState({ zoom: 1, x: 0, y: 0 });
  const boardRef = useRef(null);
  const [boardSize, setBoardSize] = useState({ w: 0, h: 0 });
  const gameRef = useRef(null);
  gameRef.current = game;
  const speedRef = useRef(1);
  speedRef.current = speed;
  const dragRef = useRef(null);
  const draggedRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [profile, setProfile] = useState(() => profileWithTitle());
  const recordedRef = useRef('');
  const [anim, setAnim] = useState(null);
  const animSig = useRef('');

  const me = game?.players[0];
  const myTurn = game && !game.finished && game.current === 0;

  const start = () => {
    const s = beginTurn(
      createGame({
        seed: Math.floor(Math.random() * 1e9),
        totalRounds: rounds,
        playerName: playerName.trim() || '冒險者',
      })
    );
    animSig.current = '';
    setAnim(null);
    setGame(s);
    setScreen('game');
    setSel(null);
    setSpirit(null);
    setSupport(null);
    setHoverDir(null);
    sfx.win();
  };

  // Pawn hop animation along game.lastPath (always clears anim on cleanup/short path so turn controls never soft-lock)
  useEffect(() => {
    if (!game || game.lastMover == null || !game.lastPath || game.lastPath.length < 2) {
      setAnim(null);
      return;
    }
    const sig = `${game.lastMover}|${game.lastPath.join(',')}|${game.log.length}`;
    if (animSig.current === sig) return;
    animSig.current = sig;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setAnim(null);
      return;
    }
    let idx = 0;
    const stepMs = [game.lastMover === 0 ? 250 : 260, 160, 80][speedRef.current - 1];
    setAnim({ pi: game.lastMover, pos: game.lastPath[0] });
    const t = setInterval(() => {
      idx++;
      if (idx >= game.lastPath.length) {
        clearInterval(t);
        setAnim(null);
        return;
      }
      setAnim({ pi: game.lastMover, pos: game.lastPath[idx] });
      sfx.step();
    }, stepMs);
    const safety = setTimeout(() => {
      clearInterval(t);
      setAnim(null);
    }, (game.lastPath.length + 1) * stepMs + 140);
    return () => {
      clearInterval(t);
      clearTimeout(safety);
      setAnim(null);
    };
  }, [game]);

  useEffect(() => {
    const kick = () => startBgm();
    window.addEventListener('pointerdown', kick, { once: true });
    return () => window.removeEventListener('pointerdown', kick);
  }, []);

  useEffect(() => {
    setBgmMode(showCombat || (game && isFinalFever(game)) ? 'battle' : 'board');
  }, [showCombat, game?.round, game?.finished]);

  useEffect(() => {
    if (game?.finished && game.standings) {
      const key = `${game.seed}-${game.totalRounds}-${game.standings[0].total}`;
      if (recordedRef.current !== key) {
        recordedRef.current = key;
        const rank = game.standings.findIndex((r) => r.player === 0) + 1;
        setProfile(recordGameResult(rank));
      }
    }
  }, [game?.finished]);

  // Board container size observer for camera math
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoardSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setBoardSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, [screen]);

  // Floating board popups from state diffs
  const prevGameRef = useRef(null);
  useEffect(() => {
    const prev = prevGameRef.current;
    prevGameRef.current = game;
    if (!game || !prev || prev.seed !== game.seed) return;
    const adds = [];
    const stamp = Date.now() + Math.random();
    game.players.forEach((pl, i) => {
      const d = pl.points - prev.players[i].points;
      if (d !== 0)
        adds.push({
          id: `${stamp}-p${i}`,
          tile: pl.pos,
          text: `${d > 0 ? '+' : ''}${d}`,
          color: d > 0 ? '#fde047' : '#fb7185',
        });
      if (!prev.players[i].checkpointCleared && pl.checkpointCleared)
        adds.push({ id: `${stamp}-c${i}`, tile: 10, text: '折返旗！', color: '#fde047' });
    });
    game.tiles.forEach((t, i) => {
      if ((t.level || 0) > (prev.tiles[i].level || 0) && t.level > 1)
        adds.push({ id: `${stamp}-t${i}`, tile: i, text: `Lv${t.level} 要塞！`, color: '#fde047' });
    });
    if (adds.length) {
      setPopups((cur) => [...cur, ...adds].slice(-8));
      setTimeout(() => setPopups((cur) => cur.filter((x) => !adds.some((a) => a.id === x.id))), 1200);
    }
  }, [game]);

  // AI Three-Beat Cinematic Director: announce -> dice/item + hop -> resolve + settle
  const aiKeyRef = useRef('');
  const aiTokenRef = useRef(0);
  const aiTurnKey = aiTurnDirectorKey(game, screen);
  useEffect(() => {
    if (!aiTurnKey || aiKeyRef.current === aiTurnKey) return;
    aiKeyRef.current = aiTurnKey;
    const token = ++aiTokenRef.current;
    const alive = () => aiTokenRef.current === token;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let rollTimer = null;

    (async () => {
      const sp = speedRef.current;
      const announce = [750, 360, 140][sp - 1];
      const hopMs = [260, 160, 80][sp - 1];
      const settle = [1000, 480, 180][sp - 1];
      const g0 = gameRef.current;
      if (!g0) return;
      const ai = g0.players[g0.current];

      if (g0.phase === 'landing') {
        await wait(settle);
        if (!alive()) return;
        const resolved = aiResolveLanding(gameRef.current);
        if (resolved.phase === 'defend') {
          setGame(resolved);
          setAiBubble(null);
          return;
        }
        setAiBubble(resolved.log[resolved.log.length - 1]);
        await wait(settle);
        if (!alive()) return;
        setGame(resolved);
        setAiBubble(null);
        return;
      }

      // Beat 1: Announce AI turn
      setAiBubble(`輪到 ${ai.name} 行動…`);
      sfx.click();
      await wait(announce);
      if (!alive()) return;

      // Beat 2: Item / 3D Dice Toss + Hop along stone tiles
      const prepared = aiPrepareMove(gameRef.current);
      if (prepared.finished || prepared.current !== g0.current) {
        setAiBubble(prepared.log[prepared.log.length - 1]);
        await wait(settle);
        if (!alive()) return;
        setGame(prepared);
        setAiBubble(null);
        return;
      }
      setGame(prepared);
      setRolling(true);
      sfx.dice();
      rollTimer = setTimeout(() => setRolling(false), 620);
      setAiBubble(
        prepared.lastItemUsed ? `${ai.name} 發動道具卡！` : `${ai.name} 擲出 ${prepared.lastRoll} 點！`
      );
      await wait(announce);
      if (!alive()) return;

      const hops = Math.max(0, (prepared.lastPath?.length || 1) - 1);
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      await wait(reduced ? 60 : hops * hopMs + hopMs);
      if (!alive()) return;

      // Beat 3: Show landing result & settle BEFORE advancing current player
      const resolved = aiResolveLanding(prepared);
      if (resolved.phase === 'defend') {
        setGame(resolved);
        setAiBubble(null);
        return;
      }
      setAiBubble(resolved.log[resolved.log.length - 1]);
      await wait(settle);
      if (!alive()) return;
      setGame(resolved);
      setAiBubble(null);
    })();

    return () => {
      aiTokenRef.current++;
      aiKeyRef.current = '';
      if (rollTimer) clearTimeout(rollTimer);
      setRolling(false);
      setAiBubble(null);
    };
  }, [aiTurnKey]);

  useEffect(() => {
    if (
      game?.phase === 'combatDone' &&
      (game.lastCombat?.attackerPi === 0 || game.lastCombat?.defenderPi === 0) &&
      !anim
    ) {
      setShowCombat(true);
    }
  }, [game?.phase, game?.lastCombat, anim]);

  const act = (fn, sound) => {
    try {
      setGame((g) => fn(g));
      setSel(null);
      setSpirit(null);
      setSupport(null);
      setHoverDir(null);
      sound && sound();
    } catch (e) {
      alert(e.message);
    }
  };

  const doRoll = () => {
    setRolling(true);
    act((g) => rollDice(g), sfx.dice);
    setTimeout(() => setRolling(false), 620);
  };

  const handCards = useMemo(() => (me ? me.hand.map((uid) => ({ uid, card: cardOf(game, uid) })) : []), [game]);

  // ============================================================================
  // CINEMATIC SINGLE-VIEWPORT TITLE LOBBY
  // ============================================================================
  if (screen === 'lobby') {
    return (
      <div className="min-h-[100dvh] flex flex-col justify-between text-[#3a200c] relative overflow-x-hidden" style={SKY}>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 25%, rgba(255,248,220,0.18) 0%, rgba(16,9,3,0.46) 100%)',
          }}
        />

        <div className="relative z-10 max-w-5xl w-full mx-auto px-3 sm:px-6 py-2 sm:py-3 my-auto flex flex-col items-center">
          {/* Hero Floating Citadel + Royal Crest Title Plaque */}
          <div className="relative flex flex-col items-center text-center">
            <img
              src="./world/center_citadel.webp"
              alt="傳說浮空島城堡"
              className="w-[min(210px,48vw)] sm:w-[230px] drop-shadow-[0_14px_24px_rgba(18,9,2,0.55)]"
            />
            <div className="rpg-wood rounded-3xl px-6 sm:px-8 py-2.5 -mt-10 relative border-[2.5px] border-amber-300 max-w-[95vw]">
              <img
                src="./world/crest_emblem.webp"
                alt="皇家紋章"
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain mx-auto -mt-8 drop-shadow-[0_6px_10px_rgba(0,0,0,0.65)]"
              />
              <h1 className="font-display font-black text-3xl sm:text-4xl text-amber-200 tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] mt-0.5">
                傳說擂台
              </h1>
              <div className="font-num text-[11px] sm:text-xs font-bold tracking-[0.26em] text-amber-300/90 uppercase">
                LEGEND ARENA
              </div>
              <p className="font-bold text-amber-100/90 text-xs sm:text-sm mt-0.5">
                四人浮空島鬥智領地戰 · 雙向行軍 · 屬性要塞 · 暗牌決鬥
              </p>
            </div>
          </div>

          {/* 4 Challenger Medallions */}
          <div className="grid grid-cols-4 gap-2.5 sm:gap-5 mt-3 w-full max-w-2xl">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col items-center text-center">
                <div className="relative p-[2.5px] rounded-full bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-xl">
                  <img
                    src={`./world/avatar_p${i}.webp`}
                    alt=""
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover bg-stone-900"
                  />
                </div>
                <div className="rpg-parchment rounded-full px-2.5 py-0.5 text-[11px] sm:text-xs font-display font-black mt-1 whitespace-nowrap">
                  {i === 0
                    ? playerName.trim() || '冒險者'
                    : ['', '炎炎阿強', '穩陣阿明', '智將阿欣'][i]}
                </div>
                <div className="text-[10.5px] sm:text-xs font-bold text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] mt-0.5">
                  {['玩家領主', '狂攻掠地型', '連鎖築城型', '奇策秘術型'][i]}
                </div>
              </div>
            ))}
          </div>

          {/* Illuminated Parchment Command Console */}
          <section className="rpg-parchment rounded-3xl w-full max-w-3xl p-3.5 sm:p-4 mt-3 flex flex-col gap-2.5">
            {/* Adventurer Rank & Controls Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-800/25 pb-2 text-xs sm:text-sm">
              <div className="inline-flex items-center gap-1.5 font-display font-black text-[#3b1702] bg-amber-950/10 border border-amber-800/25 rounded-full px-3 py-1">
                <HudIcon kind="crown" size={15} />
                <span>{profile.title}</span>
                <span className="text-amber-800">·</span>
                <HudIcon kind="coin" size={14} />
                <span className="font-num">{profile.coins}</span>
                <span className="text-amber-800">·</span>
                <span className="font-num">{profile.crowns}</span>
                <span>冠 / {profile.games} 局</span>
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  className="rpg-btn-wood px-3 py-1 text-xs sm:text-sm inline-flex items-center gap-1.5"
                  onClick={() => {
                    sfx.click();
                    setCompendium(true);
                  }}
                >
                  <HudIcon kind="book" size={14} />
                  傳說卡冊 (24)
                </button>
                <button
                  type="button"
                  className="rpg-btn-wood px-3 py-1 text-xs sm:text-sm inline-flex items-center gap-1.5"
                  onClick={() => {
                    sfx.click();
                    setRules(true);
                  }}
                >
                  <HudIcon kind="scroll" size={14} />
                  戰典規則
                </button>
                <button
                  type="button"
                  aria-label="切換背景音樂"
                  className="rpg-btn-wood px-2.5 py-1 text-xs sm:text-sm inline-flex items-center gap-1"
                  onClick={() => {
                    const v = !bgmOn;
                    setBgmOn(v);
                    setBgmEnabled(v);
                  }}
                >
                  <HudIcon kind="music" size={14} />
                  <span className="hidden sm:inline">{bgmOn ? '音樂開' : '音樂關'}</span>
                </button>
              </div>
            </div>

            {/* Name + Match Mode + Start CTA */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <label className="flex items-center gap-2 font-display font-black text-sm">
                <span>領主名號</span>
                <input
                  value={playerName}
                  maxLength={12}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="border-2 border-[#9c681c] rounded-xl px-3 py-1 font-sans font-black w-32 sm:w-36 bg-white/85 text-[#3a200c] shadow-inner focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="冒險者"
                />
              </label>

              <div className="inline-flex rounded-2xl bg-amber-950/10 p-1 border border-amber-900/25 gap-1">
                {[
                  [8, '快速對決 · 8 回合'],
                  [12, '標準爭霸 · 12 回合'],
                ].map(([r, label]) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setRounds(r);
                    }}
                    className={`px-3 py-1 text-xs sm:text-sm ${
                      rounds === r ? 'rpg-btn' : 'font-bold text-amber-950/80 hover:text-amber-950 px-2.5'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={start}
                className="rpg-btn px-7 sm:px-8 py-2 sm:py-2.5 text-base sm:text-lg font-display tracking-wide"
              >
                踏上浮空島！
              </button>
            </div>
          </section>
        </div>

        <footer className="relative z-10 text-center pb-2 text-[11px] font-bold text-amber-100/85 drop-shadow">
          《傳說擂台 Legend Arena》皇家重製版 · 原創世界觀與手繪美術 · v1.0.0
        </footer>

        {rules && <RulesModal onClose={() => setRules(false)} />}
        {compendium && <CompendiumModal onClose={() => setCompendium(false)} onPreview={setPreview} />}
        {preview && <CardPreview card={preview} onClose={() => setPreview(null)} />}
      </div>
    );
  }

  // ============================================================================
  // IN-MATCH ARENA VIEW
  // ============================================================================
  const tile = game.tiles[me.pos];
  const previews =
    game.phase === 'direction' && myTurn && !anim && !rolling
      ? [1, -1].map((d) => previewLanding(game, 0, game.pendingSteps, d))
      : [];
  const selCard = sel ? cardOf(game, sel) : null;
  const displayPos = game.players.map((p, i) => (anim && anim.pi === i ? anim.pos : p.pos));
  const needChoice =
    !anim &&
    !rolling &&
    (game.finished ||
      game.phase === 'defend' ||
      (myTurn &&
        ((game.phase === 'item' && selCard?.type === 'item') ||
          ['direction', 'occupy', 'own', 'enemy'].includes(game.phase))));

  // Tactical Pre-Attack Siege Forecast when standing on an enemy fortress with a selected character card
  const siegeForecast = (() => {
    if (game.phase !== 'enemy' || !myTurn || selCard?.type !== 'character' || !tile.guardianUid) return null;
    const defender = cardOf(game, tile.guardianUid);
    const atkSp = spirit ? cardOf(game, spirit) : null;
    const atkSu = support ? cardOf(game, support) : null;
    const elemMult = isFinalFever(game) && game.feverEvent === 'elemental_surge' ? 1.45 : 1.2;
    return resolveCombat({
      attacker: selCard,
      defender,
      attackerSpirit: atkSp,
      attackerSupport: atkSu,
      defenderSpirit: null,
      defenderSupport: null,
      tileElement: tile.element,
      fortressLevel: tile.level || 1,
      elementMult: elemMult,
    });
  })();

  const actionPanel = game.finished ? (
    <div className="text-center py-1">
      <div className="inline-flex items-center gap-2">
        <img src="./world/crest_emblem.webp" alt="" className="w-9 h-9 object-contain" />
        <h2 className="font-display font-black text-2xl text-[#3b1702]">
          傳說之王：{game.standings[0].name}
        </h2>
      </div>
      <div className="mt-2 space-y-1">
        {game.standings.map((r, i) => (
          <div
            key={r.player}
            className={`flex justify-between gap-3 font-bold rounded-xl px-3 py-1 text-xs sm:text-sm border ${
              i === 0
                ? 'bg-amber-300/45 border-amber-700 text-[#3b1702]'
                : 'bg-white/65 border-amber-900/20'
            }`}
          >
            <span className="font-display font-black">
              第 {i + 1} 名 · {r.name}
            </span>
            <span className="font-num">
              點數 {r.points} + 領地 {r.lands} 座 ({r.landScore}) · {r.wins} 勝 = <b>{r.total}</b>
            </span>
          </div>
        ))}
      </div>
      <p className="text-xs sm:text-sm font-black mt-2 text-amber-950">
        {profile.title} · 累積傳說金幣 <span className="font-num">{profile.coins}</span> · {profile.crowns} 冠 / {profile.games} 局
      </p>
      <button type="button" onClick={start} className="rpg-btn mt-2.5 px-7 py-2 font-display text-base">
        再戰一局
      </button>
    </div>
  ) : game.phase === 'defend' && game.pendingDefense ? (
    <div>
      <div className="font-display font-black text-base text-red-800">敵軍兵臨城下 · 防守迎擊！</div>
      {(() => {
        const ac = cardOf(game, game.pendingDefense.attackerUid);
        const defTile = game.tiles[game.pendingDefense.tileIndex];
        return (
          <p className="text-xs sm:text-sm font-bold mt-1 leading-snug">
            {game.players[game.pendingDefense.attackerPi].name} 派出「<b>{ac.name}</b>」（
            {ELEMENTS[ac.element].label}系{ac.passive ? ` · ${ac.passive.name}` : ''}）強攻你嘅 Lv
            {defTile.level || 1} 要塞「{defTile.name}」！
            <span className="block text-purple-900 mt-0.5">對手已暗蓋戰術底牌（開戰同時翻牌揭曉）</span>
          </p>
        );
      })()}
      <p className="text-xs font-bold text-amber-950/85 mt-1">
        點選下方手牌可附身最多 1 張精靈＋1 張輔助卡
        {spirit ? ` · 已選精靈：【${cardOf(game, spirit).name}】` : ''}
        {support ? ` · 已選輔助：【${cardOf(game, support).name}】` : ''}
      </p>
      <div className="flex gap-2 mt-2 flex-wrap">
        <button
          type="button"
          className="rpg-btn px-5 py-1.5 text-sm font-display"
          onClick={() =>
            act((g) => resolveDefense(g, { defenderSpiritUid: spirit, defenderSupportUid: support }), sfx.hit)
          }
        >
          開城迎戰！
        </button>
        <button
          type="button"
          className="rpg-btn-wood px-4 py-1.5 text-xs sm:text-sm"
          onClick={() => act((g) => resolveDefense(g, {}), sfx.hit)}
        >
          直接迎戰（不出底牌）
        </button>
      </div>
    </div>
  ) : !myTurn ? (
    <p className="font-display font-black text-sm">{game.players[game.current].name} 正在調兵遣將…</p>
  ) : game.phase === 'item' ? (
    <div>
      <div className="font-display font-black text-sm sm:text-base">
        發動道具卡：{selCard?.name}
      </div>
      <div className="flex flex-wrap gap-2 mt-1.5 items-center">
        {game.itemUsedThisTurn ? (
          <span className="font-black text-purple-900 text-xs">本回合已使用過道具，請點擊右下骰座擲骰</span>
        ) : (
          selCard?.type === 'item' && (
            <>
              {selCard.id === 'i_wind_compass' && (
                <span className="font-bold text-xs sm:text-sm inline-flex items-center gap-1.5">
                  指定步數
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={compass}
                    onChange={(e) => setCompass(+e.target.value)}
                    className="w-14 border-2 border-[#9c681c] rounded-lg px-2 py-0.5 font-num font-black bg-white/90"
                  />
                </span>
              )}
              {selCard.id === 'i_mud_trap' &&
                game.players.map(
                  (p, i) =>
                    i > 0 && (
                      <button
                        key={i}
                        type="button"
                        className="rpg-btn px-3 py-1.5 text-xs sm:text-sm"
                        onClick={() => act((g) => useItem(g, sel, { target: i }), sfx.click)}
                      >
                        施放陷阱 → {p.name}
                      </button>
                    )
                )}
              {selCard.id !== 'i_mud_trap' && (
                <button
                  type="button"
                  className="rpg-btn px-5 py-1.5 text-sm font-display"
                  onClick={() => {
                    setRolling(true);
                    act((g) => useItem(g, sel, { steps: compass }), sfx.dice);
                    setTimeout(() => setRolling(false), 620);
                  }}
                >
                  發動「{selCard.name}」
                </button>
              )}
              <button
                type="button"
                className="rpg-btn-wood px-3 py-1.5 text-xs"
                onClick={() => setSel(null)}
              >
                取消
              </button>
            </>
          )
        )}
      </div>
    </div>
  ) : game.phase === 'direction' ? (
    <div>
      <div className="font-display font-black text-sm sm:text-base">
        擲出 <span className="font-num text-amber-800">{game.pendingSteps}</span> 步 · 選擇行軍路線（或直接點發光石磚）
      </div>
      <div className="grid grid-cols-2 gap-2 mt-1.5">
        {previews.map((p) => (
          <button
            key={p.dir}
            type="button"
            onMouseEnter={() => setHoverDir(p.dir)}
            onMouseLeave={() => setHoverDir(null)}
            onClick={() => act((g) => chooseDirection(g, p.dir), sfx.coin)}
            className="rpg-btn py-2 px-2.5 text-left"
          >
            <div className="font-display font-black text-xs sm:text-sm">
              {p.dir > 0 ? '順時針 ↻' : '逆時針 ↺'} →「{p.tile.name}」
            </div>
            <div className="text-[11px] font-bold text-amber-950/90 leading-tight mt-0.5">
              {p.passStart
                ? `經起點 +${p.startBonus} · `
                : p.passesStart
                ? '未奪折返旗經起點無獎 · '
                : ''}
              {p.passesCheckpoint ? '奪北門折返旗 · ' : ''}
              {p.tile.type === 'territory'
                ? p.tile.owner == null
                  ? '無主空地（可佔領 +50）'
                  : p.tile.owner === 0
                  ? '己方要塞（收益 / 升級）'
                  : `敵方 Lv${p.tile.level || 1} 要塞（通行費 ${p.toll}）`
                : p.tile.type === 'quiz'
                ? '智能地域試煉'
                : p.tile.type === 'supply'
                ? '補給驛站 +120 抽卡'
                : '起點營地'}
            </div>
          </button>
        ))}
      </div>
    </div>
  ) : game.phase === 'occupy' ? (
    <div>
      <div className="flex items-center gap-1.5 font-display font-black text-sm sm:text-base">
        <ElementGem element={tile.element} size={18} />
        <span>無主領地「{tile.name}」：點選下方角色卡駐守拓荒（+50 點）</span>
      </div>
      <div className="flex gap-2 mt-2 flex-wrap">
        <button
          type="button"
          disabled={selCard?.type !== 'character'}
          className="rpg-btn px-5 py-1.5 text-sm font-display"
          onClick={() => act((g) => occupy(g, sel), sfx.win)}
        >
          {selCard?.type === 'character' ? `派「${selCard.name}」佔領築城` : '請先點選手牌中嘅角色卡'}
        </button>
        <button
          type="button"
          className="rpg-btn-wood px-4 py-1.5 text-xs sm:text-sm"
          onClick={() => act((g) => occupy(g, null), sfx.click)}
        >
          暫不佔領
        </button>
      </div>
    </div>
  ) : game.phase === 'own' ? (
    <div>
      <div className="flex items-center gap-1.5 font-display font-black text-sm sm:text-base">
        <ElementGem element={tile.element} size={18} />
        <span>
          己方領地「{tile.name}」· Lv{tile.level || 1} 要塞
        </span>
      </div>
      <div className="flex gap-2 mt-2 flex-wrap">
        <button
          type="button"
          className="rpg-btn px-4 py-1.5 text-xs sm:text-sm font-display"
          onClick={() => act((g) => ownTerritory(g, 'gain'), sfx.coin)}
        >
          徵收領地收益 +80
        </button>
        {(tile.level || 1) < 3 && (
          <button
            type="button"
            disabled={me.points < UPGRADE_COST[tile.level || 1]}
            className="rpg-btn px-4 py-1.5 text-xs sm:text-sm font-display"
            onClick={() => act((g) => ownTerritory(g, 'upgrade'), sfx.win)}
          >
            升級 Lv{(tile.level || 1) + 1} 要塞（{UPGRADE_COST[tile.level || 1]} 點）
          </button>
        )}
        <button
          type="button"
          disabled={selCard?.type !== 'character'}
          className="rpg-btn-wood px-3.5 py-1.5 text-xs sm:text-sm"
          onClick={() => act((g) => ownTerritory(g, 'swap', sel), sfx.click)}
        >
          {selCard?.type === 'character' ? `換「${selCard.name}」駐守` : '點角色卡可換守軍'}
        </button>
      </div>
    </div>
  ) : game.phase === 'enemy' ? (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <div className="flex items-center gap-1.5 font-display font-black text-sm sm:text-base text-red-900">
          <ElementGem element={tile.element} size={18} />
          <span>
            {game.players[tile.owner].name} 嘅 Lv{tile.level || 1} 要塞「{tile.name}」
          </span>
        </div>
        <span className="rounded-full bg-amber-950/15 border border-amber-800/30 px-2.5 py-0.5 text-xs font-black">
          通行費 <span className="font-num">{tollFor(game, tile)}</span> 點
        </span>
      </div>

      <p className="text-xs font-bold text-amber-950/85 mt-1">
        點選角色卡攻城，並可配搭 1 精靈＋1 輔助卡
        {spirit ? ` · 精靈：【${cardOf(game, spirit).name}】` : ''}
        {support ? ` · 輔助：【${cardOf(game, support).name}】` : ''}
      </p>

      {/* Live Tactical Siege Forecast Bar */}
      {siegeForecast && (
        <div
          className={`mt-1.5 rounded-xl px-2.5 py-1 text-xs font-bold border flex flex-wrap items-center justify-between gap-2 ${
            siegeForecast.winner === 'attacker'
              ? 'bg-emerald-950/10 border-emerald-700/50 text-emerald-950'
              : 'bg-rose-950/10 border-rose-700/50 text-rose-950'
          }`}
        >
          <span>
            戰力預判（未計敵暗牌）：己方 HP {siegeForecast.attackerStats.hp} / ATK {siegeForecast.attackerStats.atk}{' '}
            vs 守軍 HP {siegeForecast.defenderStats.hp} / ATK {siegeForecast.defenderStats.atk}
          </span>
          <span className="font-display font-black">
            {siegeForecast.winner === 'attacker' ? '正面優勢：有望破城！' : '城防堅固：建議加附身卡'}
          </span>
        </div>
      )}

      <div className="flex gap-2 mt-2 flex-wrap">
        <button
          type="button"
          disabled={selCard?.type !== 'character'}
          className="rpg-btn px-5 py-1.5 text-sm font-display"
          onClick={() =>
            act(
              (g) =>
                attackTerritory(g, sel, {
                  attackerSpiritUid: spirit,
                  attackerSupportUid: support,
                }),
              sfx.hit
            )
          }
        >
          {selCard?.type === 'character' ? `派「${selCard.name}」攻城決鬥！` : '點選手牌角色卡攻城'}
        </button>
        <button
          type="button"
          className="rpg-btn-wood px-4 py-1.5 text-xs sm:text-sm"
          onClick={() => act((g) => payToll(g), sfx.coin)}
        >
          繳付 {tollFor(game, tile)} 點免戰通行
        </button>
      </div>
    </div>
  ) : null;

  // Smart Soft-Clamped Camera: blends active pawn focus with island center so there are never huge empty sky voids!
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
  let camTransform = 'none';
  const camRef = { x: 0, y: 0, zoom: 1 };
  if (boardSize.w > 0 && boardSize.h > 0) {
    const scale = Math.min(boardSize.w / 1200, boardSize.h / 840);
    const offX = (boardSize.w - 1200 * scale) / 2;
    const offY = (boardSize.h - 840 * scale) / 2;
    let rawFx, rawFy;
    if (game.phase === 'direction' && previews.length) {
      const pts = [centerOf(me.pos), ...previews.map((pv) => centerOf(pv.pos))];
      rawFx = pts.reduce((a, c) => a + c.cx, 0) / pts.length;
      rawFy = pts.reduce((a, c) => a + c.cy, 0) / pts.length;
    } else {
      const c = centerOf(anim ? anim.pos : game.players[game.current].pos);
      rawFx = c.cx;
      rawFy = c.cy;
    }
    // Blend toward island heart (600, 440) on desktop so full island scenery stays lushly framed
    const blend = isMobile ? 0.86 : 0.68;
    const fx = rawFx * blend + 600 * (1 - blend);
    const fy = rawFy * blend + 435 * (1 - blend);

    const zoom =
      camMode === 'pano'
        ? 1
        : camMode === 'manual'
        ? manualCam.zoom
        : game.phase === 'direction'
        ? isMobile
          ? 1.38
          : 1.12
        : isMobile
        ? 1.88
        : 1.28;
    camRef.zoom = zoom;

    if (camMode === 'manual') {
      camRef.x = manualCam.x;
      camRef.y = manualCam.y;
    } else if (camMode === 'follow') {
      const rawX = boardSize.w / 2 - (offX + fx * scale) * zoom;
      const rawY = boardSize.h / 2 - (offY + fy * scale) * zoom;
      const centerX = (boardSize.w - boardSize.w * zoom) / 2;
      const centerY = (boardSize.h - boardSize.h * zoom) / 2;
      const islW = 1090 * scale * zoom;
      const islH = 775 * scale * zoom;
      const padX = isMobile ? 24 : 80;
      const padY = isMobile ? 16 : 20;
      const minX = Math.min(boardSize.w - padX - (offX + 1145 * scale) * zoom, centerX);
      const maxX = Math.max(padX - (offX + 55 * scale) * zoom, centerX);
      const minY = Math.min(boardSize.h - padY - (offY + 800 * scale) * zoom, centerY);
      const maxY = Math.max(padY - (offY + 28 * scale) * zoom, centerY);
      camRef.x =
        islW > boardSize.w
          ? Math.min(maxX, Math.max(minX, rawX))
          : Math.min(centerX + 95, Math.max(centerX - 95, rawX));
      camRef.y =
        islH > boardSize.h
          ? Math.min(maxY, Math.max(minY, rawY))
          : Math.min(centerY + 80, Math.max(centerY - 80, rawY));
    }
    camTransform = `translate(${camRef.x}px,${camRef.y}px) scale(${zoom})`;
  }

  const zoomBy = (d) => {
    const z = Math.min(2.4, Math.max(0.95, camRef.zoom + d));
    const cx = boardSize.w / 2;
    const cy = boardSize.h / 2;
    const k = z / camRef.zoom;
    setManualCam({ zoom: z, x: cx - (cx - camRef.x) * k, y: cy - (cy - camRef.y) * k });
    setCamMode('manual');
  };

  const rollerName = game.players[game.current]?.name || '領主';

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col text-[#3a200c]" style={SKY}>
      {/* Sculpted Bronze & Gold Top Crest Bar (zero raw OS emojis, fits 390px cleanly) */}
      <header className="rpg-wood h-[44px] shrink-0 flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3.5 rounded-none border-x-0 border-t-0 z-40">
        <div className="flex items-center gap-1.5 shrink-0">
          <img src="./world/crest_emblem.webp" alt="" className="w-6 h-6 object-contain" />
          <b className="hidden sm:inline font-display text-base text-amber-200 tracking-wide">傳說擂台</b>
        </div>

        <span className="rounded-full bg-black/35 border border-amber-400/50 px-2 py-0.5 font-num font-black text-xs text-amber-200 whitespace-nowrap">
          {Math.min(game.round, game.totalRounds)}/{game.totalRounds}
          <span className="hidden sm:inline font-sans ml-0.5">回合</span>
        </span>

        {/* Elemental Dominance Cycle Medallion Strip */}
        <div
          className="hidden md:inline-flex items-center gap-1 rounded-full bg-black/30 border border-amber-400/35 px-2.5 py-0.5 text-[11px] font-black text-amber-200"
          title="屬性相剋：火克森、森克風、風克水、水克火（傷害 ×1.2）"
        >
          <ElementGem element="fire" size={14} />
          <span>&gt;</span>
          <ElementGem element="forest" size={14} />
          <span>&gt;</span>
          <ElementGem element="wind" size={14} />
          <span>&gt;</span>
          <ElementGem element="water" size={14} />
          <span>&gt;</span>
          <ElementGem element="fire" size={14} />
        </div>

        {isFinalFever(game) && (
          <span className="fever-badge text-[11px] sm:text-xs font-display font-black rounded-full px-2.5 py-0.5 whitespace-nowrap border border-amber-200/70">
            終盤決戰 ×1.5{game.feverEvent ? ` · ${FEVER_EVENTS[game.feverEvent].name}` : ''}
          </span>
        )}

        {/* Unified Brass Control Cluster */}
        <div className="ml-auto flex items-center gap-1 text-xs shrink-0">
          <button
            type="button"
            className="rpg-btn-wood px-1.5 sm:px-2.5 py-1 font-num"
            aria-label="切換節奏速度"
            title="切換演出速度"
            onClick={() => setSpeed((speed % 3) + 1)}
          >
            {speed}×<span className="hidden sm:inline font-sans ml-0.5">{['電影', '標準', '疾速'][speed - 1]}</span>
          </button>
          <button
            type="button"
            className="rpg-btn-wood px-1.5 sm:px-2.5 py-1 inline-flex items-center gap-1"
            aria-label="切換追蹤或全景鏡頭"
            title="切換追蹤／全景鏡頭"
            onClick={() => setCamMode(camMode === 'follow' ? 'pano' : 'follow')}
          >
            <HudIcon kind={camMode === 'follow' ? 'map' : 'cam'} size={13} />
            <span className="hidden sm:inline">{camMode === 'follow' ? '全景' : '追蹤'}</span>
          </button>
          <button
            type="button"
            className="rpg-btn-wood px-1.5 sm:px-2 py-1 font-num"
            aria-label="放大棋盤"
            onClick={() => zoomBy(0.2)}
          >
            ＋
          </button>
          <button
            type="button"
            className="rpg-btn-wood px-1.5 sm:px-2 py-1 font-num"
            aria-label="縮小棋盤"
            onClick={() => zoomBy(-0.2)}
          >
            －
          </button>
          <button
            type="button"
            className={`rpg-btn-wood px-1.5 sm:px-2 py-1 inline-flex items-center gap-1 ${bgmOn ? '' : 'opacity-55'}`}
            aria-label="背景音樂開關"
            title="背景音樂開關"
            onClick={() => {
              const v = !bgmOn;
              setBgmOn(v);
              setBgmEnabled(v);
            }}
          >
            <HudIcon kind="music" size={13} />
            <span className="hidden lg:inline">音樂</span>
          </button>
          <button
            type="button"
            className={`rpg-btn-wood px-1.5 sm:px-2 py-1 ${mutedUi ? 'opacity-55' : ''}`}
            aria-label={mutedUi ? '取消靜音' : '靜音'}
            title="音效開關"
            onClick={() => {
              const m = !mutedUi;
              setMutedUi(m);
              setMuted(m);
            }}
          >
            <HudIcon kind={mutedUi ? 'mute' : 'sound'} size={13} />
          </button>
          <button
            type="button"
            className="rpg-btn-wood px-1.5 sm:px-2.5 py-1 inline-flex items-center gap-1"
            aria-label="戰報紀錄"
            onClick={() => setLogOpen(!logOpen)}
          >
            <HudIcon kind="scroll" size={13} />
            <span className="hidden md:inline">戰報</span>
          </button>
          <button
            type="button"
            className="rpg-btn-wood px-1.5 sm:px-2.5 py-1 inline-flex items-center gap-1"
            aria-label="戰典規則"
            onClick={() => setRules(true)}
          >
            <HudIcon kind="book" size={13} />
            <span className="hidden md:inline">規則</span>
          </button>
          <button
            type="button"
            className="rpg-btn-wood px-1.5 sm:px-2.5 py-1 inline-flex items-center gap-1"
            aria-label="返回主頁大廳"
            onClick={() => setScreen('lobby')}
          >
            <HudIcon kind="home" size={13} />
            <span className="hidden md:inline">大廳</span>
          </button>
        </div>
      </header>

      {/* Mobile 2x2 Compact Corner Medallions */}
      <div className="lg:hidden grid grid-cols-2 gap-1.5 p-1.5 shrink-0 z-20">
        {game.players.map((p, i) => (
          <PlayerHud key={i} game={game} i={i} />
        ))}
      </div>

      <main className="relative flex-1 min-h-0">
        {/* Heraldic Action Scroll Banner */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 rpg-parchment rounded-full px-4 py-1 text-xs sm:text-sm font-display font-black max-w-[92%] truncate pointer-events-none">
          {aiBubble ||
            (myTurn && game.phase === 'item' && selCard?.type !== 'item' && !anim
              ? '你嘅回合：點擊右下黃金骰座擲骰，或點選下方道具卡'
              : game.log[game.log.length - 1])}
        </div>

        {/* Desktop 4-Corner Sculpted Medallion HUDs */}
        <PlayerHud game={game} i={0} className="hidden lg:flex absolute top-2.5 left-3 z-20 w-[236px]" />
        <PlayerHud game={game} i={1} className="hidden lg:flex absolute top-2.5 right-3 z-20 w-[236px]" />
        <PlayerHud game={game} i={2} className="hidden lg:flex absolute bottom-3 left-3 z-20 w-[236px]" />
        <PlayerHud game={game} i={3} className="hidden lg:flex absolute bottom-3 right-3 z-20 w-[236px]" />

        {/* Interactive 2.5D Hand-Painted Island Viewport */}
        <div
          ref={boardRef}
          className="absolute left-0 right-0 top-[34px] bottom-[198px] lg:top-[16px] lg:bottom-[132px] overflow-hidden"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            dragRef.current = { x: e.clientX, y: e.clientY, base: { ...camRef } };
            draggedRef.current = false;
          }}
          onPointerMove={(e) => {
            const d = dragRef.current;
            if (!d) return;
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            if (Math.abs(dx) + Math.abs(dy) > 6) {
              draggedRef.current = true;
              setDragging(true);
              setCamMode('manual');
              const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
              setManualCam({
                zoom: d.base.zoom,
                x: clamp(d.base.x + dx, -boardSize.w * d.base.zoom + 120, boardSize.w - 120),
                y: clamp(d.base.y + dy, -boardSize.h * d.base.zoom + 120, boardSize.h - 120),
              });
            }
          }}
          onPointerUp={() => {
            dragRef.current = null;
            setDragging(false);
          }}
          onPointerCancel={() => {
            dragRef.current = null;
            setDragging(false);
          }}
          onLostPointerCapture={() => {
            dragRef.current = null;
            setDragging(false);
          }}
          onClickCapture={(e) => {
            if (draggedRef.current) {
              e.preventDefault();
              e.stopPropagation();
              draggedRef.current = false;
            }
          }}
        >
          <div
            className={`camera-layer absolute inset-0 ${dragging ? 'dragging' : ''}`}
            style={{ transform: camTransform, transformOrigin: '0 0' }}
          >
            <IsoBoard
              game={game}
              previews={previews}
              highlightDir={hoverDir}
              displayPos={displayPos}
              hopPi={anim?.pi}
              popups={popups}
              onPreview={(p) => act((g) => chooseDirection(g, p.dir), sfx.coin)}
            />
          </div>
        </div>

        {/* Center-Stage Flying 3D Ivory-and-Gold Dice Toss Overlay (leaps over the island on every player or AI roll!) */}
        {rolling && (
          <div className="pointer-events-none absolute inset-x-0 top-[28%] lg:top-[30%] z-30 flex flex-col items-center">
            <div className="stage-dice-throw flex flex-col items-center">
              <div className="p-4 rounded-full bg-amber-400/20 backdrop-blur-[1px] shadow-[0_18px_36px_rgba(0,0,0,0.45)]">
                <Dice3D value={game.lastRoll || 1} rolling={true} size="lg" />
              </div>
              <span className="mt-2 rounded-full rpg-wood border-amber-300 px-4 py-1 text-xs sm:text-sm font-display font-black text-amber-200 shadow-lg">
                {rollerName} 擲骰中…
              </span>
            </div>
          </div>
        )}

        {/* Ornate Golden Dice Pedestal (modeled after the sculpted bottom-right medallion in the approved concept art) */}
        <div className="absolute z-30 right-2.5 lg:right-6 max-lg:top-9 lg:bottom-[104px] flex flex-col items-center">
          <button
            type="button"
            disabled={!myTurn || game.phase !== 'item' || !!anim || rolling}
            onClick={doRoll}
            aria-label="擲骰行軍"
            className={`relative w-[86px] h-[86px] lg:w-[108px] lg:h-[108px] rounded-full p-[4px] bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-[0_10px_25px_rgba(0,0,0,0.55)] transition-transform active:scale-95 ${
              myTurn && game.phase === 'item' && !anim ? 'gold-pulse cursor-pointer hover:scale-105' : 'opacity-85'
            }`}
          >
            <div className="w-full h-full rounded-full rpg-wood grid place-items-center border-2 border-amber-300/80">
              <Dice3D
                value={game.lastRoll || 1}
                rolling={rolling}
                steps={game.phase === 'direction' ? game.pendingSteps : null}
              />
            </div>
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-b from-amber-200 to-amber-500 border border-amber-950 px-2.5 py-0.5 text-[11px] font-display font-black text-amber-950 shadow-md">
              {myTurn && game.phase === 'item'
                ? '點擊擲骰'
                : game.lastRoll
                ? `${game.lastRoll} 點`
                : '骰座'}
            </span>
          </button>
        </div>

        {/* Situational Parchment Command Ribbon (positioned cleanly above hand cards & label) */}
        {needChoice && actionPanel && (
          <div className="absolute z-30 left-1/2 -translate-x-1/2 bottom-[204px] lg:bottom-[224px] w-[min(650px,94vw)] rpg-parchment rounded-2xl px-3.5 py-2.5 max-h-[34dvh] overflow-y-auto thin-scroll">
            {actionPanel}
          </div>
        )}

        {/* Fanned Collectible TCG Hand */}
        <div className="absolute z-20 bottom-0 left-1/2 -translate-x-1/2 w-full lg:w-auto max-w-full">
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#241306]/80 border border-amber-400/50 px-3 py-0.5 text-[11px] font-black text-amber-100 shadow">
              <HudIcon kind="card" size={12} />
              <span>
                手牌 <span className="font-num">{me.hand.length}/6</span> · 牌庫{' '}
                <span className="font-num">{me.deck.length}</span>
              </span>
            </span>
          </div>
          <div className="flex lg:justify-center gap-2 lg:gap-0 overflow-x-auto lg:overflow-visible thin-scroll px-3 lg:px-2 pb-2 pt-1 lg:pt-7 lg:-mt-5">
            {handCards.map(({ uid, card }, idx) => {
              const mid = (handCards.length - 1) / 2;
              const rot = (idx - mid) * 2.6;
              const lift = Math.abs(idx - mid) * 3.2;
              return (
                <div
                  key={uid}
                  className="fan-card shrink-0 lg:-ml-1.5 first:lg:ml-0"
                  style={{ '--fan-rot': `${rot}deg`, '--fan-lift': `${lift}px` }}
                >
                  <div className="w-[105px] h-[152px] lg:w-[120px] lg:h-[174px] relative">
                    <div className="absolute top-0 left-0 origin-top-left scale-[0.73] lg:scale-[0.83]">
                      <LegendCard
                        card={card}
                        size="sm"
                        onPreview={setPreview}
                        selected={sel === uid || spirit === uid || support === uid}
                        onClick={() => {
                          sfx.click();
                          if (card.type === 'spirit') setSpirit(spirit === uid ? null : uid);
                          else if (card.type === 'support') setSupport(support === uid ? null : uid);
                          else setSel(sel === uid ? null : uid);
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Battle Chronicle Drawer */}
        {logOpen && (
          <div className="absolute z-40 top-0 right-0 h-full w-[min(350px,88vw)] rpg-parchment rounded-l-3xl p-3.5 flex flex-col">
            <div className="flex items-center gap-1.5 border-b border-amber-800/30 pb-2">
              <HudIcon kind="scroll" size={16} />
              <b className="font-display text-base">戰場編年史</b>
              <button
                type="button"
                className="rpg-btn-wood ml-auto px-2.5 py-0.5 text-xs"
                onClick={() => setLogOpen(false)}
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto thin-scroll text-xs font-bold space-y-1.5 mt-2.5 pr-1">
              {[...game.log].reverse().map((l, i) => (
                <div key={i} className="bg-white/65 border border-amber-900/15 rounded-xl px-2.5 py-1.5">
                  {l}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {game.phase === 'quiz' && myTurn && !anim && (
        <Quiz onDone={(ok) => act((g) => resolveQuiz(g, ok), ok ? sfx.win : sfx.hit)} />
      )}
      {showCombat && game.lastCombat && (
        <CombatModal
          key={game.lastCombat.id}
          game={game}
          onClose={() => {
            setShowCombat(false);
            if (game.phase === 'combatDone') act((g) => finishCombat(g));
          }}
        />
      )}
      {rules && <RulesModal onClose={() => setRules(false)} />}
      {compendium && <CompendiumModal onClose={() => setCompendium(false)} onPreview={setPreview} />}
      {preview && <CardPreview card={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}

function CardPreview({ card, onClose }) {
  const el = card.element ? ELEMENTS[card.element] : null;
  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-[2px] grid place-items-center z-[60] p-3"
      onClick={onClose}
    >
      <div
        className="rpg-parchment rounded-3xl p-5 flex flex-col sm:flex-row gap-5 items-center sm:items-start max-w-[94vw] max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <LegendCard card={card} size="lg" />
        <div className="w-[236px] text-sm font-bold space-y-2">
          <div className="flex items-center gap-2">
            {el && <ElementGem element={card.element} size={24} />}
            <h3 className="font-display font-black text-2xl text-[#3b1702]">{card.name}</h3>
          </div>
          <div className="flex items-center gap-2 text-xs font-black text-amber-900">
            <span>
              {card.type === 'character'
                ? '角色卡'
                : card.type === 'spirit'
                ? '精靈卡'
                : card.type === 'item'
                ? '道具卡'
                : '輔助卡'}
            </span>
            <span>·</span>
            {card.type === 'spirit' ? (
              <span className="font-num">LV{card.level || 1}</span>
            ) : (
              <StarRow count={card.stars || 1} size={13} />
            )}
          </div>
          {card.type === 'character' ? (
            <>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-amber-950/10 border border-amber-900/20 p-2.5 font-num text-sm font-black">
                <span className="inline-flex items-center gap-1.5 text-rose-900">
                  <StatIcon kind="hp" size={14} /> HP {card.hp}
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-950">
                  <StatIcon kind="atk" size={14} /> ATK {card.atk}
                </span>
                <span className="inline-flex items-center gap-1.5 text-blue-950">
                  <StatIcon kind="def" size={14} /> DEF {card.def}
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-900">
                  <StatIcon kind="spd" size={14} /> SPD {card.spd}
                </span>
              </div>
              {card.passive && (
                <div className="rounded-xl bg-amber-400/25 border border-amber-700/45 px-3 py-2 text-xs leading-relaxed">
                  <div className="font-display font-black text-amber-950 flex items-center gap-1">
                    <StatIcon kind="bolt" size={13} />
                    招牌絕技【{card.passive.name}】
                  </div>
                  <p className="mt-0.5 text-[#3a200c]">{card.passive.fullDesc || card.passive.desc}</p>
                </div>
              )}
            </>
          ) : (
            <p className="rounded-xl bg-amber-950/10 border border-amber-900/20 p-3 leading-relaxed">
              {card.effect}
            </p>
          )}
          <button type="button" className="mt-2 w-full py-2 rounded-xl rpg-btn font-display" onClick={onClose}>
            收回卡牌
          </button>
        </div>
      </div>
    </div>
  );
}
