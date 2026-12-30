const View = (() => {
  'use strict';
  const {gold,mint,ivory,sea,ink,tools}=Paint;
  const dim='#aec9bc';
  const serif='Georgia, "Times New Roman", serif';
  const sans='"Avenir Next", "Trebuchet MS", Arial, sans-serif';
  const digits=v=>String(v).padStart(2,'0');
  const score=n=>n.toLocaleString('en-US');
  function screen(width,height) {
    const ratio=width/height, phone=ratio<1.2;
    const h=phone ? Math.max(754,Math.min(1024,440/ratio)) : 720;
    const w=phone ? Math.max(440,Math.min(640,h*ratio)) : Math.max(950,Math.min(1640,720*ratio));
    return {w,h,phone,scale:Math.min(width/w,height/h)};
  }

  function make(canvas,run,reduced) {
    const c=canvas.getContext('2d',{alpha:false});
    const {path,rect,line,star,local,dot,oval,gradient,glow}=tools(c);
    const bg=document.createElement('canvas'),sky=bg.getContext('2d');
    const ui={items:[],pointer:'',focus:'',board:null};
    let w,h,phone,bgKey='',t=0;
    function size(width,height,dpr) {
      const m=screen(Math.max(1,width),Math.max(1,height));
      w=m.w;h=m.h;phone=m.phone;
      const density=Math.min(phone?2.7:2.25,m.scale*Math.max(1,dpr||1));
      canvas.width=bg.width=Math.round(w*density);
      canvas.height=bg.height=Math.round(h*density);
      canvas.style.width=m.scale*w+'px';canvas.style.height=m.scale*h+'px';
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      sky.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      bgKey='';ui.w=w;ui.h=h;
    }
    function text(str,x,y,px,color=ivory,font=sans,weight=500,space=0,max=w) {
      c.save();
      c.font=weight+' '+px+'px '+font;
      c.textBaseline='middle';c.fillStyle=color;
      c.textAlign='center';
      const chars=Array.from(String(str));
      if (space) {
        const widths=chars.map(a=>c.measureText(a).width);
        const length=widths.reduce((a,v)=>a+v,0)+space*(chars.length-1);
        c.translate(x,y); c.scale(Math.min(1,max/length),1);
        let start=-length/2;
        chars.forEach((a,i)=>{c.fillText(a,start+widths[i]/2,0);start+=widths[i]+space;});
      } else c.fillText(String(str),x,y,max);
      c.restore();
    }
    function wrap(str,x,y,width,px) {
      c.font='500 '+px+'px '+sans;
      let sentence='',lines=[];
      for (const word of str.split(' ')) {
        if (c.measureText(sentence+' '+word).width>width && sentence) {
          lines.push(sentence); sentence='';
        }
        sentence+=(sentence?' ':'')+word;
      }
      lines.push(sentence);
      lines.forEach((v,i)=>text(v,x,y+(i-(lines.length-1)/2)*px*1.36,px,ivory,sans,500,0,width));
    }
    const small=(s,x,y,n=14,color=gold,max=350)=>text(s,x,y,n,color,sans,600,2.3,max);
    function rule(x,y,length) {
      for(const side of [-1,1]) {
        line(x+side*14,y,x+side*length,y,'#cfab72',1);
        star(x+side*length,y,3,gold);
        oval(x+side*18,y,5,1.8,gold);
      }
      star(x,y,8,gold);
    }
    function mark(x,y,name,col=gold,f=1) {
      local(x,y,f,0,()=>{
        const icons={
          pause:'M-5 -8 V8 M5 -8 V8',
          sound:'M-12 -4 H-7 L0 -10 V10 L-7 4 H-12Z M5 -5 Q10 0 5 5 M9 -9 Q17 0 9 9',
          muted:'M-12 -4 H-7 L0 -10 V10 L-7 4 H-12Z M5 -4 L13 4 M13 -4 L5 4',
          undo:'M-5 -10 L-13 -3 L-5 4 M-12 -3 H3 Q13 -3 11 6 Q10 11 3 11 H-1',
          reset:'M-10 0 A10 10 0 1 0 -5 -9 L-10 -5 M-10 -12 V-5 H-3',
          hint:'M-5 5 C-5 1 -9 0 -9 -4 A9 9 0 1 1 9 -4 C9 0 5 1 5 5 Z M-3 10 H3',
          back:'M11 0 H-11 L-3 -8 M-11 0 L-3 8',
          plus:'M-7 0 H7 M0 -7 V7',minus:'M-7 0 H7',
          endless:'M0 0 C-17 -25 -17 25 0 0 C17 -25 17 25 0 0Z',
          map:'M-11 -9 L-4 -12 L4 -8 L11 -11 V9 L4 12 L-4 8 L-11 11 Z M-4 -12 V8 M4 -8 V12',
          arrow:'M-13 0 H13 L5 -8 M13 0 L5 8'
        };
        c.lineJoin=c.lineCap='round';
        path(icons[name],null,col,name==='pause'?4:2.25);
      });
    }
    function hit(id,label,x,y,a,b,enabled=true) {
      if (enabled) ui.items.push({id,label,x,y,a,b});
      const hot=enabled && (ui.pointer===id || ui.focus===id);
      if (ui.focus===id && enabled)
        rect(x-a/2-4,y-b/2-4,a+8,b+8,null,16,ivory,2.5);
      return hot;
    }
    function button(id,label,x,y,a,b=59,primary=false,icon='',enabled=true) {
      const hot=hit(id,label,x,y,a,b,enabled), col=primary?ink:ivory;
      c.save();
      if(!enabled) c.globalAlpha=0.64;
      if(primary) {
        glow(x,y,a*0.64,'#fbd27218');
        rect(x-a/2,y-b/2+4,a,b,'#996337',13);
      }
      const fill=primary?gradient(x,y-b/2,x,y+b/2,hot?'#fffad8':'#ffe7a0',hot?'#ffcf7b':'#f6b962'):hot?'#235256':'#0b2932ef';
      rect(x-a/2,y-b/2,a,b,fill,13,primary?'#ffeda4':hot?gold:'#a99368',1.4);
      if(primary) rect(x-a/2+4,y-b/2+4,a-8,b-8,null,10,'#b67f42',1);
      if(icon) mark(x-a/2+(a<140?23:31),y,icon,primary?ink:gold,a<150?0.8:1);
      text(label,x+(icon?13:0),y+1,primary?22:a<150?16:18,col,sans,primary?700:600,0,a-(icon?51:20));
      c.restore();
    }
    function round(id,label,x,y,icon,r=25) {
      const hot=hit(id,label,x,y,r*2,r*2);
      dot(x,y,r,hot?'#214d53':'#08232ddb',hot?ivory:'#b59f73',1.3);
      mark(x,y,icon,hot?ivory:gold,1.05);
    }
    function controls() {
      const d=phone?37:48;
      round('sound',run.book.mute?'Unmute':'Mute',w-d,d,run.book.mute?'muted':'sound',phone?26:28);
      if (run.scene==='play') round('pause','Pause',w-d-69,d,'pause',phone?26:28);
    }
    function motes() {
      for(let i=0;i<43;i++) {
        const a=(w*((i*0.61803)%1))+8*Math.sin(i+t*0.6);
        const b=h*(0.1+0.85*((i*0.7321)%1))+10*Math.cos(t*0.78+i);
        const f=0.53+0.42*Math.cos(i*0.7+t*1.34);
        c.save();c.globalAlpha=f;
        glow(a,b,14,'#ffd4646e');
        if(i%3)dot(a,b,1.8,gold);else star(a,b,5.5,gold);
        c.restore();
      }
    }
    function menu() {
      const x=phone?w/2:Math.max(252,w*0.269),base=phone?h*0.525:258;
      const tw=phone?Math.min(401,w-34):Math.min(560,w*0.451);
      Paint.moth(c,phone?w/2:w*0.717,phone?h*0.253:h*0.445,phone?0.77:Math.min(1.06,w/1130),t,reduced);
      if(!phone) rule(x,base-101,113);
      small('A CHAIN REACTION PUZZLE',x,base-(phone?47:57),phone?12:14);
      text('MOTHWAKE',x,base+4,tw*0.168,ivory,serif,400,1,tw);
      rule(x,base+(phone?53:70),phone?80:117);
      const py=base+(phone?116:155);
      const total=run.book.stars.reduce((a,v)=>a+v,0);
      button('go',total?'Continue':'Play',x,py,332,63,true,'arrow');
      button('map','Gardens',x-86,py+80,160,57,false,'map');
      button('wild','Endless',x+86,py+80,160,57,false,'endless');
      if (total || run.book.high) {
        small(total+' / 36 STARS    ·    BEST  '+score(run.book.high),x,py+142,12,ivory,336);
      } else {
        text('Tap away the pearls to burst every flower.',x,py+141,phone?16:17,ivory,sans,500,0,368);
      }
      controls();
    }
    function stars(x,y,n,r=18) {
      for(let i=0;i<3;i++) {
        const u=x+(i-1)*r*2.7;
        if (i<n) glow(u,y,1.8*r,'#ffca5444');
        star(u,y,r,i<n?gold:'#41626a',0.49,5);
      }
    }
    function atlas() {
      const x=w/2,cols=phone?3:4,rows=12/cols;
      const a=phone?Math.min(137,w/3-16):186,b=phone?120:135;
      const top=h/2-rows*b/2+28;
      rect(x-cols*a/2-12,top-121,cols*a+24,rows*b+186,'#051e29e6',30,'#7c896d');
      text('The Gardens',x,top-75,phone?38:46,ivory,serif);
      small(run.book.stars.reduce((v,k)=>v+k,0)+' OF 36 STARS',x,top-29,13);
      for (const l of Garden.levels) {
        const u=x+(l.id%cols-(cols-1)/2)*a,v=top+(Math.floor(l.id/cols)+0.5)*b;
        const on=hit('level'+l.id,l.name+', '+run.book.stars[l.id]+' stars',u,v,a-12,b-12);
        rect(u-a/2+6,v-b/2+6,a-12,b-12,on?'#245356':'#0d333c',13,
          on || run.next===l.id?gold:'#427074',1.5);
        text(digits(l.id+1),u,v-25,30,gold,serif);
        text(l.name,u,v+4,phone?15:18,ivory,sans,600,0,a-20);
        stars(u,v+31,run.book.stars[l.id],9);
      }
      button('home','Main menu',x,top+rows*b+29,207,51,false,'back');
    }
    function details(x,y,width) {
      const endless=run.endless;
      const caption=endless?'ENDLESS    /    '+digits(run.round):'GARDEN    '+digits(run.id+1)+'    /    12';
      const title=endless?'Night Flight':run.level.name;
      if (phone) {
        small(caption,x,27,12,gold,150);
        text(title,x,65,34,ivory,serif,400,0,260);
      } else {
        Paint.moth(c,x,90,0.208,t,reduced);
        small(caption,x,156,14);
        text(title,x,209,49,ivory,serif,400,0,width);
        rule(x,258,103);
      }
      const space=phone?129:width/3;
      const metrics=[
        [endless?'TIME':'TAPS LEFT',endless?Math.ceil(run.time)+'s':run.left],
        ['SCORE',score(run.points)],
        ['CHAIN',run.combo>0?'×'+run.combo:'–']
      ];
      metrics.forEach(([name,val],i)=>{
        const u=x+(i-1)*space;
        small(name,u,y,phone?12:13,dim,space-8);
        text(val,u,y+(phone?31:38),phone?29:33,i===2?mint:ivory,serif,400,0,space-8);
        if(i<2) line(u+space/2,y-2,u+space/2,y+41,'#65918585');
      });
      if (!phone) {
        if(!endless) {
          stars(x,396,Math.min(3,run.left+(run.fx || !Garden.flowers(run.cells) ? 1 : 0)),13);
          text('Clear in '+run.level.par+(run.level.par===1?' tap':' taps')+' for three stars',x,433,17,dim);
        } else {
          small('BEST   '+score(run.book.high),x,412);
        }
      }
      const tip=run.toast || (endless?'Clear the garden to earn 8 more seconds.':run.level.tip);
      wrap(tip,phone?w/2:x,phone?(ui.board.y+ui.board.d+h-113)/2:508,phone?398:width-14,phone?17:19);
    }
    function play(active) {
      const x=phone?w/2:w*0.228;
      const width=phone?400:Math.min(406,w*0.399);
      const d=phone?Math.min(w-48,h-375,489):Math.min(544,w*0.51);
      const bx=phone?w/2:w*0.691;
      const by=phone?165+Math.max(0,(h-d-375)*0.47):(h-d)/2+18;
      ui.board={x:bx-d/2,y:by,d};
      const hover=ui.focus.startsWith('tile')?ui.focus:ui.pointer;
      Blooms.draw(c,run,ui.board,t,hover.startsWith('tile')?Number(hover.slice(4)):-1,reduced);
      if (active && !run.fx) {
        run.cells.forEach((v,i)=>{
          if(v<=0)return;
          const size=d/5;
          const label=(v>4?'Diagonal':'Straight')+' flower, '+Garden.count(v)+' pearls, row '+
            (Math.floor(i/5)+1)+', column '+(i%5+1);
          hit('tile'+i,label,bx+(i%5-2)*size,by+(Math.floor(i/5)+0.5)*size,size*0.95,size*0.95);
        });
      }
      details(phone?w*0.5:x,phone?103:308,width);
      const cy=phone?h-55:610, gap=width/3;
      const items=[['undo','Undo','undo'],['reset','Retry','reset'],['hint','Hint','hint']];
      if (run.endless) items.pop();
      items.forEach(([id,label,icon],i)=>{
        button(id,label,x+(i-(items.length-1)/2)*gap,cy,gap-9,56,false,icon,
          (id!=='undo'||run.moves>0) && (id!=='hint'||!run.fx));
      });
      if (phone) {
        const sub=run.endless?'BEST  '+score(run.book.high):'3 STARS   /   '+run.level.par+(run.level.par===1?' TAP':' TAPS');
        small(sub,x,h-110,13,gold);
      }
      if (active) controls();
    }
    function overlay() {
      ui.items=[];
      rect(0,0,w,h,'#02111aca');
      const x=w/2,y=h/2;
      const paused=run.scene==='pause', won=run.scene==='won',over=run.scene==='over';
      const finish=won && run.id===11;
      const title=paused?'Paused':over?'Out of time':finish?'Dawn breaks':won?'In bloom':'Out of taps';
      const a=phone?398:470;
      rect(x-a/2,y-263,a,526,gradient(x,y-263,x,y+263,'#14444a','#071f2a'),26,gold,1.6);
      rect(x-a/2+7,y-256,a-14,512,null,21,'#69917b',1);
      Paint.moth(c,x,y-204,0.195,t,reduced);
      text(title,x,y-137,45,ivory,serif);
      if (paused) {
        small('VOLUME',x,y-80);
        round('sound',run.book.mute?'Unmute':'Mute',x-132,y-32,run.book.mute?'muted':'sound');
        round('less','Lower volume',x-64,y-32,'minus');
        round('more','Raise volume',x+132,y-32,'plus');
        text(Math.round(run.book.volume*100)+'%',x+33,y-30,22);
      } else {
        if(won) stars(x,y-78,run.stars,21);
        else small(over?'ROUND  '+digits(run.round):'TRY ANOTHER PATH',x,y-78);
        const detail=over?'Best  '+score(run.book.high):won?'Best  '+score(run.book.scores[run.id]):'Chain  ×'+run.best;
        text('Score  '+score(run.points)+'     /     '+detail,x,y-26,20,ivory,sans,500,0,a-46);
      }
      const primary=paused?['pause','Resume']:over?['reset','Play again']:finish?['map','All gardens']:
        won?['next','Next garden']:['undo','Undo last tap'];
      button(...primary,x,y+51,308,58,true,'arrow');
      if(over||finish)button(won?'reset':'map',won?'Replay garden':'Gardens',x,y+127,308,53);
      else {
        button('reset','Retry',x-80,y+127,148,53,false,'reset');
        button('map','Gardens',x+80,y+127,148,53,false,'map');
      }
      button('home','Main menu',x,y+196,308,50,false,'back');
    }
    function draw(time) {
      t=reduced?0.75:time;
      const home=run.scene==='home',key=home?'moon':'woods';
      if (bgKey!==key) {Paint.backdrop(sky,w,h,phone,home);bgKey=key;}
      c.drawImage(bg,0,0,w,h);
      ui.items=[];ui.board=null;
      motes();
      if(home) menu();
      else if(run.scene==='atlas') atlas();
      else {
        play(run.scene==='play');
        if(run.scene!=='play') overlay();
      }
    }
    return Object.assign(ui,{size,draw});
  }
  return {make,screen};
})();
