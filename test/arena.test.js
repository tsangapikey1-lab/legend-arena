import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CARDS,CARD_BY_ID} from '../src/data/cards.js';
import {BOARD_TILES,BOARD_LEN,CHECKPOINT_INDEX,CHAIN_MULT} from '../src/data/board.js';
import {createGame,beginTurn,rollDice,useItem,chooseDirection,previewLanding,tollFor,occupy,ownTerritory,payToll,attackTerritory,resolveDefense,finishCombat,resolveQuiz,simulateFullGame,totalCards,cardOf,aiResolveLanding,aiPrepareMove,aiTakeTurn,aiTurnDirectorKey,isFinalFever,ensureFeverEvent,finalStandings} from '../src/engine/arena.js';
import {loadProfile,recordGameResult,titleForCrowns} from '../src/engine/profile.js';
import {startBgm,setBgmEnabled,setBgmMode,BGM_BPM} from '../src/engine/bgm.js';
import {resolveCombat,computeDamage,effectiveStats,elementMultiplier} from '../src/engine/combat.js';

test('assets: 24 cards + card_back exist',()=>{
  assert.equal(CARDS.length,24);
  for(const c of CARDS)assert.ok(fs.existsSync(new URL(`../public/cards/${c.id}.webp`,import.meta.url)),c.id);
  assert.ok(fs.existsSync(new URL('../public/cards/card_back.webp',import.meta.url)));
});
test('board v0.3.0: 20 tiles, 12 territories 3 each, 4 quiz incl tile10 checkpoint, 3 supply',()=>{
  assert.equal(BOARD_TILES.length,20);assert.equal(BOARD_LEN,20);assert.equal(CHECKPOINT_INDEX,10);
  assert.equal(BOARD_TILES[0].type,'start');assert.equal(BOARD_TILES[10].type,'quiz');
  const terr=BOARD_TILES.filter(t=>t.type==='territory');assert.equal(terr.length,12);
  for(const e of ['fire','water','wind','forest'])assert.equal(terr.filter(t=>t.element===e).length,3,e);
  assert.equal(BOARD_TILES.filter(t=>t.type==='quiz').length,4);
  assert.equal(BOARD_TILES.filter(t=>t.type==='supply').length,3);
  assert.deepEqual(CHAIN_MULT,{1:1.0,2:1.4,3:2.0});
});
test('start: 2000 points, 5 hand, 30 deck total',()=>{
  const s=createGame({seed:7});
  for(let i=0;i<4;i++){assert.equal(s.players[i].points,2000);assert.equal(s.players[i].hand.length,5);assert.equal(totalCards(s,i),30);}
});
test('direction preview + pass start +200 both ways',()=>{
  let s=createGame({seed:3});s.players[0].pos=18;s.players[0].checkpointCleared=true;
  const cw=previewLanding(s,0,3,1);assert.equal(cw.pos,1);assert.equal(cw.passStart,true);
  const ccw=previewLanding(s,0,3,-1);assert.equal(ccw.pos,15);assert.equal(ccw.passStart,false);
  s.phase='direction';s.pendingSteps=3;const before=s.players[0].points;
  s=chooseDirection(s,1);assert.ok(s.players[0].points>=before+200);
});
function giveItem(s,pi,id){const uid=Object.values(s.instances).find(x=>x.owner===pi&&x.cardId===id).uid;
  s.players[pi].deck=s.players[pi].deck.filter(x=>x!==uid);s.players[pi].hand=s.players[pi].hand.filter(x=>x!==uid);s.players[pi].hand.push(uid);return uid;}
