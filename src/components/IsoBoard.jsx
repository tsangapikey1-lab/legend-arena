import React, { useState } from 'react';
import { ELEMENTS } from '../data/cards.js';
import { cardOf, tollFor } from '../engine/arena.js';
import { CHECKPOINT_INDEX } from '../data/board.js';

// v1.0.0 Hand-Painted Sculpted Stone Block Board: 20 big isometric blocks on 6x6 diamond ring.
export const TILE_W = 166, TILE_H = 83, ORIGIN_X = 600, ORIGIN_Y = 158;
// Calibrated sprite anchor for 240x186 normalized tile WebPs (top-diamond center at 120,66 -> scaled to 178x138):
const SPRITE_W = 178, SPRITE_H = 138, SPRITE_AX = 89.18, SPRITE_AY = 49.05;

export const rcOf = (i) => {
  if (i <= 5) return [5, 5 - i];   // Tile 0 South Gate -> West Corner
  if (i <= 9) return [10 - i, 0];  // West -> North
  if (i <= 15) return [0, i - 10]; // Tile 10 North Checkpoint -> East
  return [i - 15, 5];              // East -> South
};

export const centerOf = (i) => {
  const [r, c] = rcOf(i);
  return { cx: ORIGIN_X + (c - r) * (TILE_W / 2), cy: ORIGIN_Y + (c + r) * (TILE_H / 2), r, c };
};

const dia = (cx, cy, w, h) => `${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}`;
const TOWER_SIZE = { 1: [76, 104], 2: [94, 98], 3: [96, 134] };

function Tower({ cx, cy, color, guardian, level = 1 }) {
  const [w, h] = TOWER_SIZE[level] || TOWER_SIZE[1];
  const tx = cx - 18, baseY = cy + 6, topY = baseY - h;
  const maxHp = guardian ? guardian.card.hp + (level >= 2 ? 20 : 0) + (level >= 3 ? 20 : 0) : 0;

  return (
    <g pointerEvents="none">
      {level === 3 && <ellipse cx={tx} cy={cy + 10} rx="50" ry="13" fill="#fbbf24" opacity="0.45" />}
      <ellipse cx={tx} cy={baseY - 2} rx={w * 0.38} ry="10" fill="rgba(25,12,3,0.42)" />
      <image href={`./world/tower_lv${level}.webp`} x={tx - w / 2} y={topY} width={w} height={h} />
      {/* Swallowtail Heraldic Pennant */}
      <line x1={tx} y1={topY + 7} x2={tx} y2={topY - 22} stroke="#451a03" strokeWidth="3" strokeLinecap="round" />
      <circle cx={tx} cy={topY - 23} r="2.6" fill="#fde047" stroke="#78350f" strokeWidth="0.9" />
      <polygon
        points={`${tx},${topY - 21} ${tx + 28},${topY - 17} ${tx + 21},${topY - 13} ${tx + 28},${topY - 9} ${tx},${topY - 5}`}
        fill={color}
        stroke="#fff8e6"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <text
        x={tx + 31}
        y={topY - 9}
        fontSize="11.5"
        fontWeight="900"
        fill="#fef08a"
        stroke="#3b1702"
        strokeWidth="2.8"
        paintOrder="stroke"
        style={{ fontFamily: 'Cinzel, serif' }}
      >
        Lv{level}
      </text>

      {/* Guardian Gilded Medallion & Sculpted Ruby HP Plaque */}
      {guardian && (
        <g>
          <clipPath id={`gclip-${guardian.uid}`}>
            <circle cx={cx + 42} cy={cy - 34} r="16.5" />
          </clipPath>
          <circle cx={cx + 42} cy={cy - 34} r="19.5" fill="url(#goldRim)" stroke="#451a03" strokeWidth="1.8" />
          <image
            href={guardian.card.img}
            x={cx + 25.5}
            y={cy - 50.5}
            width="33"
            height="33"
            clipPath={`url(#gclip-${guardian.uid})`}
            preserveAspectRatio="xMidYMid slice"
          />
          <rect x={cx + 19} y={cy - 16} width="46" height="16.5" rx="8" fill="#2b1606" stroke="#f5c542" strokeWidth="1.3" />
          <path
            d={`M${cx + 28} ${cy - 4.2}s-4.4-2.9-4.4-6.1a2.5 2.5 0 0 1 4.4-1.5 2.5 2.5 0 0 1 4.4 1.5c0 3.2-4.4 6.1-4.4 6.1z`}
            fill="#f43f5e"
          />
          <text
            x={cx + 46}
            y={cy - 4}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="900"
            fill="#fff8e6"
            style={{ fontFamily: 'Cinzel, serif' }}
          >
            {maxHp}
          </text>
        </g>
      )}
    </g>
  );
}

