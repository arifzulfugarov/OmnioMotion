const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const items=new Map(),arrows=new Map(),waiting=[],cache=new Map();let ctl=null,scene='';
const el=(tag,attrs={})=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);return e;};
const clamp=(v,a,b,d)=>Math.min(b,Math.max(a,Number.isFinite(+v)?+v:d));
// three slightly different wobbles, swapped in turn, make the lines look alive
for(let n=1;n<=3;n++){const f=el('filter',{id:'w'+n,x:'-20%',y:'-20%',width:'140%',height:'140%'});
  f.append(el('feTurbulence',{type:'fractalNoise',baseFrequency:.04,numOctaves:2,seed:n*7,result:'n'}),el('feDisplacementMap',{in:'SourceGraphic',in2:'n',scale:3,xChannelSelector:'R',yChannelSelector:'G'}));
  $('stage').querySelector('defs').appendChild(f);}
let beat=0;if(!matchMedia('(prefers-reduced-motion:reduce)').matches)setInterval(()=>{beat=beat%3+1;for(const i of items.values())if(i.anim!=='still')i.boil.setAttribute('filter',`url(#w${beat})`);},280);

const SHAPES=['g','path','circle','rect','line','ellipse','polyline','polygon'];
const ATTRS=['data-part','d','cx','cy','r','rx','ry','x','y','width','height','x1','y1','x2','y2','points','transform','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','opacity','fill-rule'];
function copy(src,to){for(const c of src.children){if(!SHAPES.includes(c.localName))continue;const e=el(c.localName);
  for(const a of ATTRS)if(c.hasAttribute(a)&&!c.getAttribute(a).includes('url('))e.setAttribute(a,c.getAttribute(a));
  if(c.localName!=='g')e.setAttribute('pathLength','1');copy(c,e);to.appendChild(e);}}
const parse=markup=>new DOMParser().parseFromString('<svg xmlns="'+NS+'">'+markup+'</svg>','image/svg+xml').documentElement;
function lookup(word){if(scripted.active&&!cache.has(word))return Promise.resolve(null);if(!cache.has(word))cache.set(word,fetch('/icon?q='+encodeURIComponent(word)).then(r=>r.json()).then(j=>j.art).catch(()=>{cache.delete(word);return null;}));return cache.get(word);}

