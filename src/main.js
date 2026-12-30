// Input is routed through the very same regions drawn this frame.
(() => {
  'use strict';
  const main=document.querySelector('main'), canvas=document.querySelector('canvas');
  const nav=document.querySelector('nav'), status=document.querySelector('#status');
  let store;
  try {store=window.localStorage;} catch {}
  const run=new Run.Session(store);
  run.onWave=Sound.wave;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ui=View.make(canvas,run,reduced);
  let last=null,lastDraw=-100,clock=0,pressed='',previous='',signature='',announcement='',cursor=-1;
  function access() {
    const name=run.endless?'Endless, round '+run.round:run.level?.name || '';
    const summary=run.scene==='home'?'Mothwake. Tap away the pearls to burst every flower.':
      run.scene==='atlas'?'Choose a garden':name+', '+run.scene+', '+run.points+' points, '+
        (run.endless?Math.ceil(run.time)+' seconds':run.left+' taps left')+
        (run.hint>=0?', try row '+(Math.floor(run.hint/5)+1)+' column '+(run.hint%5+1):'');
    if(summary!==announcement) {status.textContent=announcement=summary;}
    const next=ui.items.map(i=>i.id+' '+i.label).join('|');
    if(next===signature) return;
    signature=next;
    nav.replaceChildren();
    for (const item of ui.items) {
      const node=document.createElement('button');
      node.textContent=item.label;node.dataset.action=item.id;
      node.addEventListener('focus',()=>{ui.focus=item.id;});
      node.addEventListener('blur',()=>{if(ui.focus===item.id)ui.focus='';});
      node.addEventListener('click',()=>act(item.id));
      nav.appendChild(node);
    }
  }
  function render() {
    if(previous!==run.scene) {
      ui.pointer=ui.focus=pressed='';
      if (run.scene==='won') Sound.flourish();
      previous=run.scene;
    }
    ui.draw(clock);
    access();
    canvas.style.cursor=ui.pointer?'pointer':'default';
  }
  function resize() {
    ui.size(main.clientWidth,main.clientHeight,window.devicePixelRatio);
    pressed=ui.pointer='';
    render();
  }
  function soundState() {
    Sound.set(run.book,document.hidden || run.scene==='pause');
  }
  function act(id) {
    if (!id || !ui.items.some(e=>e.id===id)) return;
    Sound.wake(run.book);
    if (id.startsWith('tile')) {
      cursor=Number(id.slice(4));
      run.tap(cursor);
      ui.pointer=ui.focus='';
    } else {
      if(id!=='sound') Sound.tap();
      switch(id) {
        case 'home': run.scene='home';run.fx=null;break;
        case 'map': run.scene='atlas';run.fx=null;break;
        case 'go': run.start(run.next);break;
        case 'next': run.start(run.id+1);break;
        case 'wild': run.start(-1);break;
        case 'pause': run.pause();break;
        case 'undo': run.undo();break;
        case 'reset': run.start(run.id,run.seed);break;
        case 'hint': run.assist();break;
        case 'sound':
          run.settings(!run.book.mute,run.book.volume||0.6);
          if (!run.book.mute) Sound.tap();
          break;
        case 'less':
        case 'more':
          run.settings(false,Math.round(run.book.volume*10+(id==='more'?1:-1))/10);
          break;
        default: if(id.startsWith('level')) run.start(Number(id.slice(5)));
      }
      cursor=run.hint;
    }
    soundState();render();
  }
  function at(e) {
    const bounds=canvas.getBoundingClientRect();
    const x=(e.clientX-bounds.left)*ui.w/bounds.width,y=(e.clientY-bounds.top)*ui.h/bounds.height;
    const item=ui.items.find(b=>Math.abs(x-b.x)<=b.a/2 && Math.abs(y-b.y)<=b.b/2);
    return item?.id || '';
  }
  canvas.addEventListener('pointermove',e=>{if (e.pointerType!=='touch')ui.pointer=at(e);});
  canvas.addEventListener('pointerleave',()=>{ui.pointer='';});
  canvas.addEventListener('pointercancel',()=>{pressed=ui.pointer='';});
  canvas.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    pressed=at(e);ui.focus='';
    if(pressed) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup',e=>{
    if(!e.isPrimary || e.button!==0) return;
    const match=pressed && pressed===at(e);
    const id=pressed;
    pressed=ui.pointer='';
    if(match)act(id);
  });

  function arrows(key) {
    const candidates=ui.items.filter(i=>i.id.startsWith('tile')).map(i=>Number(i.id.slice(4)));
    if(!candidates.length) return;
    const focused=ui.focus.startsWith('tile')?Number(ui.focus.slice(4)):-1;
    if (focused>=0) cursor=focused;
    if(!candidates.includes(cursor)) cursor=candidates.includes(run.hint)?run.hint:candidates[0];
    else {
      const [dx,dy]={arrowright:[1,0],arrowleft:[-1,0],arrowup:[0,-1],arrowdown:[0,1]}[key];
      const weight=i=>{
        const x=i%5-cursor%5,y=Math.floor(i/5)-Math.floor(cursor/5);
        const along=x*dx+y*dy, side=Math.abs(x*dy-y*dx);
        return i===cursor?100:(along>0?along:along===0?12:along+7)+side*1.65;
      };
      cursor=candidates.sort((a,b)=>weight(a)-weight(b))[0];
    }
    ui.focus='tile'+cursor;ui.pointer='';
  }
  window.addEventListener('keydown',e=>{
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const key=e.key.toLowerCase(), move=['arrowleft','arrowright','arrowup','arrowdown'].includes(key);
    if(e.repeat && !move) return;
    if(key==='tab') return;
    let id='';
    if(move && run.scene==='play') arrows(key);
    else if(move) {
      const n=ui.items.length, reverse=['arrowleft','arrowup'].includes(key);
      let i=ui.items.findIndex(item=>item.id===ui.focus);
      if(n) ui.focus=ui.items[i<0?0:(i+n+(reverse?-1:1))%n].id;
    } else if(key==='enter' || key===' ') {
      const active=ui.items.some(i=>i.id===ui.focus);
      id=active?ui.focus:run.scene==='play'?'tile'+(run.hint>=0?run.hint:run.cells.findIndex(v=>v>0)):
        run.scene==='pause'?'pause':ui.items[0]?.id;
    } else if(key==='escape') id=['pause','play'].includes(run.scene)?'pause':'home';
    else id={p:'pause',z:'undo',u:'undo',r:'reset',m:'sound',h:'hint',e:'wild',g:'map'}[key];
    if(id || move) {e.preventDefault(); if(id)act(id);else render();}
  });
  function suspend() {
    if(run.scene==='play')run.pause();
    last=null;pressed=ui.pointer='';
    soundState();render();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)suspend();else {last=null;soundState();}
  });
  window.addEventListener('blur',suspend);
  window.addEventListener('resize',resize);
  function frame(now) {
    const delta=last===null?0:Math.max(0,(now-last)/1000);
    if(!document.hidden) {
      if (run.scene!=='pause') clock+=delta;
      const round=run.round;
      run.tick(delta);
      if (run.round!==round) Sound.flourish();
      if(!run.book.mute && run.scene!=='pause')Sound.drift();
      // The static pause, atlas and reduced-motion screens can idle.
      const quiet=run.scene==='pause' || run.scene==='atlas' || (reduced && !run.fx);
      if(!quiet || now-lastDraw>=66 || previous!==run.scene) {render();lastDraw=now;}
    }
    last=now;requestAnimationFrame(frame);
  }
  resize();requestAnimationFrame(frame);
})();
