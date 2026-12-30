// A five-note scale shared by the night bed, the dry tap and pollen bells.
const Sound = (() => {
  const notes=[293.66,349.23,392,440,523.25,587.33,698.46,783.99,880];
  let ctx, master, next=0, beat=0;
  function set(book,paused=false) {
    if (master) master.gain.setTargetAtTime(book.mute || paused ? 0 : book.volume*0.72,ctx.currentTime,0.018);
  }
  function wake(book) {
    try {
      if (!ctx) {
        const Audio=window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx=new Audio();
        master=ctx.createGain(); master.connect(ctx.destination);
        master.gain.value=0;
      }
      if (ctx.state==='suspended') ctx.resume().catch(()=>{});
      set(book);
    } catch { ctx=master=null; }
  }
  function tone(f,d,a,type='sine',delay=0,bend=1,rise=0.014) {
    if(!master) return;
    const o=ctx.createOscillator(),g=ctx.createGain(), at=ctx.currentTime+delay;
    o.type=type;
    o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*bend,at+d);
    g.gain.setValueAtTime(0.0001,at);
    g.gain.exponentialRampToValueAtTime(a,at+rise);
    g.gain.exponentialRampToValueAtTime(0.0001,at+d);
    o.connect(g);g.connect(master);o.start(at);o.stop(at+d+0.01);
    o.onended=()=>{o.disconnect();g.disconnect();};
  }
  function wave(w) {
    if (!w.bursts.length) {tone(300,0.14,0.12,'triangle',0,0.44);return;}
    const f=notes[(w.depth-1)%notes.length];
    tone(f,0.95,0.21);tone(2.004*f,0.46,0.055);tone(115,0.19,0.13,'sine',0,0.31);
    if(w.bursts.length>1) tone(f*1.5,0.8,0.092,'sine',0.038);
  }
  function drift() {
    if (!ctx || ctx.state!=='running' || ctx.currentTime<next) return;
    const f=notes[[0,2,3,1,0,4,3,2][beat%8]];
    tone(f/4,4.4,0.082,'sine',0,1,0.6);
    tone(f/2,3.4,0.036,'sine',0.06,1.005,0.52);
    if (beat%2===0) tone(notes[(beat+3)%8]*2,1.95,0.019,'sine',0.18,1,0.11);
    next=ctx.currentTime+1.55;beat++;
  }
  const flourish=()=>[0,2,3,5,7].forEach((n,i)=>tone(notes[n],1.5,0.135,'sine',i*0.105));
  const tap=()=>tone(530,0.17,0.085,'sine',0,1.27);
  return {wake,set,wave,drift,flourish,tap};
})();
