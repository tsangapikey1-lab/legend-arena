export const ELEMENTS = {
  fire: { label: '火', color: '#dc2626', bg: '#fee2e2' },
  water: { label: '水', color: '#2563eb', bg: '#dbeafe' },
  wind: { label: '風', color: '#ca8a04', bg: '#fef9c3' },
  forest: { label: '森', color: '#16a34a', bg: '#dcfce7' },
};
const c = (id,name,element,stars,hp,atk,def,spd)=>({id,name,type:'character',element,stars,hp,atk,def,spd,img:`./cards/${id}.webp`});
const s = (id,name,hp,atk,def,spd)=>({id,name,type:'spirit',level:1,stars:1,hp,atk,def,spd,img:`./cards/${id}.webp`,effect:`附身：HP+${hp} ATK+${atk} DEF+${def}${spd?` SPD+${spd}`:''}`});
const i = (id,name,stars,effect)=>({id,name,type:'item',stars,effect,img:`./cards/${id}.webp`});
const a = (id,name,stars,effect,mods={})=>({id,name,type:'support',stars,effect,mods,img:`./cards/${id}.webp`});
export const CARDS = [
 c('c_fire_fox','烈焰赤狐','fire',2,50,35,10,6),c('c_fire_lion','炎鬃獅王','fire',3,70,45,15,4),c('c_fire_dragon','紅蓮霸龍','fire',5,95,55,20,5),
 c('c_water_otter','浪濤水獺','water',2,55,25,15,6),c('c_water_shark','碧海戰鯊','water',3,75,40,15,5),c('c_water_turtle','蒼穹玄龜','water',4,90,30,25,2),
 c('c_wind_hound','疾電獵犬','wind',2,50,30,10,7),c('c_wind_eagle','風暴巨鷹','wind',4,70,40,15,5),c('c_wind_griffin','雷翼獅鷲','wind',4,80,45,15,6),
 c('c_forest_mantis','翠刃螳螂','forest',2,55,35,10,6),c('c_forest_beetle','重甲獨角仙','forest',3,75,35,25,3),c('c_forest_stag','鋼角鍬形蟲','forest',4,85,45,20,4),
 s('s_star_unicorn','星光獨角獸',15,15,10,0),s('s_ember_sprite','赤炎火靈',10,25,0,0),s('s_aqua_sylph','碧波水靈',25,5,15,0),s('s_gale_pixie','青風精靈',10,15,5,3),
 i('i_speed_boots','疾風快靴',1,'今轉擲骰步數 ×2（2–12 步）'),i('i_wind_compass','精準風向儀',2,'自選今轉行 1 至 6 步'),i('i_mud_trap','泥濘陷阱',2,'指定 1 名對手下回合暫停行動一次'),i('i_eagle_whistle','飛鷹召還哨',3,'不擲骰，飛返起點 +200 點並抽 1 張卡'),
 a('a_guardian_staff','守護之杖',4,'己方 HP+30、ATK+20',{hp:30,atk:20}),a('a_mist_candle','迷霧蠟燭',3,'令敵方今場攻擊力降至 60%',{mist:true}),a('a_fury_potion','狂戰藥水',3,'己方今場攻擊力 ×1.5',{fury:true}),a('a_iron_shield','鐵壁符文盾',2,'己方 DEF+25、HP+15',{def:25,hp:15}),
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(x=>[x.id,x]));
export const DECK_RECIPE = [
 ...CARDS.filter(x=>x.type==='character').map(x=>x.id),
 'c_fire_fox','c_water_otter','c_wind_hound','c_forest_mantis','c_fire_lion','c_water_shark',
 ...CARDS.filter(x=>x.type!=='character').map(x=>x.id),
];
export const TYPE_LABEL = {character:'角色卡',spirit:'精靈卡',item:'道具卡',support:'輔助卡'};
