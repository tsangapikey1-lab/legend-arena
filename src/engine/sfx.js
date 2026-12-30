let ctx=null,last=0,muted=false;
export const setMuted=v=>{muted=v;};
export const isMuted=()=>muted;
export function playTone(freq=660,dur=0.09,type='square',vol=0.05){
  if(muted||typeof window==='undefined')return;
  const now=performance.now();if(now-last<45)return;last=now;
  try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
    const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=freq;
    g.gain.setValueAtTime(vol,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+dur);
    o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+dur);}catch{}
}
export const sfx={click:()=>playTone(660,.06),dice:()=>playTone(440,.12,'triangle'),coin:()=>{playTone(880,.08);setTimeout(()=>playTone(1320,.1),60);},hit:()=>playTone(160,.15,'sawtooth',.07),win:()=>{playTone(784,.12);setTimeout(()=>playTone(1047,.18),110);},step:()=>playTone(980,.045,'triangle',.035),flip:()=>{playTone(1180,.05,'triangle',.05);setTimeout(()=>playTone(1560,.07,'triangle',.05),55);}};
