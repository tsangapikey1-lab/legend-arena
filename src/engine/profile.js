// Lightweight localStorage adventurer record. Storage injectable for tests.
export const COIN_BY_RANK={1:300,2:180,3:100,4:60};
const KEY='legend-arena-profile-v1';
export function titleForCrowns(crowns){
  if(crowns>=10)return '👑 傳說之王';
  if(crowns>=6)return '黃金統領';
  if(crowns>=3)return '白銀戰將';
  if(crowns>=1)return '青銅騎士';
  return '見習冒險者';
}
function defaultStorage(){try{return typeof localStorage!=='undefined'?localStorage:null;}catch{return null;}}
export function loadProfile(storage=defaultStorage()){
  const base={coins:0,games:0,crowns:0};
  try{const raw=storage?.getItem(KEY);if(raw){const p=JSON.parse(raw);
    return {...base,coins:+p.coins||0,games:+p.games||0,crowns:+p.crowns||0};}}catch{}
  return base;
}
export function recordGameResult(rank,storage=defaultStorage()){
  const p=loadProfile(storage);
  p.coins+=COIN_BY_RANK[rank]||0;p.games+=1;if(rank===1)p.crowns+=1;
  try{storage?.setItem(KEY,JSON.stringify(p));}catch{}
  return {...p,title:titleForCrowns(p.crowns),earned:COIN_BY_RANK[rank]||0};
}
export function profileWithTitle(storage=defaultStorage()){
  const p=loadProfile(storage);return {...p,title:titleForCrowns(p.crowns)};
}
