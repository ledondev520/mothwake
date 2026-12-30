// All distances are in the same logical coordinate system as hit testing.
const Paint = (() => {
  'use strict';
  const gold='#ffda89', ivory='#fff3d4', mint='#95ecd1', sea='#09262c', ink='#04151b';
  const tau=Math.PI*2;
  function tools(c) {
    const line=(x,y,u,v,color,w=1) => {
      c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); stroke(color,w);
    };
    function stroke(color,w=1) {
      c.strokeStyle=color; c.lineWidth=w; c.stroke();
    }
    function finish(color,edge,w) {
      if (color) { c.fillStyle=color; c.fill(); }
      if (edge) stroke(edge,w);
    }
    function oval(x,y,rx,ry,color,edge,w=1,a=0) {
      c.beginPath(); c.ellipse(x,y,rx,ry,a,0,tau); finish(color,edge,w);
    }
    const dot=(x,y,r,color,edge,w) => oval(x,y,r,r,color,edge,w);
    function rect(x,y,u,v,color,r=0,edge,w=1) {
      c.beginPath();
      if (r && c.roundRect) c.roundRect(x,y,u,v,r);
      else c.rect(x,y,u,v);
      finish(color,edge,w);
    }
    function path(s,fill,border,w=1) {
      const p=new Path2D(s);
      if (fill) { c.fillStyle=fill; c.fill(p); }
      if (border) { c.strokeStyle=border; c.lineWidth=w; c.stroke(p); }
    }
    function gradient(x,y,u,v,...colors) {
      const g=c.createLinearGradient(x,y,u,v);
      colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));
      return g;
    }
    function glow(x,y,r,color) {
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      rect(x-r,y-r,2*r,2*r,g);
    }
    function star(x,y,r,color,ratio=0.24,points=4) {
      c.beginPath();
      for (let i=0; i<points*2; i++) {
        const a=i*Math.PI/points, l=i%2 ? r*ratio : r;
        c.lineTo(x+Math.sin(a)*l,y-Math.cos(a)*l);
      }
      c.closePath();finish(color);
    }
    function local(x,y,s,a,draw) {
      c.save(); c.translate(x,y); c.rotate(a); c.scale(s,s); draw(); c.restore();
    }
    return {line,stroke,finish,oval,dot,rect,path,gradient,glow,star,local};
  }

  function moon(c,x,y,r) {
    const {dot,star,glow,gradient,line}=tools(c), random=Run.rng(678);
    glow(x,y,3.8*r,'#ffe39e3a');glow(x,y,1.65*r,'#ffd88a50');
    for (const scale of [1.055,1.23,1.26]) dot(x,y,r*scale,null,'#ffe6a983',0.9);
    for (let i=0; i<96; i++) {
      const a=i*tau/96,u=Math.cos(a),v=Math.sin(a);
      const b=i%8 ? 1.27 : 1.31;
      line(x+r*1.23*u,y+r*1.23*v,x+r*b*u,y+r*b*v,'#ffe5a97a',1);
      if (!(i%8)) star(x+1.36*r*u,y+1.36*r*v,r*(i%24?0.023:0.057),gold);
    }
    dot(x,y,r,gradient(x,y-r,x,y+r,'#fff6cd','#f9d484','#efa263'));
    c.save(); c.clip();
    for(let i=0;i<820;i++) {
      dot(x+(random()*2-1)*r,y+(random()*2-1)*r,(0.002+random()**4*0.11)*r,
        i%3?'#ca804313':'#fffae422');
    }
    c.restore();
  }

  function moth(c,x,y,s,t,still=false) {
    const {path,local,dot,oval,line,gradient,star}=tools(c);
    const edge='#351e26',cream='#ffedb3', flame='#ff9746';
    const bob=still?0:Math.sin(t*1.65);
    local(x,y+4*s*bob,s,-0.065+0.028*bob,()=>{
      for(const sign of [-1,1]) {
        c.save();c.scale(sign*(1-0.04*bob),1);
        // Hindwing with a swallowtail, an ink margin and a chain of moons.
        path('M 3 2 Q 64 -36 144 -8 C 146 39 135 65 112 77 Q 101 95 83 88 C 69 104 70 136 96 161 Q 52 149 46 89 Q 24 100 17 73 L 3 16Z',
          gradient(30,0,64,152,'#6b2934','#de5632','#f68b3e','#ffd886'),edge,4);
        path('M 8 10 Q 37 60 50 61 Q 62 73 81 65 Q 100 71 125 43 L 139 12 Q 144 52 111 76 Q 100 93 83 85 C 66 99 72 145 95 160 Q 60 137 61 84 Q 48 82 46 87 Q 20 92 16 68 Z',edge);
        path('M 20 30 Q 55 101 116 47 Q 79 97 32 62 Z',cream);
        for (let i=0;i<6;i++) {
          const a=i*0.223+0.25;
          line(7,2,8+Math.cos(a)*113,Math.sin(a)*70,'#7e2d27',1.65);
          oval(36+i*15,74-((i-2)**2)*1.7,3,5,i===2?flame:cream,null,1,i*0.2);
        }
        local(81,33,1,-0.45,()=>{
          oval(0,0,29,22,'#a23628',cream,1.5);
          oval(0,0,24,19,'#261c2b',flame,3);
          oval(2,-2,14,12,'#247476',cream,2);
          oval(4,-3,10,9,'#071f2b');star(8,-6,6,cream);
        });
        // Forewing.
        path('M 4 -11 Q 57 -103 189 -121 Q 218 -126 237 -145 Q 237 -91 211 -63 Q 217 -44 194 -28 Q 191 -8 161 1 Q 152 17 127 16 Q 119 28 97 23 Q 76 33 9 12 Z',
          gradient(25,-42,202,27,'#ffcf64','#f57031','#ac3333'),edge,5);
        path('M 12 -14 Q 60 -102 193 -120 Q 214 -123 235 -140 Q 195 -91 150 -90 Q 63 -77 12 -14Z',cream);
        path('M 17 -12 C 81 -38 125 -118 232 -136 Q 222 -100 187 -48 Q 157 -12 103 0 Q 181 -44 155 -75 Q 91 -58 17 -12Z','#813134');
        path('M 76 16 Q 159 20 181 -51 Q 226 -101 233 -139 Q 234 -86 208 -64 Q 215 -44 191 -29 Q 187 -8 160 -2 Q 145 18 126 13 Q 99 35 66 18Z',edge);
        path('M 18 -4 C 88 -33 136 -94 220 -123 Q 199 -99 167 -86 Q 76 -19 18 -4Z','#ffc966');
        path('M 88 11 Q 158 0 166 -54 Q 200 -82 218 -107 Q 207 -76 180 -49 Q 166 3 88 11Z',cream);
        for(const [u,v] of [[55,21],[89,22],[123,15],[157,0],[190,-25],[211,-65],[221,-94]]) {
          c.beginPath(); c.moveTo(5,1); c.quadraticCurveTo(u*0.72,v*0.32-9,u,v);
          c.strokeStyle='#4b2026c0';c.lineWidth=1.9;c.stroke();
        }
        for (let i=0;i<7;i++) {
          oval(107+17*i,14-2.15*i*i,3.2,5.3,i%2?flame:cream,null,1,0.5+i*0.17);
          dot(176+i*6,-93-i*4,1.7,cream);
        }
        local(114,-40,1,-0.46,()=>{
          oval(0,0,37,24,'#5a2730',cream,2.2);
          oval(1,0,29,21,'#191e2d',flame,2.5);
          oval(3,-1,19,14,'#207074',cream,2);
          oval(6,-3,13,11,'#121728');star(11,-6,8,cream);dot(-8,5,2,ivory);
        });
        path('M 8 -2 Q 60 -26 69 -22 Q 52 -5 8 -2Z',cream);
        path('M 6 6 Q 38 4 66 14 Q 44 20 6 6Z','#75292b');
        path('M 2 -16 Q 20 -81 65 -82',null,edge,3);
        for(let j=0;j<15;j++) {
          const p=0.1+0.058*j,u=2+36*p+27*p*p,v=-16-130*p+64*p*p;
          line(u,v,u+3,v-12*Math.sin(p*3.14),edge,1.8);
        }
        dot(64,-82,3,edge);
        c.restore();
      }
      oval(0,20,9,41,edge);oval(0,1,13,24,'#49212a','#ffb453',2);
      for(let i=0;i<6;i++) oval(0,16+7*i,9-i*0.8,1.6,flame);
      dot(0,-20,9,edge);dot(-5,-21,2.5,cream);dot(5,-21,2.5,cream);
      path('M -6 -12 Q 0 -2 6 -12 L 0 8 Z',cream);
    });
  }

  function backdrop(c,w,h,portrait,home) {
    const {path,rect,gradient,finish,local,glow,star,dot,oval,line}=tools(c);
    const random=Run.rng(9891), horizon=h*0.74, x=home?(portrait?w/2:w*0.717):w*0.24;
    const y=home?(portrait?h*0.238:h*0.41):h*0.36;
    rect(0,0,w,h,gradient(0,0,0,h,'#041421','#0b3343','#226066','#619180','#0c4149'));
    glow(x,y,w*0.55,'#4ba99053');
    for (let i=0;i<250;i++) {
      const a=random()*w,b=random()*h*0.66;
      if(i%12) dot(a,b,0.3+random()*1.05,'#ffe9a886');
      else star(a,b,2+random()*4,'#ffdc9ae0');
    }
    if(home) moon(c,x,y,portrait?99:153);
    // Fine horizontal wisps.
    for(let i=0;i<34;i++) {
      const a=w*random(),b=h*(0.28+0.32*random()),l=30+180*random();
      oval(a,b,l,0.3+1.9*random(),'#c5efcc21');
    }
    // Stippled ridges and ranks of pine trees, reflected in the lake.
    function pine(a,b,l,col) {
      c.beginPath(); c.moveTo(a,b-l);
      for(let j=1;j<=7;j++) {
        c.lineTo(a+l*j*0.027,b-l+l*j/7);
        c.lineTo(a+l*j*0.009,b-l+l*j/7-l*0.04);
      }
      c.lineTo(a,b+1);
      for(let j=7;j>0;j--) {
        c.lineTo(a-l*j*0.027,b-l+l*j/7);
        c.lineTo(a-l*j*0.009,b-l+l*j/7-l*0.04);
      }
      finish(col);
    }
    const ranks=['#468180','#286468','#194e58','#0d3944','#092731'];
    for(let k=0;k<5;k++) {
      const col=ranks[k], pts=[];
      let walk=0;
      for (let i=-5;i<=w+5;i+=3) {
        walk=walk*0.97+random()*5-2.5;
        const v=i/w, d=Math.abs(v-(portrait?0.53:0.7));
        const b=horizon-(4-k)*h*0.044 - d*h*0.26 + walk+13*Math.sin(14*v+2*k)+6*Math.sin(39*v+k);
        pts.push([i,b]);
        if (k>=1) pine(i,b+3,(2+random()**2*3.2*k*k)*(0.22+d*1.9),col);
      }
      c.beginPath();c.moveTo(-5,horizon+5);
      pts.forEach(([u,v])=>c.lineTo(u,v));c.lineTo(w+5,horizon+5);finish(col);
    }
    rect(0,horizon,w,h-horizon,gradient(0,horizon,0,h,'#508277','#123f48','#051e29'));
    for(let i=0;i<550;i++) {
      const a=random()*w,b=horizon+random()*(h-horizon),d=Math.abs(a-x);
      oval(a,b,random()*39+2,0.5+random(),d<random()*145?'#ffdc9270':'#0c3d495c');
    }
    if(home) {
      for(let i=0;i<48;i++) {
        const b=horizon+random()**2*h*0.19;
        oval(x+(random()-0.5)*(b-horizon+44),b,random()*32+4,0.75,'#ffe399ab');
      }
    }
    const fade=gradient(0,0,w,0,'#021520e6','#021921cc','#031e2724','#05141e21');
    if(!portrait)rect(0,0,w,h,fade);
    if(!home || portrait) rect(0,0,w,h,gradient(0,0,0,h,'#01152024','#01141b66','#03171ddd'));
    // Articulated stems, leaves and nodding bells in foreground.
    function sprig(a,b,length,tilt,k) {
      local(a,b,length/150,tilt,()=>{
        const color=k%2?'#0e4949':'#092f38', vein=k%2?'#35847b':'#236269';
        path('M0 0 Q -24 -70 0 -150',null,vein,2);
        for(let j=0;j<9;j++){
          const p=j/10;
          local(-44*p*(1-p),-135*p,1.3-p,(j%2?1:-1)*(0.42+random()*0.88),()=>{
            path('M0 0 Q -21 -31 0 -63 Q 19 -28 0 0',color,vein,0.8);
            line(0,0,0,-55,vein,1);
            for(let i=1;i<6;i++)line(0,-i*7,(i%2?1:-1)*6,-i*7-10,vein,0.7);
          });
        }
        if(k%3===1) {
          local(0,-147,0.84,0.3,()=>{
            path('M0 4 Q -26 -3 -19 -30 L-7 -21 L0 -43 L11 -21 L23 -31 Q20 -4 0 4',
              gradient(0,0,0,-41,'#b64536','#ff9255','#ffdb83'),'#ffbc61');
            path('M0 4 Q-11 -14 0 -32 Q12 -12 0 4','#eb683e');
            for (const i of [-1,1]) { line(0,0,i*13,-40,gold);dot(i*13,-40,2.5,gold); }
          });
        }
      });
    }
    for (let i=0;i<24;i++) {
      const edge=i%2, a=(edge?w:0)+(edge?-1:1)*random()*w*(portrait?0.23:0.19);
      sprig(a,h+28,(68+random()*145)*(portrait?(home && h>840?0.69:0.43):(edge?1:0.72)), (edge?-1:1)*(random()-0.36),i);
    }
    for(const sign of [-1,1]) {
      for (let i=0;i<3;i++) sprig(sign===1?0:w,-6,84+random()*108,sign*(1.95+i*0.44),i*2);
    }
    if (!home) {
      rect(0,0,w,h,'#02182066');
      if (portrait) {
        rect(0,0,w,160,gradient(0,0,0,160,'#021820b3','#02182038'));
        rect(0,h-205,w,205,gradient(0,h-205,0,h,'#02182012','#021820a0'));
      }
    }
    for (let i=0;i<3200;i++) dot(random()*w,random()*h,random()*0.9,'#ffeab41a');
  }
  return {tools,moth,backdrop,gold,ivory,mint,sea,ink,tau};
})();
