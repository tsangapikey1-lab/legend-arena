import React, { useEffect, useState } from 'react';
import { cardOf } from '../engine/arena.js';
import { sfx } from '../engine/sfx.js';
import LegendCard, { CardBack } from './LegendCard.jsx';
import { ElementGem, StatIcon } from './Icons.jsx';

const SLASH_COLOR = {
  fire: { main: '#fb923c', core: '#fef08a', glow: '#dc2626' },
  water: { main: '#38bdf8', core: '#e0f2fe', glow: '#1d4ed8' },
  wind: { main: '#fde047', core: '#fffbeb', glow: '#ca8a04' },
  forest: { main: '#4ade80', core: '#dcfce7', glow: '#15803d' },
};

function SlashBurst({ element = 'fire' }) {
  const c = SLASH_COLOR[element] || SLASH_COLOR.fire;
  return (
    <svg
      viewBox="0 0 160 160"
      className="combat-slash absolute inset-0 w-full h-full z-30"
      aria-hidden="true"
    >
      <defs>
        <filter id="slashGlow">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter="url(#slashGlow)">
        <path
          d="M18 134 C54 88, 96 52, 146 18 C112 58, 74 96, 26 144 Z"
          fill={c.main}
          stroke={c.glow}
          strokeWidth="2"
        />
        <path d="M28 132 C64 90, 98 56, 138 26" fill="none" stroke={c.core} strokeWidth="5" strokeLinecap="round" />
        <circle cx="84" cy="80" r="14" fill={c.core} opacity="0.7" />
      </g>
    </svg>
  );
}

function HpGauge({ hp, maxHp, color, side }) {
  const pct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
  const [trail, setTrail] = useState(pct);

  useEffect(() => {
    const t = setTimeout(() => setTrail(pct), 280);
    return () => clearTimeout(t);
  }, [pct]);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs font-black text-amber-100 mb-0.5 px-0.5 drop-shadow">
        <span className="inline-flex items-center gap-1">
          <StatIcon kind="hp" size={13} />
          {side === 'attacker' ? '攻城方' : '守城方'}
        </span>
        <span className="font-num text-sm text-amber-200">
          {Math.max(0, hp)} <span className="text-[11px] opacity-75">/ {maxHp}</span>
        </span>
      </div>
      <div className="relative h-3.5 rounded-full bg-stone-950/85 border border-amber-400/70 overflow-hidden shadow-inner">
        {/* Delayed white-hot damage trail */}
        <div
          className="absolute inset-y-0 left-0 bg-amber-200/90 transition-all duration-500 ease-out"
          style={{ width: `${trail}%` }}
        />
        {/* Instant primary HP fill */}
        <div
          className="relative h-full transition-all duration-200 ease-out"
          style={{
            width: `${pct}%`,
            background:
              color === 'blue'
                ? 'linear-gradient(90deg, #1d4ed8, #38bdf8)'
                : 'linear-gradient(90deg, #b91c1c, #f43f5e)',
          }}
        />
      </div>
    </div>
  );
}

