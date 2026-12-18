// Original short foley bursts: never fetch audio, never loop, never start a
// context until the visitor enables sound. Noise mimics a seal or a drawer runner.
export function playFoley(ctx:AudioContext,type:'switch'|'hinge'|'runner'|'seal'|'latch',soft=false){
 const now=ctx.currentTime,rate=ctx.sampleRate;
 const time=type==='runner'?.17:type==='seal'?.115:type==='latch'?(soft?.075:.145):.045;
 const buf=ctx.createBuffer(1,Math.ceil(time*rate),rate),d=buf.getChannelData(0);
 let previous=0;for(let i=0;i<d.length;i++){const n=Math.random()*2-1;previous=.72*previous+.28*n;d[i]=previous}
 const source=ctx.createBufferSource(),band=ctx.createBiquadFilter(),amp=ctx.createGain();
 source.buffer=buf;band.type='bandpass';band.Q.value=type==='runner'?.7:1.05;
 band.frequency.setValueAtTime(type==='switch'?2200:type==='hinge'?1100:type==='runner'?1380:type==='seal'?950:soft?270:920,now);
 band.frequency.exponentialRampToValueAtTime(type==='switch'?1400:type==='latch'?(soft?115:160):330,now+time);
 const volume=(type==='latch'?.42:type==='switch'?.34:.23)*(soft?.36:1);
 amp.gain.setValueAtTime(.0001,now);amp.gain.exponentialRampToValueAtTime(volume,now+(type==='seal'?.018:.003));
 amp.gain.exponentialRampToValueAtTime(.0001,now+time);
 source.connect(band);band.connect(amp);amp.connect(ctx.destination);
 source.onended=()=>{source.disconnect();band.disconnect();amp.disconnect()};source.start(now);
 if(type==='latch'){const tap=ctx.createOscillator(),g=ctx.createGain();tap.frequency.setValueAtTime(117,now);tap.frequency.exponentialRampToValueAtTime(62,now+.065);
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(soft?.010:.050,now+.004);g.gain.exponentialRampToValueAtTime(.0001,now+.09);tap.connect(g);g.connect(ctx.destination);
 tap.onended=()=>{tap.disconnect();g.disconnect()};tap.start(now);tap.stop(now+.09)}
}
