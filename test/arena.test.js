import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CARDS,CARD_BY_ID} from '../src/data/cards.js';
import {BOARD_TILES} from '../src/data/board.js';
import {createGame,beginTurn,rollDice,useItem,chooseDirection,previewLanding,tollFor,occupy,ownTerritory,payToll,attackTerritory,resolveDefense,finishCombat,resolveQuiz,simulateFullGame,totalCards,cardOf,aiResolveLanding} from '../src/engine/arena.js';
import {resolveCombat,computeDamage,effectiveStats,elementMultiplier} from '../src/engine/combat.js';

test('assets: 24 cards + card_back exist',()=>{
  assert.equal(CARDS.length,24);
  for(const c of CARDS)assert.ok(fs.existsSync(new URL(`../public/cards/${c.id}.webp`,import.meta.url)),c.id);
  assert.ok(fs.existsSync(new URL('../public/cards/card_back.webp',import.meta.url)));
});
test('board: 24 tiles, 16 territories 4 each, 4 quiz, 3 supply',()=>{
  assert.equal(BOARD_TILES.length,24);
  const terr=BOARD_TILES.filter(t=>t.type==='territory');assert.equal(terr.length,16);
  for(const e of ['fire','water','wind','forest'])assert.equal(terr.filter(t=>t.element===e).length,4);
  assert.equal(BOARD_TILES.filter(t=>t.type==='quiz').length,4);
  assert.equal(BOARD_TILES.filter(t=>t.type==='supply').length,3);
});
test('start: 2000 points, 5 hand, 30 deck total',()=>{
  const s=createGame({seed:7});
  for(let i=0;i<4;i++){assert.equal(s.players[i].points,2000);assert.equal(s.players[i].hand.length,5);assert.equal(totalCards(s,i),30);}
});
test('direction preview + pass start +200 both ways',()=>{
  let s=createGame({seed:3});s.players[0].pos=22;s.players[0].checkpointCleared=true;
  const cw=previewLanding(s,0,3,1);assert.equal(cw.pos,1);assert.equal(cw.passStart,true);
  const ccw=previewLanding(s,0,3,-1);assert.equal(ccw.pos,19);assert.equal(ccw.passStart,false);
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
test('toll chain 150/220/320/450',()=>{
  const s=createGame({seed:1});const fires=s.tiles.filter(t=>t.element==='fire');
  fires.forEach((t,k)=>{t.owner=1;const expected=[150,220,320,450][k];assert.equal(tollFor(s,fires[0]),expected);});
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
test('checkpoint: no +200 without tile12, +200 after, whistle always',()=>{
  let s=createGame({seed:3});s.players[0].pos=0;s.phase='direction';s.pendingSteps=1;
  s=chooseDirection(s,1); // to tile1 territory -> occupy phase, no start bonus yet
  // walk back over start without checkpoint
  s=createGame({seed:3});s.players[0].pos=1;s.phase='direction';s.pendingSteps=1;
  const before=s.players[0].points;s=chooseDirection(s,-1);
  assert.equal(s.players[0].pos,0);assert.equal(s.players[0].points,before);
  assert.equal(s.players[0].checkpointCleared,false);
  // pass tile12 then start
  s=createGame({seed:3});s.players[0].pos=11;s.phase='direction';s.pendingSteps=1;
  s=chooseDirection(s,1);assert.equal(s.players[0].pos,12);assert.equal(s.players[0].checkpointCleared,true);
  s.phase='direction';s.pendingSteps=12;s.current=0;const b2=s.players[0].points;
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
test('world assets: 10 iso webp exist',()=>{
  for(const f of ['sky_backdrop','center_citadel','avatar_p0','avatar_p1','avatar_p2','avatar_p3','pawn_p0','pawn_p1','pawn_p2','pawn_p3'])
    assert.ok(fs.existsSync(new URL(`../public/world/${f}.webp`,import.meta.url)),f);
});
test('lastMover/lastPath recorded for pawn hop animation',()=>{
  let s=createGame({seed:7});s.phase='direction';s.pendingSteps=3;s.current=0;
  s=chooseDirection(s,1);assert.equal(s.lastMover,0);assert.equal(s.lastPath.length,3);assert.equal(s.lastPath[2],s.players[0].pos);
});
