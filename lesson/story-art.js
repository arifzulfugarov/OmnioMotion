// Original canvas illustrations. Coordinates are normalized to 100 units.
function illustrate(item){
  const kind=item.draw;
  if(!item.sketch&&!['grass','grasshopper','shade tree','seated student','apple','red apple','green apple'].includes(kind))return false;
  const frame=el('foreignObject',{width:72,height:72});
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=720;canvas.style.cssText='width:72px;height:72px;display:block';
  frame.append(canvas);item.boil.append(frame);
  const c=canvas.getContext('2d');c.scale(7.2,7.2);
  if(item.sketch){paintSketch(c,item.sketch);return true;}
  function oval(x,y,w,h,color,r=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,r,0,Math.PI*2);c.fill();
  }
  function fill(color,path){c.fillStyle=color;c.fill(new Path2D(path));}
  function line(color,width,path){
    c.lineCap=c.lineJoin='round';c.lineWidth=width;c.strokeStyle=color;c.stroke(new Path2D(path));
  }
  const dark='#332f40',skin='#c87950';
  if(kind==='grass'){
    oval(50,84,46,7,'#315a401c');
    for(let j=0;j<36;j++){
      const x=12+(j*29)%78,y=80+j%7,h=24+(j*17)%47,lean=(j%2?1:-1)*(5+j%14);
      c.fillStyle=['#347854','#5d9b40','#8aba49','#4f913a'][j%4];
      c.beginPath();c.moveTo(x-3,y);
      c.quadraticCurveTo(x-3,y-h*.53,x+lean,y-h);
      c.quadraticCurveTo(x+2,y-h*.45,x+3,y);c.fill();
    }
    return true;
  }
  if(kind==='grasshopper'){
    oval(48,81,44,4,'#315a401c');
    line('#375537',1.8,'M76 37Q83 14 95 11 M72 37Q68 17 81 8');
    line('#3f743e',3,'M65 52L77 74L88 75 M56 52L60 77L69 78');
    fill('#7ba53d','M7 56Q24 72 65 58L78 43Q56 28 7 56Z');
    oval(75,43,12,13,'#a5c947');
    oval(80,40,4,4,'#fff6d3');oval(81,40,2.4,2.6,dark);
    line('#375537',1.3,'M80 49L85 48');
    fill('#43834c','M8 57Q31 34 66 40Q54 56 8 57Z');
    line('#b1cd64',1.5,'M15 54L59 42');
    line('#365e3a',3,'M53 56L30 32L14 76L5 77');
    line('#91bd4b',6,'M52 54L32 34');
    line('#467645',2.8,'M62 54L48 76L55 77');
    return true;
  }
  if(kind==='shade tree'){
    oval(56,96,39,3,'#45634633');
    fill('#80503b','M51 97Q61 91 61 71L59 54Q40 52 28 36Q49 47 60 45L57 21L66 43Q78 40 85 25Q83 41 68 51Q65 89 77 96Q64 94 51 97');
    fill('#b37649','M57 94Q63 86 62 56L64 60Q66 90 61 94Z');
    line('#593b32',.8,'M67 90Q64 73 66 57 M60 50Q49 50 42 46');
    for(const [x,y,w,h] of [[22,36,19,14],[34,23,19,17],[53,20,23,18],[76,26,19,15],[83,39,15,12],[53,35,22,11]]){
      oval(x,y,w,h,'#276554');oval(x-1,y-3,w-1,h-2,'#439067');
      oval(x-4,y-h*.5,w*.66,h*.5,'#77b35f');
    }
    for(let i=0;i<64;i++){
      const x=10+i*37%81,y=17+i*23%24;
      if(y<26&&(x<24||x>78))continue;
      oval(x,y,1.8,.74,i%3?'#a4cd7088':'#205b4f66',Math.sin(i));
    }
    line('#774935',1.4,'M34 46Q31 49 32 52');
    return true;
  }
  if(kind==='seated student'){
    oval(51,93,42,5,'#29453b30');
    line('#263c62',14,'M57 84L34 65L15 86');
    line(dark,9,'M15 86L7 89');
    line('#3f6091',15,'M62 84L36 85L18 76');
    line('#fff0d6',5,'M20 78L15 75');
    line(dark,9,'M16 74L9 80');
    fill('#d97732','M42 43Q57 37 66 51L74 82Q58 87 43 77Z');
    fill('#f3ad42','M42 43L54 40L63 77L42 76Z');
    line(skin,8,'M51 54L41 65L30 61');
    line('#f8c460',11,'M54 52L46 61');
    line(skin,9,'M50 35L51 44');
    oval(50,22,19,20,dark);oval(47,25,16,16,skin);
    oval(60,26,4,5,'#e3986d');
    fill(dark,'M30 22Q27 3 48 2Q70 1 66 25L58 29L54 16Q44 22 30 22');
    oval(38,10,9,7,dark);oval(59,10,10,8,dark);
    oval(38,26,1.4,2,dark);oval(50,26,1.4,2,dark);
    line(dark,1.2,'M40 33Q44 36 48 32');
    line('#81513e',1.6,'M36 22L40 21M48 21L52 22');
    return true;
  }
  line('#6e4234',6,'M50 28Q51 17 45 4');
  oval(64,12,16,7,'#418357',-.45);
  const green=kind==='green apple';
  fill(green?'#639831':'#ba3241','M50 23C8 3 -8 55 24 90Q34 99 50 94Q70 102 82 82C112 27 77 11 50 23');
  oval(39,53,27,32,green?'#99c342':'#eb5040',-.2);
  oval(27,40,5,11,'#ffffffaa',.5);
  return true;
}


