export const BEATS = {fire:'forest',forest:'wind',wind:'water',water:'fire'};
export function elementMultiplier(atkEl,defEl,mult=1.2){return BEATS[atkEl]===defEl?mult:1;}
const passiveName=st=>st?.passive?.name||'';
// Damage order: spec base formula (dragon pierce halves defender DEF first)
// -> element mult -> eagle/shark x1.3 -> flat lion/mantis/griffin -> beetle cut.
export function computeDamage(attacker,defender,{round=1,elementMult=1.2,defenderHp=null,defenderMaxHp=null}={}){
  const passives=[];let def=defender.def;
  if(attacker.id==='c_fire_dragon'){def=Math.floor(def*0.5);passives.push('⚡龍炎貫穿');}
  const base=Math.max(5,attacker.atk-Math.floor(def*0.6));
  const speedBonus=attacker.spd>defender.spd?(attacker.spd-defender.spd)*3:0;
  const mult=elementMultiplier(attacker.element,defender.element,elementMult);
  let damage=Math.max(5,Math.floor((base+speedBonus)*mult));
  if(attacker.id==='c_wind_eagle'&&round===1&&attacker.spd>defender.spd){damage=Math.floor(damage*1.3);passives.push('⚡疾風俯衝');}
  const curHp=defenderHp??defender.hp,maxHp=defenderMaxHp??defender.maxHp??defender.hp;
  if(attacker.id==='c_water_shark'&&curHp<maxHp*0.5){damage=Math.floor(damage*1.3);passives.push('⚡嗜血狂潮');}
  if(attacker.id==='c_fire_lion'&&round===1){damage+=15;passives.push('⚡猛獅咆哮');}
  if(attacker.id==='c_forest_mantis'&&round>=2){damage+=12;passives.push('⚡連斬秘劍');}
  if(attacker.id==='c_wind_griffin'){damage+=8;passives.push('⚡雷霆追擊');}
  if(defender.id==='c_forest_beetle'&&round===1){damage=Math.max(1,Math.floor(damage*0.6));passives.push('⚡鋼甲鐵壁');}
  return {damage,base,speedBonus,mult,passives};
}
export function effectiveStats(card,{spirit=null,support=null,opponentSupport=null,tileElement=null,fortressLevel=0,opponent=null}={}){
  const st={...card,maxHp:card.hp};
  if(spirit){st.hp+=spirit.hp;st.maxHp+=spirit.hp;st.atk+=spirit.atk;st.def+=spirit.def;st.spd+=spirit.spd;}
  if(support?.mods){st.hp+=support.mods.hp||0;st.maxHp+=support.mods.hp||0;st.atk+=support.mods.atk||0;st.def+=support.mods.def||0;}
  const terrain=!!tileElement&&card.element===tileElement;
  if(terrain){st.hp+=15;st.maxHp+=15;st.atk+=10;}
  if(fortressLevel>=2){st.hp+=20;st.maxHp+=20;}
  if(fortressLevel>=3){st.hp+=20;st.maxHp+=20;st.atk+=10;}
  if(support?.mods?.fury)st.atk=Math.floor(st.atk*1.5);
  if(opponentSupport?.mods?.mist)st.atk=Math.floor(st.atk*0.6);
  st.stagDebuff=false;
  if(opponent?.id==='c_forest_stag'){st.def=Math.floor(st.def*0.6);st.stagDebuff=true;}
  st.terrain=terrain;st.fortressLevel=fortressLevel;
  return st;
}
export function resolveCombat({attacker,defender,attackerSpirit=null,defenderSpirit=null,attackerSupport=null,defenderSupport=null,tileElement=null,fortressLevel=1,elementMult=1.2}){
  const A=effectiveStats(attacker,{spirit:attackerSpirit,support:attackerSupport,opponentSupport:defenderSupport,tileElement,opponent:defender});
  const D=effectiveStats(defender,{spirit:defenderSpirit,support:defenderSupport,opponentSupport:attackerSupport,tileElement,fortressLevel,opponent:attacker});
  const log=[];let aHp=A.hp,dHp=D.hp,winner=null;
  const defenderFirst=defender.id==='c_wind_hound'&&D.spd>A.spd;
  const firstSide=defenderFirst?'defender':'attacker';
  const sides=defenderFirst?['defender','attacker']:['attacker','defender'];
  for(let round=1;round<=10&&!winner;round++){
    for(const side of sides){
      const atkSide=side==='attacker';
      const atk=atkSide?A:D,def=atkSide?D:A;
      const hit=computeDamage(atk,def,{round,elementMult,defenderHp:atkSide?dHp:aHp,defenderMaxHp:def.maxHp});
      if(atkSide)dHp=Math.max(0,dHp-hit.damage);else aHp=Math.max(0,aHp-hit.damage);
      let reflect=0;
      if(def.id==='c_water_turtle'){
        reflect=Math.max(1,Math.floor(hit.damage*0.25));
        if(atkSide)aHp=Math.max(0,aHp-reflect);else dHp=Math.max(0,dHp-reflect);
        hit.passives.push(`⚡玄晶反甲 -${reflect}`);
      }
      log.push({round,side,damage:hit.damage,mult:hit.mult,speedBonus:hit.speedBonus,passives:hit.passives,reflect,attackerHp:aHp,defenderHp:dHp});
      if(aHp<=0&&dHp<=0){winner=atkSide?'defender':'attacker';break;}
      if(dHp<=0){winner='attacker';break;}
      if(aHp<=0){winner='defender';break;}
    }
  }
  if(!winner)winner='defender';
  return {winner,log,attackerStats:A,defenderStats:D,attackerHp:aHp,defenderHp:dHp,firstSide,attackerPassive:passiveName(A),defenderPassive:passiveName(D)};
}
