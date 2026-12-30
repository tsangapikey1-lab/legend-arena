const T=(index,element,name)=>({index,type:'territory',element,name,owner:null,guardianUid:null,level:0});
export const BOARD_TILES = [
 {index:0,type:'start',name:'起點營地',owner:null,guardianUid:null,level:0},
 T(1,'fire','赤焰丘'),T(2,'water','碧波灣'),{index:3,type:'supply',name:'補給驛站',owner:null,guardianUid:null,level:0},
 T(4,'wind','疾風原'),T(5,'forest','翠森徑'),{index:6,type:'quiz',name:'智能地域',owner:null,guardianUid:null,level:0},
 T(7,'water','潮汐港'),T(8,'forest','苔影林'),T(9,'fire','熔岩口'),
 {index:10,type:'supply',name:'補給驛站',owner:null,guardianUid:null,level:0},T(11,'wind','雷鳴嶺'),
 {index:12,type:'quiz',name:'智能地域',owner:null,guardianUid:null,level:0},T(13,'forest','古木庭'),T(14,'fire','炎陽台'),
 T(15,'water','深海門'),T(16,'wind','雲端橋'),{index:17,type:'quiz',name:'智能地域',owner:null,guardianUid:null,level:0},
 T(18,'forest','螢火谷'),T(19,'water','星湖畔'),{index:20,type:'supply',name:'補給驛站',owner:null,guardianUid:null,level:0},
 T(21,'fire','紅蓮峰'),T(22,'wind','旋風塔'),{index:23,type:'quiz',name:'智能地域',owner:null,guardianUid:null,level:0},
];
export const TOLL_BY_COUNT = {1:150,2:220,3:320,4:450}; // legacy v0.2.0, superseded by fortress formula
export const FORTRESS_BASE_TOLL={1:150,2:350,3:650};
export const CHAIN_MULT={1:1.0,2:1.3,3:1.65,4:2.1};
export const UPGRADE_COST={1:250,2:450}; // cost from level -> level+1
export const FORTRESS_VALUE={1:200,2:450,3:800};
export const CAPTURE_REWARD={1:150,2:300,3:500};
export const CAPTURE_PENALTY={1:100,2:150,3:250};
