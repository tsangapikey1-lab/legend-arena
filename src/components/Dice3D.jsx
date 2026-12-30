import React from 'react';
// Pure CSS 3D ivory-and-gold die. Faces: 1 front, 6 back, 3 right, 4 left, 2 top, 5 bottom.
const ROT={1:'rotateX(0deg) rotateY(0deg)',2:'rotateX(-90deg) rotateY(0deg)',3:'rotateX(0deg) rotateY(-90deg)',
  4:'rotateX(0deg) rotateY(90deg)',5:'rotateX(90deg) rotateY(0deg)',6:'rotateX(0deg) rotateY(180deg)'};
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const FACES=[[1,'translateZ(28px)'],[6,'rotateY(180deg) translateZ(28px)'],[3,'rotateY(90deg) translateZ(28px)'],
  [4,'rotateY(-90deg) translateZ(28px)'],[2,'rotateX(90deg) translateZ(28px)'],[5,'rotateX(-90deg) translateZ(28px)']];
export default function Dice3D({value=1,rolling=false,steps=null}){
  const v=Math.min(6,Math.max(1,value||1));
  return <div className="relative grid place-items-center" aria-label={`骰仔 ${v} 點`}>
    {rolling&&<span className="dice-sparkles" aria-hidden="true">✨⭐✨</span>}
    <div className="dice-scene">
      <div className={`dice-cube ${rolling?'dice-rolling':''}`} style={{transform:rolling?undefined:ROT[v]}}>
        {FACES.map(([n,t])=><div key={n} className="dice-face" style={{transform:t}}>
          {Array.from({length:9},(_,i)=><span key={i} className={PIPS[n].includes(i)?'dice-pip':'dice-pip dice-pip-off'}/>)}
        </div>)}
      </div>
    </div>
    {steps!=null&&steps!==v&&<span className="absolute -bottom-2 whitespace-nowrap rounded-full bg-amber-400 border border-amber-700 px-2 py-0.5 text-[11px] font-black text-amber-950 shadow">{v} ×2 = {steps} 步</span>}
  </div>;
}
