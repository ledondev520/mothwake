// Petals are the aiming arrows. White pearls are the remaining hits.
const Blooms = (() => {
  'use strict';
  const {tau,gold,ivory,sea,mint,tools} = Paint;
  function flower(c,x,y,v,s,light=false) {
    const {local,path,dot,glow,star,gradient,oval,line}=tools(c);
    const diag=v>4;
    const shine=diag?'#b4fff1':'#ffe3a2', mid=diag?'#4fe5c3':'#ff9956';
    const root=diag?'#0d575f':'#b62b3d',shade=diag?'#072b3e':'#59273a';
    local(x,y,s,0,()=>{
      glow(0,0,56,diag?'#33ffc428':'#ff914028');
      dot(0,2,32,'#0319258c');
      for(let i=0;i<4;i++) {
        local(0,0,1,(i+(diag?0.5:0))*tau/4,()=>{
          path('M -5 -7 Q -6 -27 18 -19 Q 26 0 6 7 Z',shade,root,1.2);
          path('M 6 -6 Q 12 -17 18 -19 Q 17 -11 6 -6',mid);
          path('M 0 -7 C -18 -16 -15 -26 0 -39 C 15 -26 18 -16 0 -7',
            gradient(0,-11,0,-39,root,mid,shine),shine,1.5);
          path('M 0 -11 Q -7 -24 0 -33 Q 7 -24 0 -11',root);
          path('M 0 -11 L -2 -22 L 0 -29 L 2 -22 Z',shine);
          for (const sign of [-1,1]) {
            line(5*sign,-17,8*sign,-23,shine,0.9);
            dot(7*sign,-26,1.1,shine);
          }
        });
      }
      dot(0,0,16,shade,shine,1.7);
      dot(0,0,13,'#111e2b',mid,0.9);
      const pearls=Garden.count(v);
      for(let i=0;i<pearls;i++) {
        const a=i*tau/pearls+(pearls===2?tau/4:0);
        const u=Math.sin(a)*(pearls===1?0:6.1),b=-Math.cos(a)*(pearls===1?0:6.1);
        glow(u,b,10,'#ffecad72');
        dot(u,b,pearls===1?6:4.1,ivory);
        dot(u-1,b-1,2,'#fff');
      }
      if (light) {
        dot(0,0,46,null,gold,1.5);
        for (let i=0;i<4;i++) star(32.5*Math.cos(i*tau/4)-32.5*Math.sin(i*tau/4),
          32.5*Math.sin(i*tau/4)+32.5*Math.cos(i*tau/4),6,gold);
      }
    });
  }
  function thorn(c,x,y,s) {
    const {local,path,dot}=tools(c);
    local(x,y,s,0,()=>{
      for (let i=0;i<4;i++) {
        local(0,0,1,i*tau/4,()=>{
          path('M -9 -13 L -6 -25 L0 -34 L5 -20 L14 -21 L8 -12 L14 -6 L0 -9 Z',
            '#314254','#7c8689',1.2);
          path('M 0 -29 L0 -13 L-5 -20 Z','#a0b1aa');
        });
      }
      dot(0,0,16,'#142833','#667a80',1.6);
      path('M-7 -7 L7 7 M7 -7 L-7 7',null,'#b8c1b8',3);
    });
  }

  function frame(c,x,y,d) {
    const {rect,path,dot,star,local,line,gradient}=tools(c);
    rect(x-9,y-6,d+18,d+21,'#000f177d',30);
    rect(x-6,y-6,d+12,d+12,gradient(x,y,x+d,y+d,'#17454a','#0a2932','#164043'),24,'#dea656',1.6);
    rect(x,y,d,d,'#06222bf5',19,'#497269',1);
    const p=d/5;
    for(let i=0;i<5;i++) {
      const off=(i+0.5)*p;
      line(x+off,y+0.42*p,x+off,y+d-0.42*p,'#34616185',1);
      line(x+0.42*p,y+off,x+d-0.42*p,y+off,'#34616185',1);
      for(let j=0;j<5;j++) {
        const u=x+off,v=y+(j+0.5)*p;
        dot(u,v,p*0.404,'#10444a47','#2a515246',1);
        star(u,v,p*0.067,'#74978785');
        if(i<4 && j<4) dot(u+p*0.5,v+p*0.5,1.6,'#4d7372');
      }
    }
    for(let i=0;i<4;i++) {
      local(x+(i===1||i===2?d:0),y+(i>=2?d:0),d/520,i*tau/4,()=>{
        path('M -6 68 L -6 18 Q -6 -6 18 -6 L 68 -6 M 4 56 Q 3 5 56 4',null,'#f2c479',1.7);
        path('M 4 20 Q-8 2 18 3 Q15 17 4 20','#f8cb7c');
        dot(-5,-5,5,sea,gold,1.4);star(-5,-5,5,ivory);
        path('M 238 -6 L260 -12 L282 -6 L260 0 Z',sea,gold,1.2);
        dot(260,-6,3,gold);
      });
    }
  }

  // Cache the detailed vector stamps once. Only glow, scale and pollen move.
  const stamps = new Map();
  function stamp(c,x,y,v,s,lit) {
    const key=v*2+Number(lit);
    if (!stamps.has(key)) {
      const sheet=document.createElement('canvas');
      sheet.width=sheet.height=336;
      flower(sheet.getContext('2d'),168,168,v,3,lit);
      stamps.set(key,sheet);
    }
    c.drawImage(stamps.get(key),x-56*s,y-56*s,112*s,112*s);
  }
  function draw(c,run,box,t,hover,reduced) {
    const {x,y,d}=box, p=d/5;
    const {dot,line,glow,star}=tools(c);
    const pos=i=>[x+(i%5+0.5)*p,y+(Math.floor(i/5)+0.5)*p];
    const fx=run.fx, wave=fx?.result.waves[fx.step];
    const k=fx ? fx.age/run.duration() : 0;
    const shake=!reduced && wave?.bursts.length ? 2.25*(1-k)**3 : 0;
    c.save();c.translate(shake*Math.cos(42*k),shake*Math.sin(31*k));
    frame(c,x,y,d);
    const focus=hover>=0 ? hover : run.hint;
    if (!fx && run.cells[focus]>0) {
      const [a,b]=pos(focus);
      const to=Garden.targets(run.cells,focus);
      for(const next of to) {
        const [u,v]=pos(next);
        line(a,b,u,v,'#ffe6a566',2);
        const progress=(0.7*t)%1;
        dot(a+(u-a)*progress,b+(v-b)*progress,3,gold);
      }
    }
    run.cells.forEach((v,i)=>{
      const [a,b]=pos(i);
      if (v===-1) thorn(c,a,b,p/100);
      if (v<=0) return;
      let scale=p/100;
      if (wave?.hits.includes(i) && !reduced) scale*=1-0.15*Math.sin(k*Math.PI);
      if (!fx && (i===focus || i===run.hint)) {
        glow(a,b,0.8*p,'#ffbb495f');
        scale*=1+0.024*Math.sin(4*t);
      }
      stamp(c,a,b,v,scale,!fx && (i===focus || i===run.hint));
    });
    if(wave) {
      for (const [i,v] of wave.bursts) {
        const [a,b]=pos(i),color=v>4?mint:gold;
        c.save();c.globalAlpha=1-k;
        glow(a,b,p*0.85,color+'b0');
        dot(a,b,p*(0.2+k*0.41),null,color,2.8-2*k);
        star(a,b,p*0.49*(1-k),ivory);
        if(!reduced) for (let j=0;j<20;j++) {
          const angle=tau*j/20+i, r=p*(0.19+Math.sqrt(k)*(0.27+0.14*(j%4)));
          star(a+r*Math.cos(angle),b+r*Math.sin(angle),p*(0.02+0.04*(j%3)),j%2?ivory:color);
        }
        c.restore();
      }
      for(const [a,b] of wave.rays) {
        const [u,v]=pos(a),[m,n]=pos(b);
        const color=wave.before[a]>4?mint:gold;
        for(let j=0;j<=8;j++) {
          const z=Math.max(0,k-0.036*(8-j)),px=u+(m-u)*z,py=v+(n-v)*z;
          dot(px,py,0.62*j,color+'ab');
          if(j===8) {glow(px,py,p*0.24,color+'bb'); star(px,py,10,ivory);}
        }
      }
    }
    c.restore();
  }
  return {draw,flower};
})();
