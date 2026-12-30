export const BEATS = {fire:'forest',forest:'wind',wind:'water',water:'fire'};
export function elementMultiplier(atkEl,defEl){return BEATS[atkEl]===defEl?1.2:1;}
export function computeDamage(attacker,defender){
  const base=Math.max(5,attacker.atk-Math.floor(defender.def*0.6));
  const speedBonus=attacker.spd>defender.spd?(attacker.spd-defender.spd)*3:0;
  const mult=elementMultiplier(attacker.element,defender.element);
  return {damage:Math.max(5,Math.floor((base+speedBonus)*mult)),base,speedBonus,mult};
}
export function effectiveStats(card,{spirit=null,support=null,opponentSupport=null,tileElement=null}={}){
  const st={...card,maxHp:card.hp};
  if(spirit){st.hp+=spirit.hp;st.maxHp+=spirit.hp;st.atk+=spirit.atk;st.def+=spirit.def;st.spd+=spirit.spd;}
  if(support?.mods){st.hp+=support.mods.hp||0;st.maxHp+=support.mods.hp||0;st.atk+=support.mods.atk||0;st.def+=support.mods.def||0;}
  const terrain=!!tileElement&&card.element===tileElement;
  if(terrain){st.hp+=15;st.maxHp+=15;st.atk+=10;}
  if(support?.mods?.fury)st.atk=Math.floor(st.atk*1.5);
  if(opponentSupport?.mods?.mist)st.atk=Math.floor(st.atk*0.6);
  st.terrain=terrain;
  return st;
}
export function resolveCombat({attacker,defender,attackerSpirit=null,defenderSpirit=null,attackerSupport=null,defenderSupport=null,tileElement=null}){
  const A=effectiveStats(attacker,{spirit:attackerSpirit,support:attackerSupport,opponentSupport:defenderSupport,tileElement});
  const D=effectiveStats(defender,{spirit:defenderSpirit,support:defenderSupport,opponentSupport:attackerSupport,tileElement});
  const log=[];let aHp=A.hp,dHp=D.hp,winner=null;
  for(let round=1;round<=10;round++){
    let hit=computeDamage(A,D);dHp=Math.max(0,dHp-hit.damage);
    log.push({round,side:'attacker',damage:hit.damage,mult:hit.mult,speedBonus:hit.speedBonus,attackerHp:aHp,defenderHp:dHp});
    if(dHp<=0){winner='attacker';break;}
    hit=computeDamage(D,A);aHp=Math.max(0,aHp-hit.damage);
    log.push({round,side:'defender',damage:hit.damage,mult:hit.mult,speedBonus:hit.speedBonus,attackerHp:aHp,defenderHp:dHp});
    if(aHp<=0){winner='defender';break;}
  }
  if(!winner)winner='defender';
  return {winner,log,attackerStats:A,defenderStats:D,attackerHp:aHp,defenderHp:dHp};
}