test('items: boots x2, compass choose, mud trap skip, whistle',()=>{
  let s=createGame({seed:11});let uid=giveItem(s,0,'i_speed_boots');s=useItem(s,uid);
  assert.ok(s.pendingSteps>=2&&s.pendingSteps<=12&&s.pendingSteps%2===0);
  s=createGame({seed:11});uid=giveItem(s,0,'i_wind_compass');s=useItem(s,uid,{steps:5});assert.equal(s.pendingSteps,5);
  s=createGame({seed:11});uid=giveItem(s,0,'i_mud_trap');s=useItem(s,uid,{target:2});assert.equal(s.players[2].skipNext,true);assert.equal(s.phase,'item');
  s=createGame({seed:11});s.players[0].pos=9;const pts=s.players[0].points;uid=giveItem(s,0,'i_eagle_whistle');s=useItem(s,uid);
  assert.equal(s.players[0].pos,0);assert.ok(s.players[0].points>=pts+200);assert.equal(totalCards(s,0),30);
});
test('toll fortress formula: Lv1 chain 150/210/300 monopoly',()=>{
  const s=createGame({seed:1});const fires=s.tiles.filter(t=>t.element==='fire');
  fires.forEach((t,k)=>{t.owner=1;t.level=1;const expected=[150,210,300][k];assert.equal(tollFor(s,fires[0]),expected);});
});
test('combat: element cycle, terrain, mist 60%, fury 1.5x, speed bonus',()=>{
  assert.equal(elementMultiplier('fire','forest'),1.2);assert.equal(elementMultiplier('forest','wind'),1.2);
  assert.equal(elementMultiplier('wind','water'),1.2);assert.equal(elementMultiplier('water','fire'),1.2);
  const fox=CARD_BY_ID.c_fire_fox;
  const terrain=effectiveStats(fox,{tileElement:'fire'});assert.equal(terrain.hp,65);assert.equal(terrain.atk,45);
  const mist=effectiveStats(fox,{opponentSupport:CARD_BY_ID.a_mist_candle});assert.equal(mist.atk,21);
  const fury=effectiveStats(fox,{support:CARD_BY_ID.a_fury_potion});assert.equal(fury.atk,52);
  const hit=computeDamage({atk:35,def:0,spd:7,element:'wind'},{atk:0,def:10,spd:4,element:'water'});
  assert.equal(hit.speedBonus,9);assert.equal(hit.mult,1.2);
  const r=resolveCombat({attacker:CARD_BY_ID.c_fire_dragon,defender:CARD_BY_ID.c_forest_mantis,tileElement:'fire'});
  assert.equal(r.winner,'attacker');assert.ok(r.log.length>=1);
});
test('quiz +180 / -100',()=>{
  let s=createGame({seed:2});s.phase='quiz';const p=s.players[0].points;s=resolveQuiz(s,true);assert.equal(s.players[0].points,p+180);
  s=createGame({seed:2});s.phase='quiz';s=resolveQuiz(s,false);assert.equal(s.players[0].points,1900);
});
test('occupy +50 and card conservation; attack returns used cards to deck',()=>{
  let s=createGame({seed:5});s.players[0].pos=1;s.phase='occupy';
  const uid=s.players[0].hand.find(u=>cardOf(s,u).type==='character')||giveItem(s,0,'c_fire_fox');
  s=occupy(s,uid);assert.equal(s.tiles[1].owner,0);assert.equal(totalCards(s,0),30);
  // enemy attack setup
  s=createGame({seed:5});s.current=0;s.players[0].pos=1;s.phase='enemy';
  s.tiles[1].owner=1;const defUid=Object.values(s.instances).find(x=>x.owner===1&&x.cardId==='c_forest_mantis').uid;
  s.players[1].deck=s.players[1].deck.filter(x=>x!==defUid);s.players[1].hand=s.players[1].hand.filter(x=>x!==defUid);s.tiles[1].guardianUid=defUid;
  const atkUid=giveItem(s,0,'c_fire_dragon');const supUid=giveItem(s,0,'a_fury_potion');
  const ptsBefore=s.players[0].points;
  s=attackTerritory(s,atkUid,{attackerSupportUid:supUid});
  assert.equal(s.lastCombat.winner,'attacker');
  assert.equal(s.tiles[1].owner,1,'P0 combat not applied before finishCombat');
  assert.equal(s.players[0].points,ptsBefore,'no score spoiler before continue');
  s=finishCombat(s);
  assert.equal(s.tiles[1].owner,0);
  assert.ok(s.players[0].deck.includes(supUid));assert.ok(s.players[1].deck.includes(defUid));
  for(let i=0;i<4;i++)assert.equal(totalCards(s,i),30);
});
test('20 seeds full 4-AI 12-round games finish, cards conserved, no NaN',()=>{
  for(let seed=1;seed<=20;seed++){
    const s=simulateFullGame(seed,12);
    assert.equal(s.finished,true,`seed ${seed}`);
    assert.equal(s.standings.length,4);
    for(let i=0;i<4;i++){assert.equal(totalCards(s,i),30,`seed ${seed} p${i}`);assert.ok(Number.isFinite(s.players[i].points));}
    for(const row of s.standings)assert.ok(Number.isFinite(row.total));
  }
});
test('8-round game finishes',()=>{const s=simulateFullGame(99,8);assert.equal(s.finished,true);});