export default function IsoBoard({ game, previews = [], highlightDir = null, onPreview, displayPos, hopPi, popups = [] }) {
  const [hover, setHover] = useState(null);
  const positions = game.players.map((p, i) => displayPos?.[i] ?? p.pos);

  // AAA Isometric Castle X-Ray Cutaway: fade spires when any pawn, preview, or hover is behind the castle (tiles 8..12)
  const backHiddenTiles = new Set([9, 10, 11]);
  const castleSeeThrough =
    positions.some((pos) => backHiddenTiles.has(pos)) ||
    previews.some((p) => backHiddenTiles.has(p.pos)) ||
    backHiddenTiles.has(hover);

  // Active path stepping-stones for direction choice
  const activePreviews = highlightDir ? previews.filter((p) => p.dir === highlightDir) : previews;

  const tileGroup = (t) => {
    const { cx, cy } = centerOf(t.index);
    const kind = t.type === 'territory' ? t.element : t.type;
    const prev = previews.find((p) => p.pos === t.index);
    const here = positions.map((pos, i) => (pos === t.index ? i : -1)).filter((i) => i >= 0);
    const quad = [
      [-30, -8],
      [30, -8],
      [-30, 15],
      [30, 15],
    ];
    const guardian = t.guardianUid ? { uid: t.guardianUid, card: cardOf(game, t.guardianUid) } : null;
    const ownerColor = t.owner != null ? game.players[t.owner].color : null;
    const nameW = t.name.length * 12.2 + 18;

    return (
      <g
        key={t.index}
        className={prev ? 'iso-preview' : undefined}
        transform={prev ? 'translate(0,-9)' : undefined}
        onClick={prev ? () => onPreview(prev) : () => setHover(hover === t.index ? null : t.index)}
        onMouseEnter={() => setHover(t.index)}
        onMouseLeave={() => setHover(null)}
        style={{ cursor: 'pointer', transition: 'transform 0.22s ease' }}
        role="button"
        aria-label={prev ? `${prev.dir > 0 ? '順時針' : '逆時針'}去${t.name}` : t.name}
      >
        {/* Soft ambient occlusion contact shadow on island grass */}
        <polygon points={dia(cx, cy + 38, TILE_W - 6, TILE_H - 2)} fill="rgba(24, 12, 3, 0.36)" />

        {/* Hand-Painted 2.5D Sculpted Stone & Enamel Block Sprite */}
        <image
          href={`./world/tile_${kind}.webp`}
          x={cx - SPRITE_AX}
          y={cy - SPRITE_AY}
          width={SPRITE_W}
          height={SPRITE_H}
          pointerEvents="none"
        />

        {/* Invisible crisp isometric hit target */}
        <polygon points={dia(cx, cy + 10, TILE_W, TILE_H + 22)} fill="transparent" />

        {/* Faction Ownership Glowing Crest Rim */}
        {ownerColor && (
          <polygon
            points={dia(cx, cy - 1, TILE_W - 26, TILE_H - 13)}
            fill="none"
            stroke={ownerColor}
            strokeWidth="3.5"
            opacity="0.92"
            pointerEvents="none"
          />
        )}

        {/* Glowing Golden Selection Ring for Reachable Destination */}
        {prev && (
          <g pointerEvents="none" className="iso-preview-ring">
            <polygon points={dia(cx, cy - 1, TILE_W + 6, TILE_H + 4)} fill="rgba(253, 224, 71, 0.16)" stroke="#fde047" strokeWidth="4" />
            <polygon points={dia(cx, cy - 1, TILE_W + 16, TILE_H + 10)} fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeDasharray="8 6" />
          </g>
        )}

        {/* Engraved Walnut & Gold Tile Nameplate (tucked cleanly on lower-front bevel so center carved crest shines!) */}
        <g pointerEvents="none">
          <rect
            x={cx - nameW / 2}
            y={cy + 14}
            width={nameW}
            height="17.5"
            rx="8.5"
            fill="rgba(38, 20, 7, 0.88)"
            stroke="#e4b44c"
            strokeWidth="1.15"
          />
          <text
            x={cx}
            y={cy + 26.8}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="900"
            fill="#fef3c7"
            style={{ fontFamily: '"Noto Serif TC", serif', letterSpacing: '0.03em' }}
          >
            {t.name}
          </text>
        </g>

        {/* North Gate Checkpoint Heraldic Archway Banner (tall enough to read clearly!) */}
        {t.index === CHECKPOINT_INDEX && (
          <g pointerEvents="none">
            <line x1={cx - 32} y1={cy - 16} x2={cx - 32} y2={cy - 76} stroke="#5c3a1e" strokeWidth="3" />
            <line x1={cx + 32} y1={cy - 16} x2={cx + 32} y2={cy - 76} stroke="#5c3a1e" strokeWidth="3" />
            <rect x={cx - 46} y={cy - 86} width="92" height="22" rx="11" fill="url(#goldRim)" stroke="#451a03" strokeWidth="1.8" />
            <text
              x={cx}
              y={cy - 70.8}
              textAnchor="middle"
              fontSize="12.5"
              fontWeight="900"
              fill="#3b1702"
              style={{ fontFamily: '"Noto Serif TC", serif' }}
            >
              北門折返旗
            </text>
          </g>
        )}

        {/* 3-Tier Hand-Painted Fortress Tower */}
        {t.owner != null && guardian && (
          <Tower cx={cx} cy={cy} color={game.players[t.owner].color} guardian={guardian} level={t.level || 1} />
        )}

        {/* Chibi Adventurer Figurines with Faction Pedestal Ring */}
        {here.map((pi, k) => {
          const [qx, qy] = here.length > 1 ? quad[k] : [0, 0];
          const dx = guardian ? qx + 28 : qx;
          const dy = guardian ? qy + 5 : qy;
          const pColor = game.players[pi].color;
          const isCurrent = game.current === pi && !game.finished;
          return (
            <g
              key={pi}
              pointerEvents="none"
              className={hopPi === pi ? 'iso-hop' : isCurrent ? 'pawn-idle' : undefined}
              style={{ transformOrigin: `${cx + dx}px ${cy + dy}px` }}
            >
              <ellipse cx={cx + dx} cy={cy + dy + 6} rx="25" ry="8.5" fill="rgba(15, 8, 2, 0.45)" />
              <ellipse
                cx={cx + dx}
                cy={cy + dy + 4}
                rx="22"
                ry="7"
                fill={pColor}
                fillOpacity="0.45"
                stroke={isCurrent ? '#fde047' : pColor}
                strokeWidth={isCurrent ? '2.6' : '1.8'}
              />
              <image href={`./world/pawn_p${pi}.webp`} x={cx + dx - 42} y={cy + dy - 76} width="84" height="84" />
            </g>
          );
        })}

        {/* Floating Direction Choice Callout Ribbon */}
        {prev && (
          <g pointerEvents="none">
            <rect
              x={cx - 68}
              y={cy - 108}
              width="136"
              height="28"
              rx="14"
              fill={prev.dir > 0 ? '#0c4a6e' : '#7c2d12'}
              stroke="#fde047"
              strokeWidth="2.4"
            />
            <text
              x={cx}
              y={cy - 89.5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="900"
              fill="#fffbeb"
              style={{ fontFamily: '"Noto Serif TC", serif' }}
            >
              {prev.dir > 0 ? '順時針 ↻ 落點' : '逆時針 ↺ 落點'}
            </text>
          </g>
        )}

        {/* Rich Parchment Inspection Tooltip */}
        {hover === t.index && !prev && (
          <g pointerEvents="none">
            <rect
              x={cx - 98}
              y={cy - 134}
              width="196"
              height={guardian ? 74 : 54}
              rx="12"
              fill="#fdf6df"
              stroke="#9c681c"
              strokeWidth="2.4"
            />
            <text
              x={cx}
              y={cy - 112}
              textAnchor="middle"
              fontSize="14.5"
              fontWeight="900"
              fill="#3a200c"
              style={{ fontFamily: '"Noto Serif TC", serif' }}
            >
              {t.name}
              {t.type === 'territory' ? ` · ${ELEMENTS[t.element].label}之領地` : ''}
            </text>
            <text x={cx} y={cy - 92} textAnchor="middle" fontSize="12" fontWeight="800" fill="#5c3a1e">
              {t.type === 'territory'
                ? t.owner != null
                  ? `領主 ${game.players[t.owner].name} · Lv${t.level || 1} 要塞 · 通行費 ${tollFor(game, t)}`
                  : '無主領地 · 可派角色卡拓荒佔領'
                : t.type === 'start'
                ? '起點營地 · 經折返旗凱旋獲 +200 點'
                : t.type === 'quiz'
                ? t.index === CHECKPOINT_INDEX
                  ? '北門折返旗 · 智能試煉 +180 / -100'
                  : '智能地域 · 5 秒極速試煉 +180 / -100'
                : '補給驛站 · 休整獲 +120 點並抽 1 卡'}
            </text>
            {guardian && (
              <text x={cx} y={cy - 72} textAnchor="middle" fontSize="12" fontWeight="900" fill="#7c2d12">
                駐守：{guardian.card.name}（HP {guardian.card.hp} · ATK {guardian.card.atk}）
              </text>
            )}
          </g>
        )}
      </g>
    );
  };

  const sorted = [...game.tiles].sort((a, b) => {
    const [ra, ca] = rcOf(a.index);
    const [rb, cb] = rcOf(b.index);
    return ra + ca - (rb + cb);
  });
  const back = sorted.filter((t) => {
    const [r, c] = rcOf(t.index);
    return r + c <= 4;
  });
  const front = sorted.filter((t) => {
    const [r, c] = rcOf(t.index);
    return r + c >= 5;
  });

  return (
    <svg
      viewBox="0 0 1200 840"
      className="w-full h-full"
      role="img"
      aria-label="2.5D 手繪浮空島棋盤"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="goldRim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff3be" />
          <stop offset="50%" stopColor="#f5c542" />
          <stop offset="100%" stopColor="#b47b1e" />
        </linearGradient>
        <radialGradient id="cloudWisp" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
          <stop offset="65%" stopColor="#fff7ed" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ambient Drifting Far Clouds */}
      <g className="cloud-drift-rev" pointerEvents="none">
        <ellipse cx="210" cy="210" rx="145" ry="38" fill="url(#cloudWisp)" />
        <ellipse cx="990" cy="180" rx="165" ry="42" fill="url(#cloudWisp)" />
      </g>

      {/* Layer 1: Hand-Painted Floating Island Base */}
      <image href="./world/island_full.webp" x="65" y="30" width="1070" height="767" pointerEvents="none" />

      {/* Living Waterfall Shimmer & Moat Sparkles */}
      <g pointerEvents="none">
        {[
          [648, 392, '0s'],
          [662, 424, '0.5s'],
          [670, 458, '1.1s'],
          [654, 488, '0.3s'],
          [682, 512, '0.9s'],
          [485, 435, '0.7s'],
        ].map(([sx, sy, delay], idx) => (
          <circle
            key={idx}
            cx={sx}
            cy={sy}
            r="3.2"
            fill="#ffffff"
            className="water-sparkle"
            style={{ animationDelay: delay }}
          />
        ))}
      </g>

      {/* Layer 2: Back Stone Tiles */}
      {back.map(tileGroup)}

      {/* Layer 3: Central Castle Depth Overlay (with automatic X-Ray Cutaway when units are behind spires!) */}
      <image
        href="./world/castle_overlay.webp"
        x="330"
        y="36"
        width="541"
        height="470"
        opacity={castleSeeThrough ? 0.36 : 1}
        style={{ transition: 'opacity 0.35s ease' }}
        pointerEvents="none"
      />

      {/* Layer 4: Side & Front Stone Tiles */}
      {front.map(tileGroup)}

      {/* Stepping-Stone Glowing Footstep Trail during Direction Choice */}
      {activePreviews.map((pv) =>
        pv.path.slice(0, -1).map((stepIdx, k) => {
          const { cx, cy } = centerOf(stepIdx);
          return (
            <g key={`${pv.dir}-${stepIdx}-${k}`} pointerEvents="none" className="iso-preview-ring">
              <circle
                cx={cx}
                cy={cy - 4}
                r="8"
                fill={pv.dir > 0 ? '#38bdf8' : '#fb923c'}
                stroke="#fffbeb"
                strokeWidth="2.2"
              />
            </g>
          );
        })
      )}

      {/* Foreground Soft Cloud Mist */}
      <g className="cloud-drift-slow" pointerEvents="none">
        <ellipse cx="290" cy="765" rx="180" ry="34" fill="url(#cloudWisp)" />
        <ellipse cx="925" cy="745" rx="195" ry="38" fill="url(#cloudWisp)" />
      </g>

      {/* Floating Score / Fortress Upgrade Popups */}
      {popups.map((p) => {
        const { cx, cy } = centerOf(p.tile);
        return (
          <text
            key={p.id}
            x={cx}
            y={cy - 74}
            textAnchor="middle"
            fontSize="30"
            fontWeight="900"
            fill={p.color || '#fbbf24'}
            stroke="#2b1202"
            strokeWidth="5.5"
            paintOrder="stroke"
            className="float-popup"
            pointerEvents="none"
            style={{ fontFamily: 'Cinzel, "Noto Serif TC", serif' }}
          >
            {p.text}
          </text>
        );
      })}
    </svg>
  );
}
