import {CARD_BY_ID,DECK_RECIPE} from '../data/cards.js';
import {BOARD_TILES,BOARD_LEN,CHECKPOINT_INDEX,FORTRESS_BASE_TOLL,CHAIN_MULT,UPGRADE_COST,FORTRESS_VALUE,CAPTURE_REWARD,CAPTURE_PENALTY} from '../data/board.js';
export {BOARD_LEN,CHECKPOINT_INDEX};
export {UPGRADE_COST};
import {resolveCombat} from './combat.js';

export function seedRng(seed){let a=seed>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function next(state){let a=state.rngState|0;a=a+0x6D2B79F5|0;state.rngState=a;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
const ri=(s,n)=>Math.floor(next(s)*n);
function shuffle(s,arr){for(let i=arr.length-1;i>0;i--){const j=ri(s,i+1);[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
const clone=s=>structuredClone(s);
export const PLAYER_DEFS=[
 {name:'你',style:'player',isAI:false,color:'#2563eb'},
 {name:'炎炎阿強',style:'aggressive',isAI:true,color:'#dc2626'},
 {name:'穩陣阿明',style:'collector',isAI:true,color:'#16a34a'},
 {name:'智將阿欣',style:'tactician',isAI:true,color:'#9333ea'},
];
export function createGame({seed=1,totalRounds=12,allAI=false,playerName='冒險者'}={}){
  const state={seed,rngState:seed>>>0||1,totalRounds,round:1,current:0,phase:'item',pendingSteps:null,pendingTile:null,lastRoll:null,lastPath:[],lastMover:null,lastItemUsed:null,lastCombat:null,pendingDefense:null,combatSeq:0,itemUsedThisTurn:false,feverEvent:null,log:[],finished:false,standings:null,instances:{},tiles:clone(BOARD_TILES),players:[]};
  PLAYER_DEFS.forEach((d,pi)=>{
    const uids=DECK_RECIPE.map((cardId,k)=>{const uid=`p${pi}-${k}-${cardId}`;state.instances[uid]={uid,cardId,owner:pi};return uid;});
    shuffle(state,uids);
    const hand=uids.splice(0,5);
    state.players.push({...d,name:pi===0?(String(playerName).trim()||'冒險者'):d.name,isAI:allAI?true:d.isAI,points:2000,pos:0,deck:uids,hand,skipNext:false,checkpointCleared:false,wins:0});
  });
  state.log.push(`對局開始：${totalRounds} 回合，每人 2,000 點、5 張手牌。`);
  return state;
}
export const cardOf=(s,uid)=>CARD_BY_ID[s.instances[uid].cardId];
export const FEVER_EVENTS={
 golden_start:{id:'golden_start',name:'🌟 黃金起點',desc:'過折返點返起點獎金 +400'},
 elemental_surge:{id:'elemental_surge',name:'⚡ 元素狂潮',desc:'屬性相剋倍率 ×1.45'},
 bounty_arena:{id:'bounty_arena',name:'💰 豪賭擂台',desc:'每次攻城成功額外 +200'},
};
export function isFinalFever(s){return !s.finished&&s.round>=s.totalRounds-2;}
export function ensureFeverEvent(s){
  if(isFinalFever(s)&&!s.feverEvent){
    const ids=Object.keys(FEVER_EVENTS);
    s.feverEvent=ids[ri(s,ids.length)];
    s.log.push(`🔥 終盤決戰時刻 FINAL FEVER！全場奇遇：${FEVER_EVENTS[s.feverEvent].name}（${FEVER_EVENTS[s.feverEvent].desc}），通行費 ×1.5！`);
  }
  return s;
}
export const startBonusFor=s=>(isFinalFever(s)&&s.feverEvent==='golden_start')?400:200;
export function drawCard(s,pi){const p=s.players[pi];if(p.hand.length>=6||!p.deck.length)return null;const uid=p.deck.shift();p.hand.push(uid);return uid;}
function returnToDeck(s,uid){if(!uid)return;const owner=s.instances[uid].owner;const p=s.players[owner];p.hand=p.hand.filter(x=>x!==uid);if(!p.deck.includes(uid))p.deck.push(uid);}
function removeFromHand(s,pi,uid){s.players[pi].hand=s.players[pi].hand.filter(x=>x!==uid);}
export function tollFor(s,tile){
  if(tile.owner==null)return 0;
  const n=s.tiles.filter(t=>t.type==='territory'&&t.owner===tile.owner&&t.element===tile.element).length;
  const base=FORTRESS_BASE_TOLL[tile.level||1]||150;
  const chain=CHAIN_MULT[Math.min(3,Math.max(1,n))]||1;
  const fever=isFinalFever(s)?1.5:1;
  return Math.round(base*chain*fever);
}
export function previewLanding(s,pi,steps,dir){
  let pos=s.players[pi].pos,passStart=false,passesStart=false,passesCheckpoint=false;
  let checkpointCleared=!!s.players[pi].checkpointCleared;const path=[];
  for(let k=0;k<steps;k++){pos=(pos+dir+BOARD_LEN)%BOARD_LEN;path.push(pos);
    if(pos===CHECKPOINT_INDEX){passesCheckpoint=true;checkpointCleared=true;}
    if(pos===0){passesStart=true;if(checkpointCleared){passStart=true;checkpointCleared=false;}}}
  const tile=s.tiles[pos];
  return {dir,steps,pos,path,passStart,passesStart,passesCheckpoint,checkpointCleared,startBonus:passStart?startBonusFor(s):0,tile,toll:tile.type==='territory'&&tile.owner!=null&&tile.owner!==pi?tollFor(s,tile):0};
}
export function rollDice(s0){const s=clone(s0);const roll=1+ri(s,6);s.lastRoll=roll;s.pendingSteps=roll;s.phase='direction';s.log.push(`${s.players[s.current].name} 擲出 ${roll} 點。`);return s;}
export function useItem(s0,uid,{steps=null,target=null}={}){
  const s=clone(s0),pi=s.current,p=s.players[pi],card=cardOf(s,uid);
  if(s.itemUsedThisTurn)throw new Error('本回合已使用道具');
  if(s.phase!=='item'||card.type!=='item'||!p.hand.includes(uid))throw new Error('invalid item use');
  s.itemUsedThisTurn=true;s.lastItemUsed=card.id;removeFromHand(s,pi,uid);
  if(card.id==='i_speed_boots'){const roll=1+ri(s,6);s.lastRoll=roll;s.pendingSteps=roll*2;s.phase='direction';s.log.push(`${p.name} 用疾風快靴：${roll}×2=${roll*2} 步。`);}
  else if(card.id==='i_wind_compass'){const n=Math.min(6,Math.max(1,steps||1));s.lastRoll=n;s.pendingSteps=n;s.phase='direction';s.log.push(`${p.name} 用精準風向儀：自選 ${n} 步。`);}
  else if(card.id==='i_mud_trap'){const t=target??((pi+1)%4);s.players[t].skipNext=true;s.log.push(`${p.name} 對 ${s.players[t].name} 放泥濘陷阱。`);returnToDeck(s,uid);return s;}
  else if(card.id==='i_eagle_whistle'){p.pos=0;p.points+=200;p.checkpointCleared=false;const drew=drawCard(s,pi);s.lastPath=[0];s.lastMover=pi;s.log.push(drew?`${p.name} 飛鷹召還返起點 +200 點並抽 1 張卡。`:`${p.name} 飛鷹召還返起點 +200 點，手牌已滿（6/6），未再抽卡。`);returnToDeck(s,uid);return endTurn(s);}
  returnToDeck(s,uid);return s;
}
export function chooseDirection(s0,dir,{deferLanding=false}={}){
  const s=clone(s0),pi=s.current,p=s.players[pi];
  if(s.phase!=='direction')throw new Error('not direction phase');
  const prev=previewLanding(s,pi,s.pendingSteps,dir);
  p.pos=prev.pos;s.lastPath=prev.path;s.lastMover=pi;p.checkpointCleared=prev.checkpointCleared;
  if(prev.passesCheckpoint)s.log.push(`${p.name} 經過 🚩 折返點，折返旗已啟動。`);
  if(prev.passStart){p.points+=prev.startBonus;s.log.push(`${p.name} 經過起點 +${prev.startBonus} 點${prev.startBonus>200?'（🌟 黃金起點）':''}。`);}
  else if(prev.passesStart)s.log.push(`${p.name} 未過折返點，經過起點不派 +200。`);
  s.log.push(`${p.name} ${dir>0?'順時針 ↻':'逆時針 ↺'} 行 ${prev.steps} 步到「${prev.tile.name}」。`);
  s.pendingSteps=null;s.pendingTile=prev.pos;
  if(deferLanding){s.phase='landing';return s;}
  return settleLanding(s);
}
function settleLanding(s){
  const pi=s.current,p=s.players[pi],tile=s.tiles[p.pos];
  if(tile.type==='start')return endTurn(s);
  if(tile.type==='supply'){p.points+=120;const drew=drawCard(s,pi);s.log.push(drew?`${p.name} 補給驛站 +120 點並抽 1 張卡。`:`${p.name} 補給驛站 +120 點，手牌已滿（6/6），未再抽卡。`);return endTurn(s);}
  if(tile.type==='quiz'){s.phase='quiz';return s;}
  if(tile.owner==null){s.phase='occupy';return s;}
  if(tile.owner===pi){s.phase='own';return s;}
  s.phase='enemy';return s;
}
export function resolveQuiz(s0,success){const s=clone(s0),p=s.players[s.current];if(s.phase!=='quiz')throw new Error('not quiz');p.points+=success?180:-100;s.log.push(`${p.name} 智能地域${success?'過關 +180':'失敗 -100'} 點。`);return endTurn(s);}
export function occupy(s0,uid=null){const s=clone(s0),pi=s.current,p=s.players[pi],tile=s.tiles[p.pos];if(s.phase!=='occupy')throw new Error('not occupy');if(uid){if(cardOf(s,uid).type!=='character')throw new Error('need character');removeFromHand(s,pi,uid);tile.owner=pi;tile.guardianUid=uid;tile.level=1;p.points+=50;s.log.push(`${p.name} 派 ${cardOf(s,uid).name} 佔領「${tile.name}」+50 拓荒獎分。`);}else s.log.push(`${p.name} 放棄佔領「${tile.name}」。`);return endTurn(s);}
export function ownTerritory(s0,action,uid=null){const s=clone(s0),pi=s.current,p=s.players[pi],tile=s.tiles[p.pos];if(s.phase!=='own')throw new Error('not own');
  if(action==='upgrade'){
    const level=tile.level||1;
    if(level>=3)throw new Error('要塞已達最高 Lv3');
    const cost=UPGRADE_COST[level];
    if(p.points<cost)throw new Error(`點數不足，升級需要 ${cost} 點`);
    p.points-=cost;tile.level=level+1;
    s.log.push(`${p.name} 花 ${cost} 點將「${tile.name}」升級為 Lv${tile.level} 要塞！`);
    return endTurn(s);
  }if(action==='swap'&&uid){if(cardOf(s,uid).type!=='character'||!p.hand.includes(uid))throw new Error('need character in hand');const old=tile.guardianUid;removeFromHand(s,pi,uid);tile.guardianUid=uid;if(old)p.hand.push(old);s.log.push(`${p.name} 更換「${tile.name}」駐守角色。`);}else{p.points+=80;s.log.push(`${p.name} 領取「${tile.name}」收益 +80 點。`);}return endTurn(s);}
export function payToll(s0){const s=clone(s0),pi=s.current,p=s.players[pi],tile=s.tiles[p.pos];if(s.phase!=='enemy')throw new Error('not enemy');const toll=tollFor(s,tile);p.points-=toll;s.players[tile.owner].points+=toll;s.log.push(`${p.name} 繳付通行費 ${toll} 點俾 ${s.players[tile.owner].name}。`);return endTurn(s);}
function startCombat(s,attackerUid,{attackerSpiritUid=null,attackerSupportUid=null,defenderSpiritUid=null,defenderSupportUid=null}={}){
  const pi=s.current,p=s.players[pi],tile=s.tiles[p.pos],defenderPi=tile.owner;
  const toll=tollFor(s,tile);
  const result=resolveCombat({attacker:cardOf(s,attackerUid),defender:cardOf(s,tile.guardianUid),
    attackerSpirit:attackerSpiritUid?cardOf(s,attackerSpiritUid):null,defenderSpirit:defenderSpiritUid?cardOf(s,defenderSpiritUid):null,
    attackerSupport:attackerSupportUid?cardOf(s,attackerSupportUid):null,defenderSupport:defenderSupportUid?cardOf(s,defenderSupportUid):null,tileElement:tile.element,
    fortressLevel:tile.level||1,elementMult:(isFinalFever(s)&&s.feverEvent==='elemental_surge')?1.45:1.2});
  s.combatSeq=(s.combatSeq||0)+1;
  const involvesHuman=pi===0||defenderPi===0;
  s.lastCombat={...result,id:s.combatSeq,attackerUid,defenderUid:tile.guardianUid,attackerPi:pi,defenderPi,tileIndex:tile.index,tileLevel:tile.level||1,toll,
    attackerSpiritUid,defenderSpiritUid,attackerSupportUid,defenderSupportUid,applied:!involvesHuman};
  s.phase='combatDone';
  if(!involvesHuman)applyCombatResult(s);
  return s;
}
function returnLoserCard(s,uid){
  // otter passive: back to hand if room +100 consolation, else deck bottom
  if(!uid)return;
  const owner=s.instances[uid].owner,p=s.players[owner];
  removeFromHand(s,owner,uid);
  if(cardOf(s,uid).id==='c_water_otter'){
    p.points+=100;
    if(p.hand.length<6&&!p.hand.includes(uid)){p.hand.push(uid);s.log.push(`⚡踏浪回手：${p.name} 嘅浪濤水獺返回手牌，+100 安慰金。`);return;}
    s.log.push(`⚡踏浪回手：${p.name} 手牌已滿，浪濤水獺回牌庫底，+100 安慰金。`);
  }
  if(!p.deck.includes(uid))p.deck.push(uid);
}
function applyCombatResult(s){
  const c=s.lastCombat;if(!c||c.applied)return s;
  const tile=s.tiles[c.tileIndex],p=s.players[c.attackerPi],defenderPi=c.defenderPi;
  const level=c.tileLevel||tile.level||1;
  removeFromHand(s,c.attackerPi,c.attackerUid);
  [c.attackerSpiritUid,c.attackerSupportUid,c.defenderSpiritUid,c.defenderSupportUid].forEach(u=>{if(u)returnToDeck(s,u);});
  if(c.winner==='attacker'){
    const oldGuardian=tile.guardianUid;
    let reward=Math.round((CAPTURE_REWARD[level]||150)*(isFinalFever(s)?1.5:1));
    if(isFinalFever(s)&&s.feverEvent==='bounty_arena')reward+=200;
    const penalty=CAPTURE_PENALTY[level]||100;
    tile.owner=c.attackerPi;tile.guardianUid=c.attackerUid;tile.level=1;
    p.points+=reward;s.players[defenderPi].points-=penalty;p.wins++;
    s.log.push(`${p.name} 攻破 Lv${level} 要塞奪得「${tile.name}」+${reward}，地主 -${penalty}，要塞重置 Lv1。`);
    if(cardOf(s,c.attackerUid).id==='c_fire_fox'){
      p.points+=150;s.players[defenderPi].points-=150;
      s.log.push(`⚡劫財火狐：${p.name} 額外搶奪守方 150 點。`);
    }
    returnLoserCard(s,oldGuardian);
  }else{
    p.points-=c.toll;s.players[defenderPi].points+=c.toll;s.players[defenderPi].wins++;
    s.log.push(`${s.players[defenderPi].name} 守住 Lv${level} 要塞「${tile.name}」，${p.name} 支付通行費 ${c.toll}。`);
    returnLoserCard(s,c.attackerUid);
  }
  c.applied=true;return s;
}
export function attackTerritory(s0,attackerUid,{attackerSpiritUid=null,attackerSupportUid=null,defenderSpiritUid=null,defenderSupportUid=null}={}){
  const s=clone(s0),pi=s.current,p=s.players[pi],tile=s.tiles[p.pos],defenderPi=tile.owner;
  if(s.phase!=='enemy')throw new Error('not enemy');
  if(cardOf(s,attackerUid).type!=='character'||!p.hand.includes(attackerUid))throw new Error('need character');
  if(defenderPi===0&&!s.players[0].isAI){
    s.pendingDefense={attackerPi:pi,attackerUid,attackerSpiritUid,attackerSupportUid,tileIndex:tile.index,defenderPi};
    s.phase='defend';
    s.log.push(`⚔️ ${p.name} 攻打 ${s.players[0].name} 嘅「${tile.name}」，等待防守準備。`);
    return s;
  }
  if(s.players[defenderPi].isAI&&!defenderSpiritUid)defenderSpiritUid=s.players[defenderPi].hand.find(u=>cardOf(s,u).type==='spirit')||null;
  if(s.players[defenderPi].isAI&&!defenderSupportUid)defenderSupportUid=s.players[defenderPi].hand.find(u=>cardOf(s,u).type==='support')||null;
  return startCombat(s,attackerUid,{attackerSpiritUid,attackerSupportUid,defenderSpiritUid,defenderSupportUid});
}
export function resolveDefense(s0,{defenderSpiritUid=null,defenderSupportUid=null}={}){
  const s=clone(s0);
  if(s.phase!=='defend'||!s.pendingDefense)throw new Error('not defend');
  const pd=s.pendingDefense;
  if(defenderSpiritUid&&(cardOf(s,defenderSpiritUid).type!=='spirit'||!s.players[0].hand.includes(defenderSpiritUid)))throw new Error('invalid defender spirit');
  if(defenderSupportUid&&(cardOf(s,defenderSupportUid).type!=='support'||!s.players[0].hand.includes(defenderSupportUid)))throw new Error('invalid defender support');
  s.pendingDefense=null;
  return startCombat(s,pd.attackerUid,{attackerSpiritUid:pd.attackerSpiritUid,attackerSupportUid:pd.attackerSupportUid,defenderSpiritUid,defenderSupportUid});
}
export function finishCombat(s0){const s=clone(s0);if(s.phase!=='combatDone')throw new Error('not combatDone');applyCombatResult(s);return endTurn(s);}
export function endTurn(s0){
  const s=s0;s.pendingTile=null;s.pendingDefense=null;s.phase='item';
  if(s.current===3){s.round++;s.current=0;}else s.current++;
  if(s.round>s.totalRounds){s.finished=true;s.phase='finished';s.standings=finalStandings(s);s.log.push('對局結束，傳說之王誕生！');return s;}
  return beginTurn(s);
}
export function beginTurn(s0){
  let s=ensureFeverEvent(s0);
  // skip handling may chain
  for(let guard=0;guard<8;guard++){
    const p=s.players[s.current];
    if(p.skipNext){p.skipNext=false;s.log.push(`${p.name} 中泥濘陷阱，暫停一回合。`);
      if(s.current===3){s.round++;s.current=0;}else s.current++;
      if(s.round>s.totalRounds){s.finished=true;s.phase='finished';s.standings=finalStandings(s);return s;}
      ensureFeverEvent(s);continue;}
    s.itemUsedThisTurn=false;drawCard(s,s.current);s.phase='item';return s;
  }
  return s;
}
export function finalStandings(s){
  return s.players.map((p,pi)=>{
    const lands=s.tiles.filter(t=>t.type==='territory'&&t.owner===pi);
    const landScore=lands.reduce((sum,t)=>sum+(FORTRESS_VALUE[t.level||1]||200)+(t.guardianUid&&cardOf(s,t.guardianUid).element===t.element?100:0),0);
    return {player:pi,name:p.name,points:p.points,lands:lands.length,landScore,wins:p.wins,total:p.points+landScore};
  }).sort((a,b)=>b.total-a.total);
}
export function totalCards(s,pi){const p=s.players[pi];return p.deck.length+p.hand.length+s.tiles.filter(t=>t.guardianUid&&s.instances[t.guardianUid].owner===pi).length;}
// ---- AI ----
function bestCharacter(s,pi,tile=null){const chars=s.players[pi].hand.filter(u=>cardOf(s,u).type==='character');if(!chars.length)return null;
  const score=u=>{const c=cardOf(s,u);let v=c.hp+c.atk*1.4+c.def+c.spd*3;if(tile&&c.element===tile.element)v+=40;return v;};
  return chars.sort((a,b)=>score(b)-score(a))[0];}
export function aiPrepareMove(s0){
  let s=clone(s0);const pi=s.current,p=s.players[pi];
  s.lastItemUsed=null;
  const items=p.hand.filter(u=>cardOf(s,u).type==='item');
  const style=p.style;
  if(items.length&&(style==='tactician'||next(s)<0.45)){
    const uid=items[0],card=cardOf(s,uid);
    if(card.id==='i_mud_trap'){const target=s.players.map((x,i)=>[x.points,i]).filter(([,i])=>i!==pi).sort((a,b)=>b[0]-a[0])[0][1];s=useItem(s,uid,{target});}
    else if(card.id==='i_wind_compass'){s=useItem(s,uid,{steps:1+ri(s,6)});}
    else{s=useItem(s,uid);if(s.finished||s.current!==pi)return s;}
  }
  if(s.phase==='item')s=rollDice(s);
  if(s.phase==='direction'){
    const opts=[1,-1].map(d=>previewLanding(s,pi,s.pendingSteps,d));
    const value=o=>{let v=o.passStart?(o.startBonus||200):0;const t=o.tile;
      if(t.type==='territory'){if(t.owner==null)v+=style==='collector'&&s.tiles.some(x=>x.owner===pi&&x.element===t.element)?260:180;else if(t.owner===pi)v+=80;else v+=style==='aggressive'?60:-o.toll;}
      if(t.type==='quiz')v+=70;if(t.type==='supply')v+=120;return v;};
    const dir=value(opts[0])>=value(opts[1])?1:-1;
    s=chooseDirection(s,dir,{deferLanding:true});
  }
  return s;
}
// AI three-beat director key: phase deliberately excluded so item->landing
// transition does not cancel the running director effect.
export function aiTurnDirectorKey(game,screen){
  return game&&screen==='game'&&!game.finished&&game.current!==0&&(game.phase==='item'||game.phase==='landing')
    ?`${game.seed}|${game.round}|${game.current}`:null;
}
export function aiTakeTurn(s0){return aiResolveLanding(aiPrepareMove(s0));}
export function aiResolveLanding(s0){
  let s=clone(s0);
  if(s.phase==='landing')s=settleLanding(s);
  const pi=s.current,p=s.players[pi],tile=s.tiles[p.pos];
  if(s.phase==='quiz')return resolveQuiz(s,next(s)<0.65);
  if(s.phase==='occupy'){const uid=bestCharacter(s,pi,tile);return occupy(s,uid);}
  if(s.phase==='own'){
    const level=tile.level||1,cost=UPGRADE_COST[level];
    const prob={collector:0.75,tactician:0.55,aggressive:0.45,player:0.5}[p.style]??0.5;
    if(level<3&&p.points>=cost+400&&next(s)<prob)return ownTerritory(s,'upgrade');
    return ownTerritory(s,'gain');
  }
  if(s.phase==='enemy'){
    const uid=bestCharacter(s,pi,tile);
    const aggressive=p.style==='aggressive'||p.style==='player';
    if(uid&&(aggressive||next(s)<0.5)){
      const spirit=p.hand.find(u=>cardOf(s,u).type==='spirit')||null;
      const support=p.hand.find(u=>cardOf(s,u).type==='support')||null;
      s=attackTerritory(s,uid,{attackerSpiritUid:spirit,attackerSupportUid:support});
      if(s.phase==='defend')return s;
      return finishCombat(s);
    }
    return payToll(s);
  }
  if(s.phase==='defend')return s;
  if(s.phase==='combatDone')return finishCombat(s);
  return s;
}
export function simulateFullGame(seed=1,totalRounds=12){
  let s=createGame({seed,totalRounds,allAI:true});
  // first player also draws at game start? spec: each turn draw 1; starting hand 5 then turn draw
  s=beginTurn(s);
  let guard=0;
  while(!s.finished&&guard++<500){s=aiTakeTurn(s);}
  return s;
}