test('item limit: mud trap then second item throws',()=>{
  let s=createGame({seed:11});
  const trap=giveItem(s,0,'i_mud_trap');const boots=giveItem(s,0,'i_speed_boots');
  s=useItem(s,trap,{target:1});assert.equal(s.itemUsedThisTurn,true);
  assert.throws(()=>useItem(s,boots),/已使用道具/);
});
test('checkpoint: no +200 without tile10, +200 after, whistle always',()=>{
  let s=createGame({seed:3});s.players[0].pos=0;s.phase='direction';s.pendingSteps=1;
  s=chooseDirection(s,1); // to tile1 territory -> occupy phase, no start bonus yet
  // walk back over start without checkpoint
  s=createGame({seed:3});s.players[0].pos=1;s.phase='direction';s.pendingSteps=1;
  const before=s.players[0].points;s=chooseDirection(s,-1);
  assert.equal(s.players[0].pos,0);assert.equal(s.players[0].points,before);
  assert.equal(s.players[0].checkpointCleared,false);
  // pass tile12 then start
  s=createGame({seed:3});s.players[0].pos=9;s.phase='direction';s.pendingSteps=1;
  s=chooseDirection(s,1);assert.equal(s.players[0].pos,10);assert.equal(s.players[0].checkpointCleared,true);
  s.phase='direction';s.pendingSteps=10;s.current=0;const b2=s.players[0].points;
  s=chooseDirection(s,1);assert.equal(s.players[0].pos,0);assert.ok(s.players[0].points>=b2+200);
  assert.equal(s.players[0].checkpointCleared,false);
  // whistle without checkpoint
  s=createGame({seed:11});s.players[0].pos=9;s.players[0].checkpointCleared=false;
  const b3=s.players[0].points;const uid=giveItem(s,0,'i_eagle_whistle');s=useItem(s,uid);
  assert.ok(s.players[0].points>=b3+200);assert.equal(s.players[0].checkpointCleared,false);
});
test('AI attacks P0: defend phase, resolveDefense with spirit/support, conserved',()=>{
  let s=createGame({seed:5});
  // P0 owns tile1 with guardian
  s.tiles[1].owner=0;
  const defUid=Object.values(s.instances).find(x=>x.owner===0&&x.cardId==='c_water_turtle').uid;
  s.players[0].deck=s.players[0].deck.filter(x=>x!==defUid);s.players[0].hand=s.players[0].hand.filter(x=>x!==defUid);
  s.tiles[1].guardianUid=defUid;
  const spiritUid=giveItem(s,0,'s_aqua_sylph');const supportUid=giveItem(s,0,'a_iron_shield');
  // AI P1 lands on tile1 and attacks
  s.current=1;s.players[1].pos=1;s.phase='enemy';
  const atkUid=giveItem(s,1,'c_fire_fox');
  const ownerBefore=s.tiles[1].owner;
  s=attackTerritory(s,atkUid);
  assert.equal(s.phase,'defend');assert.equal(s.pendingDefense.attackerPi,1);
  assert.equal(s.pendingDefense.attackerUid,atkUid);assert.equal(s.pendingDefense.tileIndex,1);
  assert.equal(s.tiles[1].owner,ownerBefore);
  s=resolveDefense(s,{defenderSpiritUid:spiritUid,defenderSupportUid:supportUid});
  assert.equal(s.phase,'combatDone');assert.ok(s.lastCombat.log.length>=1);
  assert.equal(s.lastCombat.defenderSpiritUid,spiritUid);
  assert.equal(s.tiles[1].owner,ownerBefore,'not applied before finishCombat');
  s=finishCombat(s);
  for(let i=0;i<4;i++)assert.equal(totalCards(s,i),30,`p${i}`);
});
test('ownTerritory swap rejects non-character; full hand supply log',()=>{
  let s=createGame({seed:5});s.players[0].pos=1;s.phase='own';s.tiles[1].owner=0;
  const g=Object.values(s.instances).find(x=>x.owner===0&&x.cardId==='c_fire_fox').uid;
  s.players[0].deck=s.players[0].deck.filter(x=>x!==g);s.players[0].hand=s.players[0].hand.filter(x=>x!==g);s.tiles[1].guardianUid=g;
  const itemUid=giveItem(s,0,'i_speed_boots');
  assert.throws(()=>ownTerritory(s,'swap',itemUid),/character/);
  // supply with full hand
  s=createGame({seed:5});while(s.players[0].hand.length<6)s.players[0].hand.push(s.players[0].deck.shift());
  s.players[0].pos=2;s.phase='direction';s.pendingSteps=1;s.current=0;
  s=chooseDirection(s,1);assert.equal(s.players[0].pos,3);
  assert.ok(s.log.some(l=>l.includes('手牌已滿（6/6），未再抽卡')));
  assert.ok(!s.log.some(l=>l.includes('補給驛站 +120 點並抽')));
});
test('regression: aiResolveLanding AI attacks P0 stops at defend, no throw',()=>{
  let s=createGame({seed:5});
  s.tiles[1].owner=0;
  const defUid=Object.values(s.instances).find(x=>x.owner===0&&x.cardId==='c_water_turtle').uid;
  s.players[0].deck=s.players[0].deck.filter(x=>x!==defUid);s.players[0].hand=s.players[0].hand.filter(x=>x!==defUid);
  s.tiles[1].guardianUid=defUid;
  s.current=1;s.players[1].pos=1;s.phase='enemy';
  giveItem(s,1,'c_fire_fox');
  assert.doesNotThrow(()=>{s=aiResolveLanding(s);});
  assert.equal(s.phase,'defend');
  assert.equal(s.pendingDefense.attackerPi,1);
  assert.equal(s.pendingDefense.tileIndex,1);
});
test('world assets: 24 webp exist incl v1.0.0 sculpted stone tiles, battle stage, crest',()=>{
  for(const f of ['sky_backdrop','center_citadel','avatar_p0','avatar_p1','avatar_p2','avatar_p3','pawn_p0','pawn_p1','pawn_p2','pawn_p3','island_full','castle_overlay','tower_lv1','tower_lv2','tower_lv3','tile_fire','tile_water','tile_forest','tile_wind','tile_start','tile_quiz','tile_supply','battle_stage','crest_emblem'])
    assert.ok(fs.existsSync(new URL(`../public/world/${f}.webp`,import.meta.url)),f);
});
test('lastMover/lastPath recorded for pawn hop animation',()=>{
  let s=createGame({seed:7});s.phase='direction';s.pendingSteps=3;s.current=0;
  s=chooseDirection(s,1);assert.equal(s.lastMover,0);assert.equal(s.lastPath.length,3);assert.equal(s.lastPath[2],s.players[0].pos);
});

