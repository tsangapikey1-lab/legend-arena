const T=(index,element,name)=>({index,type:'territory',element,name,owner:null,guardianUid:null});
export const BOARD_TILES = [
 {index:0,type:'start',name:'起點營地',owner:null,guardianUid:null},
 T(1,'fire','赤焰丘'),T(2,'water','碧波灣'),{index:3,type:'supply',name:'補給驛站',owner:null,guardianUid:null},
 T(4,'wind','疾風原'),T(5,'forest','翠森徑'),{index:6,type:'quiz',name:'智能地域',owner:null,guardianUid:null},
 T(7,'water','潮汐港'),T(8,'forest','苔影林'),T(9,'fire','熔岩口'),
 {index:10,type:'supply',name:'補給驛站',owner:null,guardianUid:null},T(11,'wind','雷鳴嶺'),
 {index:12,type:'quiz',name:'智能地域',owner:null,guardianUid:null},T(13,'forest','古木庭'),T(14,'fire','炎陽台'),
 T(15,'water','深海門'),T(16,'wind','雲端橋'),{index:17,type:'quiz',name:'智能地域',owner:null,guardianUid:null},
 T(18,'forest','螢火谷'),T(19,'water','星湖畔'),{index:20,type:'supply',name:'補給驛站',owner:null,guardianUid:null},
 T(21,'fire','紅蓮峰'),T(22,'wind','旋風塔'),{index:23,type:'quiz',name:'智能地域',owner:null,guardianUid:null},
];
export const TOLL_BY_COUNT = {1:150,2:220,3:320,4:450};