// sketch the outlines one stroke at a time with a pencil on the tip, then paint the colour
async function sketch(i,art,restoring){
  if(!art){const t=el('text',{x:36,y:40,'text-anchor':'middle','font-size':12});t.textContent=i.draw;i.boil.appendChild(t);return;}
  const paint=el('g',{class:'paint'}),ink=el('g',{class:'ink'});copy(parse(art.c),paint);copy(parse(art.l),ink);i.boil.append(paint,ink);
  if(restoring){ink.classList.add('ready');paint.classList.add('on');return;}
  const strokes=[...ink.querySelectorAll('*')].filter(e=>e.getTotalLength),each=Math.max(scripted.active?16:50,Math.min(260,(scripted.active?950:2200)/(strokes.length||1)));
  for(const p of strokes){
    if(!i.g.isConnected)return;
    p.style.setProperty('--t',each+'ms');p.classList.add('on');
    const len=p.getTotalLength(),start=performance.now();
    await new Promise(done=>{const step=now=>{if(!i.g.isConnected)return done();const k=Math.min(1,(now-start)/each),m=p.getScreenCTM(),root=$('stage').getScreenCTM();
      if(m&&root&&len){const q=p.getPointAtLength(k*len).matrixTransform(m).matrixTransform(root.inverse());$('nib').setAttribute('transform',`translate(${q.x} ${q.y})`);$('nib').setAttribute('visibility','visible');}
      k<1?requestAnimationFrame(step):done();};requestAnimationFrame(step);});
  }
  $('nib').setAttribute('visibility','hidden');ink.classList.add('ready');paint.classList.add('on');
}
function place(i){i.g.style.transform=`translate(${i.x}px,${i.y}px) scale(${i.s/72})`;}
function rain(g){for(let n=0;n<5;n++){const d=el('path',{d:`M${18+n*9} 52l-2 7`,stroke:'#3b82c4','stroke-width':2,'stroke-linecap':'round',class:'drop'});d.style.animationDelay=n*.19+'s';g.appendChild(d);}}
function drawArrows(){$('links').replaceChildren();
  for(const a of arrows.values()){const f=items.get(a.from),t=items.get(a.to);if(!f||!t)continue;
    if(a.route){drawStoryRoute(a);continue;}
    const [x1,y1,x2,y2]=[f.x+f.s/2,f.y+f.s/2,t.x+t.s/2,t.y+t.s/2],len=Math.hypot(x2-x1,y2-y1)||1,ux=(x2-x1)/len,uy=(y2-y1)/len;
    const sx=x1+ux*f.s*.5,sy=y1+uy*f.s*.5,ex=x2-ux*t.s*.5,ey=y2-uy*t.s*.5,mx=(sx+ex)/2+uy*40,my=(sy+ey)/2-ux*40;
    $('links').appendChild(el('path',{d:`M${sx} ${sy}Q${mx} ${my} ${ex} ${ey}M${ex-ux*16-uy*9} ${ey-uy*16+ux*9}L${ex} ${ey}L${ex-ux*16+uy*9} ${ey-uy*16-ux*9}`,fill:'none',stroke:'#222','stroke-width':3,'stroke-linecap':'round'}));
    if(a.label){const tx=el('text',{x:mx,y:a.feeding?my-6:my,'text-anchor':'middle','font-size':a.feeding?Math.min(18,Math.max(10,(ex-sx)/6)):22});tx.textContent=a.label;$('links').appendChild(tx);}}
}
const SCENES={watercycle:[],map:[],space:[],meadow:[['M0 500Q200 440 430 490T1000 470V600H0Z','#cfe8b0'],['M0 545Q300 500 600 545T1000 530V600H0Z','#b5da90']],
  sea:[['M0 480q60-30 125 0t125 0t125 0t125 0t125 0t125 0t125 0t125 0V600H0Z','#bfe0f5'],['M0 540q60-30 125 0t125 0t125 0t125 0t125 0t125 0t125 0t125 0V600H0Z','#9fd0ee']],
  night:[['M0 510Q250 450 500 505T1000 490V600H0Z','#8f9bc4']]};
function setScene(name){if(!SCENES[name]||name===scene)return;scene=name;
  $('stage').classList.toggle('space',name==='space');
  if(name==='space'){starField();return;}
  $('stage').classList.toggle('night',name==='night');
  $('back').replaceChildren(...SCENES[name].map(([d,c])=>el('path',{d,fill:c,stroke:'#222','stroke-width':2.5})));}
const notes=new Map();
function writing(op){
  const title=op.op==='title',id=title?'title':op.id,text=String(op.text||'').slice(0,title?40:48);if(!id||!text)return;
  notes.get(id)?.remove();
  const x=title?500:clamp(op.x,10,760,40),y=title?44:clamp(op.y,80,585,100);
  const t=el('text',{x,y,'font-size':title?36:21,'text-anchor':title?'middle':'start',class:'write'});t.textContent=text;
  $('things').appendChild(t);notes.set(id,t);}
function freeSpot(x,y,s){
  const hit=(a,b)=>[...items.values()].reduce((n,i)=>n+Math.max(0,Math.min(a+s,i.x+i.s)-Math.max(a,i.x))*Math.max(0,Math.min(b+s,i.y+i.s)-Math.max(b,i.y)),0);
  if(hit(x,y)<s*s*.15)return[x,y];
  let best=[x,y],score=Infinity;
  for(let a=10;a<=990-s;a+=40)for(let b=60;b<=590-s;b+=40){const v=hit(a,b)*10+Math.hypot(a-x,b-y);if(v<score){score=v;best=[a,b];}}
  return best;}
