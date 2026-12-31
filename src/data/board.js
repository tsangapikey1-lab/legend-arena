const T=(index,element,name)=>({index,type:'territory',element,name,owner:null,guardianUid:null,level:0});
const S=(index,type,name)=>({index,type,name,owner:null,guardianUid:null,level:0});
// v0.3.0: 20-tile 6x6 diamond ring. Tile 0 south gate, Tile 10 north checkpoint.
export const BOARD_TILES = [
 S(0,'start','起點營地'),
 T(1,'fire','赤焰丘'),T(2,'water','碧波灣'),S(3,'supply','補給驛站'),
 T(4,'wind','疾風原'),T(5,'forest','翠森徑'),S(6,'quiz','智能地域'),
 T(7,'fire','熔岩口'),T(8,'water','潮汐港'),T(9,'forest','苔影林'),
 S(10,'quiz','智能地域'),T(11,'wind','雷鳴嶺'),S(12,'supply','補給驛站'),
 T(13,'fire','紅蓮峰'),T(14,'forest','古木庭'),T(15,'water','深海門'),
 S(16,'quiz','智能地域'),T(17,'wind','雲端橋'),S(18,'supply','補給驛站'),
 S(19,'quiz','智能地域'),
];
export const BOARD_LEN = BOARD_TILES.length; // 20
export const CHECKPOINT_INDEX = 10;
export const FORTRESS_BASE_TOLL={1:150,2:350,3:650};
export const CHAIN_MULT={1:1.0,2:1.4,3:2.0}; // 3 same-color = monopoly
export const UPGRADE_COST={1:250,2:450};
export const FORTRESS_VALUE={1:200,2:450,3:800};
export const CAPTURE_REWARD={1:150,2:300,3:500};
export const CAPTURE_PENALTY={1:100,2:150,3:250};