// ---- v0.2.1 ----
function setupTile(s,pi,tileIdx,cardId,level=1){
  const uid=Object.values(s.instances).find(x=>x.owner===pi&&x.cardId===cardId).uid;
  s.players[pi].deck=s.players[pi].deck.filter(x=>x!==uid);
  s.players[pi].hand=s.players[pi].hand.filter(x=>x!==uid);
  s.tiles[tileIdx].owner=pi;s.tiles[tileIdx].guardianUid=uid;s.tiles[tileIdx].level=level;
  return uid;
}
test('fortress upgrade Lv1->Lv2->Lv3 costs, toll, value, capture resets',()=>{
  let s=createGame({seed:5});s.players[0].pos=1;s.phase='own';
  setupTile(s,0,1,'c_fire_fox',1);
  const p0=s.players[0].points;
  s=ownTerritory(s,'upgrade');assert.equal(s.tiles[1].level,2);assert.equal(s.players[0].points,p0-250);
  // toll at Lv2 single = 350; chain x1.4 with 2 same color
  assert.equal(tollFor(s,s.tiles[1]),350);
  const fires=s.tiles.filter(t=>t.element==='fire'&&t.index!==1);
  fires[0].owner=0;fires[0].level=1;
  assert.equal(tollFor(s,s.tiles[1]),Math.round(350*1.4));
  // upgrade to Lv3
  s.current=0;s.players[0].pos=1;s.phase='own';const p1=s.players[0].points;
  s=ownTerritory(s,'upgrade');assert.equal(s.tiles[1].level,3);assert.equal(s.players[0].points,p1-450);
  assert.equal(tollFor(s,s.tiles[1]),Math.round(650*1.4));
  // final value Lv3 resonance 900 (fox fire on fire tile)
  const row=finalStandings(s).find(r=>r.player===0);
  assert.ok(row.landScore>=900);
  // cannot upgrade beyond Lv3 / insufficient points
  s.current=0;s.phase='own';assert.throws(()=>ownTerritory(s,'upgrade'),/最高/);
  // capture Lv3: reward 500, penalty 250, reset Lv1 (dragon vs mantis guardian)
  s=createGame({seed:5});s.current=0;s.players[0].pos=1;s.phase='enemy';
  setupTile(s,1,1,'c_forest_mantis',3);
  const atk=giveItem(s,0,'c_fire_dragon');
  const a0=s.players[0].points,d0=s.players[1].points;
  s=attackTerritory(s,atk);assert.equal(s.lastCombat.winner,'attacker');
  s=finishCombat(s);
  assert.equal(s.tiles[1].owner,0);assert.equal(s.tiles[1].level,1);
  assert.equal(s.players[0].points,a0+500);assert.equal(s.players[1].points,d0-250);
});
test('passives 1-6: fox steal, lion +15, dragon pierce, otter return, shark, turtle reflect',()=>{
  const C=CARD_BY_ID;
  // lion round1 +15 vs round2
  const lion1=computeDamage(C.c_fire_lion,C.c_water_otter,{round:1});
  const lion2=computeDamage(C.c_fire_lion,C.c_water_otter,{round:2});
  assert.equal(lion1.damage-lion2.damage,15);assert.ok(lion1.passives.join().includes('猛獅咆哮'));
  // dragon pierce: beetle def25 ->12, base 55-floor(12*.6)=48, fire>forest x1.2
  const dr=computeDamage(C.c_fire_dragon,C.c_forest_beetle,{round:2});
  assert.equal(dr.base,48);assert.ok(dr.passives.join().includes('龍炎貫穿'));
  // shark below half
  const shFull=computeDamage(C.c_water_shark,C.c_fire_fox,{round:1,defenderHp:50,defenderMaxHp:50});
  const shLow=computeDamage(C.c_water_shark,C.c_fire_fox,{round:1,defenderHp:20,defenderMaxHp:50});
  assert.equal(shLow.damage,Math.floor(shFull.damage*1.3));
  // turtle reflect in combat log
  const tc=resolveCombat({attacker:C.c_fire_lion,defender:C.c_water_turtle});
  assert.ok(tc.log.some(l=>l.reflect>0&&l.passives.join().includes('玄晶反甲')));
  // fox steal + otter return on capture
  let s=createGame({seed:5});s.current=0;s.players[0].pos=1;s.phase='enemy';
  const otterUid=setupTile(s,1,1,'c_water_otter',1);
  while(s.players[1].hand.length>=6)s.players[1].deck.push(s.players[1].hand.pop());
  const atk=giveItem(s,0,'c_fire_fox');
  const sup=giveItem(s,0,'a_fury_potion'); // ensure fox wins
  const a0=s.players[0].points,d0=s.players[1].points;
  s=attackTerritory(s,atk,{attackerSupportUid:sup});
  assert.equal(s.lastCombat.winner,'attacker');
  s=finishCombat(s);
  assert.equal(s.players[0].points,a0+150+150); // capture 150 + fox steal 150
  assert.equal(s.players[1].points,d0-100-150+100); // penalty, stolen, otter consolation
  assert.ok(s.players[1].hand.includes(otterUid),'otter back to hand');
  for(let i=0;i<4;i++)assert.equal(totalCards(s,i),30);
  // otter full-hand fallback to deck, still conserved
  s=createGame({seed:5});s.current=0;s.players[0].pos=1;s.phase='enemy';
  const otter2=setupTile(s,1,1,'c_water_otter',1);
  while(s.players[1].hand.length<6)s.players[1].hand.push(s.players[1].deck.shift());
  const atk2=giveItem(s,0,'c_fire_dragon');
  s=attackTerritory(s,atk2);s=finishCombat(s);
  assert.ok(s.players[1].deck.includes(otter2));
  for(let i=0;i<4;i++)assert.equal(totalCards(s,i),30);
});
test('passives 7-12: hound first, eagle dive, griffin +8, mantis +12, beetle cut, stag debuff',()=>{
  const C=CARD_BY_ID;
  // hound defender spd7 > lion spd4 -> defender first
  const hc=resolveCombat({attacker:C.c_fire_lion,defender:C.c_wind_hound});
  assert.equal(hc.firstSide,'defender');assert.equal(hc.log[0].side,'defender');
  const nc=resolveCombat({attacker:C.c_wind_hound,defender:C.c_fire_lion});
  assert.equal(nc.firstSide,'attacker');
  // eagle round1 spd5>4 x1.3
  const e1=computeDamage(C.c_wind_eagle,C.c_fire_lion,{round:1});
  const e2=computeDamage(C.c_wind_eagle,C.c_fire_lion,{round:2});
  assert.equal(e1.damage,Math.floor(e2.damage*1.3));
  // griffin +8 flat (compare same stats clone without passive id)
  const g=computeDamage(C.c_wind_griffin,C.c_fire_fox,{round:1});
  const gBase=computeDamage({...C.c_wind_griffin,id:'x'},C.c_fire_fox,{round:1});
  assert.equal(g.damage-gBase.damage,8);
  // mantis round2 +12
  const m1=computeDamage(C.c_forest_mantis,C.c_water_otter,{round:1});
  const m2=computeDamage(C.c_forest_mantis,C.c_water_otter,{round:2});
  assert.equal(m2.damage-m1.damage,12);
  // beetle round1 -40%
  const b1=computeDamage(C.c_fire_fox,C.c_forest_beetle,{round:1});
  const b2=computeDamage(C.c_fire_fox,C.c_forest_beetle,{round:2});
  assert.equal(b1.damage,Math.max(1,Math.floor(b2.damage*0.6)));
  // stag debuff opponent final DEF -40%
  const st=effectiveStats(C.c_fire_fox,{opponent:C.c_forest_stag});
  assert.equal(st.def,Math.floor(10*0.6));assert.equal(st.stagDebuff,true);
  const st2=effectiveStats(C.c_forest_stag,{opponent:C.c_fire_fox});
  assert.equal(st2.def,20);
  // all 12 characters carry passive data
  const chars=CARDS.filter(c=>c.type==='character');
  assert.equal(chars.length,12);
  for(const c of chars)assert.ok(c.passive?.name&&c.passive?.desc,c.id);
});
test('final fever: last 3 rounds, toll x1.5, three events work',()=>{
  let s=createGame({seed:9,totalRounds:12});
  s.round=9;assert.equal(isFinalFever(s),false);
  s.round=10;assert.equal(isFinalFever(s),true);
  s=ensureFeverEvent(s);assert.ok(['golden_start','elemental_surge','bounty_arena'].includes(s.feverEvent));
  // toll x1.5
  s.tiles[1].owner=1;s.tiles[1].level=3;
  assert.equal(tollFor(s,s.tiles[1]),Math.round(650*1.5));
  // golden_start: preview start bonus 400
  s.feverEvent='golden_start';s.players[0].pos=18;s.players[0].checkpointCleared=true;
  assert.equal(previewLanding(s,0,3,1).startBonus,400);
  s.feverEvent='bounty_arena';
  assert.equal(previewLanding(s,0,3,1).startBonus,200);
  // elemental_surge: combat element mult 1.45 via attack flow
  s=createGame({seed:5});s.round=11;s.feverEvent='elemental_surge';
  s.current=0;s.players[0].pos=1;s.phase='enemy';
  setupTile(s,1,1,'c_forest_mantis',1);
  const atk=giveItem(s,0,'c_fire_fox');
  s=attackTerritory(s,atk);
  assert.ok(s.lastCombat.log.some(l=>l.mult===1.45));
  // bounty_arena: capture +200 extra (fever reward 150*1.5=225 +200)
  s=createGame({seed:5});s.round=11;s.feverEvent='bounty_arena';
  s.current=0;s.players[0].pos=1;s.phase='enemy';
  setupTile(s,1,1,'c_forest_mantis',1);
  const atk2=giveItem(s,0,'c_fire_dragon');
  const a0=s.players[0].points;
  s=attackTerritory(s,atk2);s=finishCombat(s);
  assert.equal(s.players[0].points,a0+225+200);
});
test('profile coins/titles + bgm node-safe',()=>{
  const store={m:{},getItem(k){return this.m[k]??null;},setItem(k,v){this.m[k]=v;}};
  assert.equal(loadProfile(store).coins,0);
  let p=recordGameResult(1,store);
  assert.equal(p.coins,300);assert.equal(p.crowns,1);assert.equal(p.title,'青銅騎士');
  p=recordGameResult(4,store);assert.equal(p.coins,360);assert.equal(p.games,2);
  assert.equal(titleForCrowns(0),'見習冒險者');assert.equal(titleForCrowns(3),'白銀戰將');
  assert.equal(titleForCrowns(6),'黃金統領');assert.equal(titleForCrowns(10),'👑 傳說之王');
  assert.equal(BGM_BPM.board,124);assert.equal(BGM_BPM.battle,144);
  assert.doesNotThrow(()=>{startBgm();setBgmMode('battle');setBgmEnabled(false);setBgmEnabled(true);});
});