function RelicSlot({ card, label }) {
  if (!card) {
    return (
      <div className="rounded-lg bg-black/45 border border-amber-200/25 px-2 py-1 text-[10.5px] font-bold text-amber-100/60">
        {label}：未裝備
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-[#2b1606]/90 border border-amber-300/75 px-2 py-1 shadow">
      <img src={card.img} alt={card.name} className="w-6 h-6 rounded object-cover border border-amber-400/60" />
      <div className="leading-tight">
        <div className="text-[10.5px] font-display font-black text-amber-200">{card.name}</div>
        <div className="text-[9.5px] font-bold text-amber-100/80 truncate max-w-[115px]">{card.effect}</div>
      </div>
    </div>
  );
}

export default function CombatModal({ game, onClose }) {
  const c = game.lastCombat;
  const atk = cardOf(game, c.attackerUid);
  const def = cardOf(game, c.defenderUid);
  const atkSp = c.attackerSpiritUid ? cardOf(game, c.attackerSpiritUid) : null;
  const defSp = c.defenderSpiritUid ? cardOf(game, c.defenderSpiritUid) : null;
  const atkSu = c.attackerSupportUid ? cardOf(game, c.attackerSupportUid) : null;
  const defSu = c.defenderSupportUid ? cardOf(game, c.defenderSupportUid) : null;
  const attackerPlayer = game.players[c.attackerPi];
  const defenderPlayer = game.players[c.defenderPi];

  const [step, setStep] = useState(0);
  const [flipping, setFlipping] = useState(true);

  useEffect(() => {
    setStep(0);
    setFlipping(true);
    const t = setTimeout(() => {
      setFlipping(false);
      sfx.flip();
    }, 1150);
    return () => clearTimeout(t);
  }, [c.id]);

  useEffect(() => {
    if (flipping || step >= c.log.length) return;
    const t = setTimeout(() => {
      const hit = c.log[step];
      setStep((s) => s + 1);
      if (hit?.mult > 1 || hit?.passives?.length) sfx.crit?.() || sfx.hit();
      else sfx.hit();
    }, 950);
    return () => clearTimeout(t);
  }, [step, c.id, c.log.length, flipping]);

  useEffect(() => {
    if (!flipping && step >= c.log.length) {
      if (
        (c.winner === 'attacker' && c.attackerPi === 0) ||
        (c.winner === 'defender' && c.defenderPi === 0)
      ) {
        sfx.win();
      }
    }
  }, [flipping, step, c.log.length, c.winner, c.attackerPi, c.defenderPi]);

  const cur = c.log[Math.max(0, step - 1)] || {
    attackerHp: c.attackerStats.hp,
    defenderHp: c.defenderStats.hp,
  };
  const lastHit = step > 0 ? c.log[step - 1] : null;
  const done = !flipping && step >= c.log.length;
  const mistSide =
    atkSu?.id === 'a_mist_candle' ? '守方' : defSu?.id === 'a_mist_candle' ? '攻方' : null;

  const renderFighter = (side, player, card, stats, hp, spCard, suCard) => {
    const isAtk = side === 'attacker';
    const lunging = lastHit?.side === side ? (isAtk ? 'combat-lunge-r' : 'combat-lunge-l') : '';
    const struck = lastHit && lastHit.side !== side;
    const strikeElement = isAtk ? def.element : atk.element;

    return (
      <div className={`flex flex-col items-center min-w-0 ${lunging}`}>
        {/* Player Banner */}
        <div className="flex items-center gap-1.5 rounded-full bg-[#2b1606]/90 border border-amber-400/75 px-2.5 py-0.5 mb-1.5 shadow">
          <img
            src={`./world/avatar_p${isAtk ? c.attackerPi : c.defenderPi}.webp`}
            alt={player.name}
            className="w-5 h-5 rounded-full object-cover border border-amber-300"
          />
          <span className="text-xs font-display font-black text-amber-100 truncate max-w-[110px]">
            {player.name}
          </span>
        </div>

        {/* Card Pedestal with Elemental Slash Overlay */}
        <div className={`relative ${struck ? 'combat-hitflash' : ''}`}>
          <LegendCard card={card} size="sm" />
          {struck && <SlashBurst key={step} element={strikeElement} />}
        </div>

        {/* Delayed Drain HP Gauge */}
        <div className="w-full max-w-[168px] mt-2">
          <HpGauge hp={hp} maxHp={stats.maxHp} color={isAtk ? 'blue' : 'red'} side={side} />
        </div>

        {/* Effective Combat Stats Strip */}
        <div className="flex items-center gap-2 mt-1 rounded-full bg-black/55 border border-amber-300/35 px-2.5 py-0.5 text-[10.5px] font-num font-black text-amber-100">
          <span>ATK {stats.atk}</span>
          <span>DEF {stats.def}</span>
          <span>SPD {stats.spd}</span>
        </div>

        {/* Equipped Spirit & Support Relics */}
        <div className="w-full max-w-[168px] grid grid-cols-1 gap-1 mt-1.5">
          <RelicSlot card={spCard} label="精靈" />
          <RelicSlot card={suCard} label="輔助" />
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-[2px] grid place-items-center z-50 p-2 sm:p-4">
      <div
        key={step}
        className={`relative rounded-3xl overflow-hidden border-[3px] border-[#e4b44c] shadow-[0_20px_55px_rgba(0,0,0,0.85)] w-[690px] max-w-[97vw] max-h-[94vh] flex flex-col ${
          lastHit ? 'combat-shake' : ''
        }`}
        style={{
          backgroundImage: "url('./world/battle_stage.webp')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Warm Atmospheric Arena Vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, rgba(20,10,3,0.18) 0%, rgba(18,9,3,0.74) 85%)',
          }}
        />

        <div className="relative z-10 p-3 sm:p-5 overflow-y-auto thin-scroll">
          {/* Ornate Arena Header Plaque */}
          <div className="mx-auto w-fit rpg-wood rounded-full px-5 py-1.5 flex items-center gap-2 border-amber-300">
            <ElementGem element={game.tiles[c.tileIndex].element} size={20} />
            <h3 className="font-display font-black text-base sm:text-xl text-amber-200 tracking-wide">
              天空擂台決鬥 · Lv{c.tileLevel || 1} 要塞「{game.tiles[c.tileIndex].name}」
            </h3>
          </div>

          {flipping ? (
            <div className="text-center py-7">
              <div className="font-display font-black text-2xl text-amber-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] mb-4">
                雙方暗蓋底牌同時揭曉！
              </div>
              <div className="flex justify-center items-center gap-8 sm:gap-14">
                <div className="combat-flip flex flex-col items-center gap-2">
                  <CardBack size="sm" label={`${attackerPlayer.name} 底牌`} />
                </div>
                <span className="font-num font-black text-3xl text-amber-300 drop-shadow">VS</span>
                <div className="combat-flip flex flex-col items-center gap-2">
                  <CardBack size="sm" label={`${defenderPlayer.name} 底牌`} />
                </div>
              </div>
              <p className="font-bold text-sm text-amber-100/90 mt-4 drop-shadow">
                精靈附身與戰術輔助卡即將發動…
              </p>
              <button
                type="button"
                onClick={() => {
                  setFlipping(false);
                  setStep(c.log.length);
                }}
                className="mt-4 rpg-btn-wood px-5 py-1.5 text-xs"
              >
                跳過決鬥演出
              </button>
            </div>
          ) : (
            <>
              {/* Active Battlefield Modifier Ribbons */}
              <div className="flex flex-wrap justify-center gap-1.5 my-2.5 text-[11px] font-black">
                {c.firstSide === 'defender' && (
                  <span className="rounded-full bg-sky-950/90 border border-sky-300 text-sky-100 px-2.5 py-0.5">
                    閃電突襲：守方反客先攻
                  </span>
                )}
                {c.attackerStats.terrain && (
                  <span className="rounded-full bg-emerald-950/90 border border-emerald-300 text-emerald-100 px-2.5 py-0.5">
                    攻方地形共鳴 (+15 HP / +10 ATK)
                  </span>
                )}
                {c.defenderStats.terrain && (
                  <span className="rounded-full bg-emerald-950/90 border border-emerald-300 text-emerald-100 px-2.5 py-0.5">
                    守方地形共鳴 (+15 HP / +10 ATK)
                  </span>
                )}
                {(c.tileLevel || 1) >= 2 && (
                  <span className="rounded-full bg-amber-950/90 border border-amber-300 text-amber-100 px-2.5 py-0.5">
                    Lv{c.tileLevel} 要塞城防加成
                  </span>
                )}
                {mistSide && (
                  <span className="rounded-full bg-purple-950/90 border border-purple-300 text-purple-100 px-2.5 py-0.5">
                    迷霧蠟燭：{mistSide}攻擊力降至 60%
                  </span>
                )}
                {(c.attackerStats.stagDebuff || c.defenderStats.stagDebuff) && (
                  <span className="rounded-full bg-lime-950/90 border border-lime-300 text-lime-100 px-2.5 py-0.5">
                    霸角震懾：防禦力 -40%
                  </span>
                )}
              </div>

              {/* Arena Duel Stage: Left Attacker — Center Clash — Right Defender */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 mt-1">
                {renderFighter('attacker', attackerPlayer, atk, c.attackerStats, cur.attackerHp, atkSp, atkSu)}

                <div className="flex flex-col items-center justify-center min-w-[76px] sm:min-w-[110px] text-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full rpg-wood border-2 border-amber-300 grid place-items-center shadow-lg">
                    <span className="font-num font-black text-lg sm:text-xl text-amber-300">VS</span>
                  </div>
                  {lastHit && (
                    <div className="mt-2">
                      <div
                        className={`combat-dmg ${
                          lastHit.mult > 1 || lastHit.passives?.length
                            ? 'text-3xl sm:text-4xl text-amber-300'
                            : 'text-2xl sm:text-3xl text-rose-400'
                        }`}
                      >
                        -{lastHit.damage}
                      </div>
                      {lastHit.mult > 1 && (
                        <div className="rounded-full bg-red-700/95 border border-amber-300 px-2 py-0.5 text-[10px] font-black text-amber-100 mt-0.5 shadow">
                          屬性相剋 ×{lastHit.mult}
                        </div>
                      )}
                      {lastHit.passives?.map((pn, i) => (
                        <div
                          key={i}
                          className="rounded-full bg-amber-500 border border-amber-950 px-2 py-0.5 text-[10px] font-black text-amber-950 mt-0.5 shadow"
                        >
                          {pn}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {renderFighter('defender', defenderPlayer, def, c.defenderStats, cur.defenderHp, defSp, defSu)}
              </div>

              {/* Compact Battle Chronicle Bar */}
              <div className="h-[68px] overflow-y-auto thin-scroll rounded-xl bg-black/65 border border-amber-400/40 px-3 py-1.5 mt-3 text-xs font-bold text-amber-100/95 space-y-0.5">
                {c.log.slice(0, step).map((l, i) => (
                  <div key={i} className={i === step - 1 ? 'text-amber-300 font-black' : 'opacity-80'}>
                    第 {l.round} 擊 · {l.side === 'attacker' ? attackerPlayer.name : defenderPlayer.name} 揮出{' '}
                    <span className="font-num">{l.damage}</span> 點傷害
                    {l.mult > 1 ? `（屬性相剋 ×${l.mult}）` : ''}
                    {l.speedBonus ? `（疾速追擊 +${l.speedBonus}）` : ''}
                    {l.passives?.length ? ` · ${l.passives.join(' ')}` : ''}
                  </div>
                ))}
              </div>

              {/* Victory Seal or Skip Action */}
              {done ? (
                <div className="victory-seal text-center mt-3">
                  <div className="inline-flex items-center gap-2.5 rounded-2xl rpg-parchment px-5 py-2 border-2 border-amber-500 shadow-xl">
                    <img src="./world/crest_emblem.webp" alt="" className="w-9 h-9 object-contain" />
                    <div className="text-left">
                      <div className="font-display font-black text-xl sm:text-2xl text-[#3b1702]">
                        {c.winner === 'attacker' ? '攻城大捷 · 奪取領地！' : '固若金湯 · 守城成功！'}
                      </div>
                      <div className="text-xs font-bold text-amber-900">
                        {c.winner === 'attacker'
                          ? `${attackerPlayer.name} 攻破要塞並插上領主戰旗！`
                          : `${defenderPlayer.name} 擊退來犯並徵收通行費 ${c.toll} 點！`}
                      </div>
                    </div>
                  </div>
                  <div>
                    <button type="button" onClick={onClose} className="mt-3 px-8 py-2.5 text-base rpg-btn">
                      凱旋繼續
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep(c.log.length)}
                  className="mt-2.5 w-full py-1.5 rounded-xl rpg-btn-wood text-xs"
                >
                  快進結算
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