// Only fixed Canvas operations, with numeric geometry validated by visuals.py.
function paintSketch(c, parts){
  c.lineCap=c.lineJoin='round';
  for(const [kind,color,...v] of parts){
    c.beginPath();
    if(kind==='line'||kind==='curve'){
      c.strokeStyle=color;
      c.lineWidth=v.shift();
      c.moveTo(v[0],v[1]);
      if(kind==='curve')c.bezierCurveTo(...v.slice(2));
      else for(let j=2;j<v.length;j+=2)c.lineTo(v[j],v[j+1]);
      c.stroke();
      continue;
    }
    if(kind==='oval')c.ellipse(...v,0,0,Math.PI*2);
    else if(kind==='box')c.roundRect(...v);
    else if(kind==='poly'){
      c.moveTo(v[0],v[1]);
      for(let j=2;j<v.length;j+=2)c.lineTo(v[j],v[j+1]);
      c.closePath();
    }else continue;
    c.fillStyle=color;
    c.fill();
  }
}

// A divisible whole for fractions: one round pizza, cake or pie cut into equal slices.
// Slices that are taken slide outward and fade, so what is left and what was taken stay visible.
const PIE_LOOKS={
  pizza:{crust:'#d98a3d',fill:'#f7c548',edge:'#a8561c',dot:'#c0392b'},
  cake:{crust:'#fff1df',fill:'#f4a7bb',edge:'#c2416b',dot:'#ffffff'},
  pie:{crust:'#d6a25f',fill:'#8e3b5e',edge:'#7a4a1d',dot:null},
  plain:{crust:'#d8ece8',fill:'#149887',edge:'#0e6f63',dot:null}
};
function pieLook(draw){
  return PIE_LOOKS[/pizza/.test(draw)?'pizza':/cake/.test(draw)?'cake':/\b(pie|tart)\b/.test(draw)?'pie':'plain'];
}
function paintPie(i){
  const look=pieLook(i.draw),parts=i.parts,cx=36,cy=34,r=29,step=2*Math.PI/parts;
  const rebuild=i.pieParts!==parts||!i.pie;
  if(rebuild){
    i.pie?.remove();
    i.pie=el('g');i.slices=[];
    for(let k=0;k<parts;k++){
      const a=-Math.PI/2+k*step,b=a+step,mid=(a+b)/2,big=step>Math.PI?1:0;
      const p=(t,rad)=>`${cx+rad*Math.cos(t)} ${cy+rad*Math.sin(t)}`;
      const g=el('g');g.style.transition='transform .9s ease-out, opacity .9s';
      const wedge=parts===1?el('circle',{cx,cy,r,fill:look.fill,stroke:look.edge,'stroke-width':1.2}):
        el('path',{d:`M${cx} ${cy}L${p(a,r)}A${r} ${r} 0 ${big} 1 ${p(b,r)}Z`,fill:look.fill,stroke:look.edge,'stroke-width':1.2,'stroke-linejoin':'round'});
      const crust=parts===1?el('circle',{cx,cy,r:r-1.6,fill:'none',stroke:look.crust,'stroke-width':3.4}):
        el('path',{d:`M${p(a+.03,r-1.6)}A${r-1.6} ${r-1.6} 0 ${big} 1 ${p(b-.03,r-1.6)}`,fill:'none',stroke:look.crust,'stroke-width':3.4,'stroke-linecap':'round'});
      g.append(wedge,crust);
      if(look.dot)for(const [t,d] of parts===1?[[0,.5],[2.1,.55],[4.2,.45],[1,.2],[3.3,.25]]:[[mid,.42],[mid+step*.18,.7],[mid-step*.2,.68]].slice(0,parts>12?1:3))
        g.append(el('circle',{cx:cx+r*d*Math.cos(t),cy:cy+r*d*Math.sin(t),r:parts>12?1.6:2.4,fill:look.dot}));
      g.mid=mid;i.pie.append(g);i.slices.push(g);
    }
    // A new cut draws its lines like a knife before the slices settle.
    if(parts>1&&i.pieParts){
      const cuts=el('g');
      for(let k=0;k<parts;k++){
        const a=-Math.PI/2+k*step,line=el('path',{d:`M${cx} ${cy}L${cx+r*Math.cos(a)} ${cy+r*Math.sin(a)}`,stroke:'#203450','stroke-width':1.4,pathLength:1,'stroke-dasharray':1,'stroke-dashoffset':1});
        line.animate([{strokeDashoffset:1},{strokeDashoffset:0},{strokeDashoffset:0,opacity:0}],{duration:900,delay:k*90,fill:'forwards'});
        cuts.append(line);
      }
      i.pie.append(cuts);
    }
    i.boil.replaceChildren(i.pie);i.pieParts=parts;
  }
  const filled=Math.max(0,Math.min(parts,i.filled??parts));
  const apply=()=>i.slices.forEach((g,k)=>{
    const taken=k>=filled,out=taken?9:0;
    g.style.transform=`translate(${out*Math.cos(g.mid)}px,${out*Math.sin(g.mid)}px)`;
    g.style.opacity=taken?.22:1;
  });
  rebuild?requestAnimationFrame(()=>requestAnimationFrame(apply)):apply();
  paintFraction(i,filled);
}
function paintFraction(i,filled){
  i.fractionText?.remove();i.fractionText=null;
  if(!i.fraction&&!i.numerator&&!i.denominator)return;
  const g=el('g',{class:'liveReveal'}),top=i.fraction==='taken'?i.parts-filled:filled;
  const t=(x,y,size,text,color,anchor='middle')=>{const n=el('text',{x,y,'font-size':size,'text-anchor':anchor,style:`fill:${color};font-family:system-ui;font-weight:600`});n.textContent=text;g.append(n);return n;};
  t(36,80,10,String(top),'#c0392b');
  g.append(el('path',{d:'M29 83H43',stroke:'#203450','stroke-width':1.2}));
  t(36,93,10,String(i.parts),'#2563eb');
  if(i.numerator)t(46,80,5.5,'numerator: slices '+(i.fraction==='taken'?'taken':'we have'),'#c0392b','start');
  if(i.denominator)t(46,93,5.5,'denominator: equal slices','#2563eb','start');
  i.g.append(g);i.fractionText=g;
}
function updatePie(i,op){
  for(const k of ['parts','filled','fraction','numerator','denominator'])if(k in op)i[k]=op[k];
  if('parts' in op&&!('filled' in op))i.filled=i.parts;
  paintPie(i);
}