test('aiPrepareMove + aiResolveLanding split equals aiTakeTurn, conserved',()=>{
  for(const seed of [1,7,13,42]){
    const base=beginTurn(createGame({seed,totalRounds:12,allAI:true}));
    const prepared=aiPrepareMove(base);
    assert.ok(prepared.lastMover===0||prepared.current!==0,`seed ${seed} mover`);
    if(prepared.phase==='landing'){
      assert.ok(prepared.lastPath.length>=1);
      assert.ok(prepared.lastRoll>=1);
      // landing not settled yet: no occupy/own/enemy/quiz phase
      assert.equal(prepared.pendingTile,prepared.players[prepared.current].pos);
    }
    const split=aiResolveLanding(prepared);
    const whole=aiTakeTurn(base);
    assert.equal(JSON.stringify(split),JSON.stringify(whole),`seed ${seed} split==whole`);
    for(let i=0;i<4;i++)assert.equal(totalCards(split,i),30);
  }
});

test('aiTurnDirectorKey regression: item->landing same key, defend/player change differs',()=>{
  const base={seed:42,round:3,current:1,finished:false,phase:'item'};
  const kItem=aiTurnDirectorKey(base,'game');
  assert.equal(kItem,'42|3|1');
  // phase transition during three-beat must NOT cancel director
  assert.equal(aiTurnDirectorKey({...base,phase:'landing'},'game'),kItem);
  // defend / next player / human turn / finished / lobby all change or clear key
  assert.equal(aiTurnDirectorKey({...base,phase:'defend'},'game'),null);
  assert.notEqual(aiTurnDirectorKey({...base,current:2},'game'),kItem);
  assert.equal(aiTurnDirectorKey({...base,current:0},'game'),null);
  assert.equal(aiTurnDirectorKey({...base,finished:true},'game'),null);
  assert.equal(aiTurnDirectorKey(base,'lobby'),null);
  assert.equal(aiTurnDirectorKey(null,'game'),null);
});

test('regression: aiResolveLanding never mutates prepared state (prevents React AI freeze)',()=>{
  for(const [tileIndex,desc] of [[1,'territory'],[6,'quiz'],[3,'supply'],[0,'start']]){
    const s=beginTurn(createGame({seed:99+tileIndex,totalRounds:12}));
    s.current=1;s.players[1].pos=tileIndex;s.phase='landing';s.pendingTile=tileIndex;
    const before=JSON.stringify(s);
    const keyBefore=aiTurnDirectorKey(s,'game');
    const resolved=aiResolveLanding(s);
    assert.equal(JSON.stringify(s),before,`prepared mutated on ${desc}`);
    assert.equal(s.phase,'landing',`phase mutated on ${desc}`);
    assert.equal(aiTurnDirectorKey(s,'game'),keyBefore,`director key changed on ${desc}`);
    assert.notEqual(resolved.current,1,`turn did not advance on ${desc}`);
  }
});

