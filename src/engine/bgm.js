// Pure Web Audio BGM: board 124 BPM, battle/final-fever 144 BPM. Node-safe.
export const BGM_BPM={board:124,battle:144};
const NOTES={C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25,G5:783.99,A3:220,F3:174.61,G3:196,E3:164.81};
const MELODY={
 board:['C5','E5','G5','E5','A4','C5','E5','D5','B4','D5','G5','D5','C5','E5','D5','C5'],
 battle:['A3','A3','C5','A3','F3','F3','A4','F3','G3','G3','B4','G3','E3','E3','G4','A4'],
};
let ctx=null,timer=null,step=0,nextTime=0,mode='board',enabled=true;
export const isBgmEnabled=()=>enabled;
export function setBgmMode(m){if(m==='board'||m==='battle')mode=m;}
export function setBgmEnabled(v){enabled=!!v;if(!enabled)stopBgm();else startBgm();}
export function stopBgm(){if(timer){clearInterval(timer);timer=null;}}
export function startBgm(){
  if(!enabled||typeof window==='undefined'||timer)return;
  try{
    ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
    if(ctx.state==='suspended')ctx.resume();
    nextTime=ctx.currentTime+0.06;
    timer=setInterval(schedule,90);
  }catch{/* audio unavailable: silent */}
}
function schedule(){
  if(!ctx)return;
  const spb=60/BGM_BPM[mode]/2; // eighth notes
  if(nextTime<ctx.currentTime-0.1)nextTime=ctx.currentTime+0.05;
  while(nextTime<ctx.currentTime+0.25){
    const seq=MELODY[mode];const freq=NOTES[seq[step%seq.length]];
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type=mode==='battle'?'sawtooth':'triangle';o.frequency.value=freq;
    g.gain.setValueAtTime(mode==='battle'?0.035:0.045,nextTime);
    g.gain.exponentialRampToValueAtTime(0.001,nextTime+spb*0.92);
    o.connect(g).connect(ctx.destination);o.start(nextTime);o.stop(nextTime+spb);
    if(step%4===0){const b=ctx.createOscillator(),bg=ctx.createGain();b.type='sine';b.frequency.value=freq/2;
      bg.gain.setValueAtTime(0.05,nextTime);bg.gain.exponentialRampToValueAtTime(0.001,nextTime+spb*3.5);
      b.connect(bg).connect(ctx.destination);b.start(nextTime);b.stop(nextTime+spb*3.6);}
    step++;nextTime+=spb;
  }
}