const actions=['still','walk','run','hop','fly','float','sway','bounce','spin','rain','idle'];
function resting(draw){
  if(/\b(rabbit|bunny|hare)\b/.test(draw))return 'rabbit';
  if(/\b(tree|forest|woods|flower)\b/.test(draw))return 'sway';
  if(/\b(bird|butterfly|bee)\b/.test(draw))return 'fly';
  if(/\b(cloud|balloon)\b/.test(draw))return 'float';
  return 'idle';
}
function motion(i,action){
  i.move.setAttribute('class','move '+action);
  if(action==='rain'&&!i.drops){i.drops=el('g');rain(i.drops);i.move.appendChild(i.drops);}
  if(action!=='rain'&&i.drops){i.drops.remove();i.drops=null;}
}
function travel(i,op){
  i.speed=0;i.g.style.transition='';
  const x=clamp(op.x,0,1000-i.s,i.x),y=clamp(op.y,0,600-i.s,i.y);
  const distance=Math.hypot(x-i.x,y-i.y);
  const base=resting(i.draw);
  const action=actions.includes(op.anim)?op.anim:
    base==='rabbit'?'hop':base==='fly'?'fly':'walk';
  const ms=op.duration??(distance?Math.round(clamp(distance*(action==='run'?2.4:5),650,3200,1500)):1800);
  if(x!==i.x)face(i,x<i.x);
  clearTimeout(i.timer);
  i.x=x;i.y=y;i.g.style.transitionDuration=ms+'ms';
  i.anim=['walk','run','hop','bounce'].includes(action)?base:action;
  motion(i,action);place(i);drawArrows();
  if(i.anim!==action)i.timer=setTimeout(()=>motion(i,i.anim),ms);
}
function apply(op,restoring=false){
  if(mode!=='story')return board.apply(op,restoring);
  if(op.op==='title'||op.op==='note'){writing(op);return;}
  if(op.op==='place'||op.op==='route'){mapOp(op);return;}
  if(op.op==='remove'&&notes.has(op.id)){notes.get(op.id).remove();notes.delete(op.id);return;}
  if(op.op==='scene'){setScene(op.name);if(restoring&&op.lesson)concept=structuredClone(op.lesson);return;}
  if(op.op==='sequence')return;
  if(op.op==='link')op={...op,op:'arrow',connected:true};
  if(op.op==='feed')op={op:'arrow',id:op.id,from:op.from,to:op.to,feeding:true,label:'is eaten by'};
  if(op.op==='arrow'){if(op.connected&&[...arrows.values()].some(a=>a.from===op.from&&a.to===op.to&&a.label===op.label))return;if(!arrows.has(op.id)){arrows.set(op.id,{from:op.from,to:op.to,connected:!!(op.connected||op.feeding),feeding:!!op.feeding,label:String(op.label||'').slice(0,30)});drawArrows();}return;}
  const old=items.get(op.id);
  if(op.op==='remove'){if(old)clearTimeout(old.timer);old?.g.remove();items.delete(op.id);arrows.delete(op.id);for(const [k,a] of arrows)if(a.from===op.id||a.to===op.id)arrows.delete(k);drawArrows();return;}
  if(op.op==='move'){if(old){
    const pieChange=old.parts&&['parts','filled','fraction','numerator','denominator'].some(k=>k in op);
    if(pieChange)updatePie(old,op);
    const stateChange=typeof op.state==='string'&&op.state!==old.state&&typeof op.draw==='string';
    if(stateChange)changeState(old,op);
    if((pieChange||stateChange)&&!['x','y','target','relation','anim'].some(k=>k in op))return;
    releaseRoutes(op.id);old.flight?.cancel();delete old.drop;if(!op.relation&&op.anim!=='fall')travel(old,op);}return;}
  if(old||typeof op.draw!=='string')return;
  if(!restoring&&scene==='map'&&concept.route){const size=clamp(op.s,80,110,96),spot=mapSpot(op.id,op.at,size);op={...op,s:size,...spot};}
  const s=clamp(op.s,80,320,180),[px,py]=restoring?[op.x,op.y]:freeSpot(clamp(op.x,0,1000-s,100),clamp(op.y,0,600-s,300),s),anim=actions.includes(op.anim)?op.anim:resting(op.draw.toLowerCase());
  const i={state:op.state,sketch:op.sketch,draw:op.draw.toLowerCase().slice(0,40),label:String(op.label||'').slice(0,30),s,anim,left:!!op.left,x:px,y:py,g:el('g',{class:'item'}),move:el('g',{class:'move '+anim}),boil:el('g')};
  place(i);i.move.appendChild(i.boil);i.g.appendChild(i.move);motion(i,anim);
  if(i.left)i.boil.setAttribute('transform','translate(72 0) scale(-1 1)');
  if(i.label){const t=el('text',{x:36,y:76,'text-anchor':'middle','font-size':1500/s});t.textContent=i.label;i.g.appendChild(t);}
  $('things').appendChild(i.g);items.set(op.id,i);
  if(restoring&&op.drop)i.drop=op.drop;
  if(op.seated){i.seated=true;i.move.style.scale='1 .8';}
  if(i.draw==='surface'){drawSurface(i);return;}
  if(Number.isInteger(op.parts)&&op.parts>0){
    Object.assign(i,{parts:op.parts,filled:op.filled??op.parts,fraction:op.fraction,numerator:op.numerator,denominator:op.denominator,anim:'still'});
    motion(i,'still');i.g.querySelector('text')?.remove();paintPie(i);drawArrows();return;
  }
  if(restoring&&op.speed)coast(i,op.speed);
  if(!paintPlanet(i)&&!illustrate(i))i.ready=lookup(i.draw).then(a=>{
    if(!i.boil.isConnected)return;
    if(!a&&!restoring&&lessonKit&&!scripted.active)requestArt(op.id,i);
    return sketch(i,a,restoring);
  });
  drawArrows();
}
// Pictures the library lacks are sketched by the model after the turn, without holding it up.
const artQueue=new Map();let artTimer=0;
function requestArt(id,i){
  artQueue.set(id,i);clearTimeout(artTimer);
  artTimer=setTimeout(async()=>{
    const batch=[...artQueue].slice(0,6);artQueue.clear();
    try{
      const r=await lessonFetch('/api/art',{method:'POST',body:JSON.stringify({things:batch.map(([id,i])=>({id,draw:i.draw,label:i.label}))})});
      const {sketches}=r.ok?await r.json():{sketches:{}};
      for(const [id,i] of batch){
        if(!sketches[id]||items.get(id)!==i||!i.boil.isConnected)continue;
        i.sketch=sketches[id];i.boil.replaceChildren();illustrate(i);
        i.boil.animate([{opacity:0},{opacity:1}],{duration:300});save();
      }
    }catch(e){console.warn('art',e);}
  },60);
}
// A prepared state of the same object: the old picture shrinks away and the new one is sketched in place.
function changeState(i,op){
  Object.assign(i,{state:op.state,draw:op.draw.toLowerCase().slice(0,40),sketch:op.sketch});
  const old=[...i.boil.childNodes];
  i.boil.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.85)'}],{duration:350,easing:'ease-in'}).finished.catch(()=>{}).then(()=>{
    if(!i.boil.isConnected)return;
    old.forEach(n=>n.remove());
    if(!illustrate(i))i.ready=lookup(i.draw).then(a=>{if(i.boil.isConnected)return sketch(i,a,false);});
    i.boil.animate([{opacity:0},{opacity:1}],{duration:300});
  });
}
