// Lesson prep: a subject and the teacher's plan become a reviewed visual kit.
// During the lesson, kit concepts named in speech are drawn at once from the
// prepared artwork; the model is only asked for what the sentence adds.
const kitKey='livepen.kit.v1';
let lessonKit=null,lessonSubject='general';
try{
  const saved=JSON.parse(localStorage.getItem(kitKey)||'null');
  if(saved){lessonKit=saved.kit||null;lessonSubject=saved.subject||lessonKit?.subject||'general';}
}catch{}
function saveKit(){
  try{localStorage.setItem(kitKey,JSON.stringify({kit:lessonKit,subject:lessonSubject}));}catch{}
  showKitInfo();
}
function showKitInfo(){
  const info=document.getElementById('prepInfo');
  if(!info)return;
  const n=lessonKit?lessonKit.concepts.length+lessonKit.places.length:0;
  info.textContent=lessonKit?'Prepared · '+lessonKit.topic+' · '+n+' visuals':'';
}

// Longest aliases win, so "silk road" is not also read as "silk".
const spoken=t=>t.toLowerCase().replace(/[’'`]/g,'').replace(/-/g,' ');
function kitMatches(text,kit){
  const lower=spoken(text);
  const entries=[];
  for(const c of kit.concepts)for(const a of c.aliases)entries.push({a,c,place:false});
  for(const p of kit.places||[])for(const a of p.aliases)entries.push({a,c:p,place:true});
  entries.sort((x,y)=>y.a.length-x.a.length);
  const taken=[],hits=[];let rest=lower;
  for(const e of entries){
    const safe=spoken(e.a).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const re=new RegExp('(^|[^a-z0-9])('+safe+')(?:e?s)?(?=$|[^a-z0-9])','g');
    for(const m of lower.matchAll(re)){
      const start=m.index+m[1].length,end=m.index+m[0].length;
      if(taken.some(([s,t])=>start<t&&end>s))continue;
      taken.push([start,end]);hits.push({...e,start});
      rest=rest.slice(0,start)+' '.repeat(end-start)+rest.slice(end);
    }
  }
  hits.sort((a,b)=>a.start-b.start);
  return {hits,rest};
}
const KIT_FILLER=new Set(('a an the and or of to in on at by for with from then now next also so here there this that these those '+
  'we you they it its is are was were be been have has had will can some many more like such as see look imagine picture let lets '+
  "let's us our their very just first second third finally today well okay ok and too both").split(' '));

// Draw the kit concepts and places named in one sentence. Returns null when the
// sentence is not about the kit or should be left to the model entirely.
function kitMoment(said){
  if(!lessonKit||!['auto','story'].includes($('style').value))return null;
  if(/\b(?:not|no|never|without|don't|doesn't|didn't|isn't|wasn't|remove|delete|erase|instead|compare|graph|chart|plot|diagram|equation|concept map)\b|\?/i.test(said))return null;
  const {hits,rest}=kitMatches(said,lessonKit);
  if(!hits.length)return null;
  if(mode!=='story'&&canvasNow().length)return null;
  if(mode!=='story'){mode='story';showStyle();}
  if(!boardTitle)boardTitle=lessonKit.topic;
  const ops=[],seen=new Set();
  const places=hits.filter(h=>h.place).map(h=>h.c.id);
  const routeAsked=hits.some(h=>!h.place&&h.c.kind==='route');
  if(lessonKit.places.length&&(places.length||routeAsked)){
    revealPlaces(places,routeAsked);
    ops.push({op:'scene',name:'map'});
  }
  const shown=[];
  for(const {c,place} of hits){
    if(place||c.kind==='route'||seen.has(c.id))continue;
    seen.add(c.id);
    if(items.has(c.id)){shown.push(c.id);continue;}
    const op=kitAdd(c);apply(op);ops.push(op);
  }
  // On a prepared diagram the mover travels through the named parts, in the order said.
  const mover=lessonKit.layout?.mover,s=spoken(said);
  if(mover&&places.length&&(hits.some(h=>h.c.id===mover.id)||mover.when.some(w=>s.includes(w)))){
    const c=lessonKit.concepts.find(x=>x.id===mover.id);
    if(c&&!items.has(c.id)){const op=kitAdd(c);apply(op);ops.push(op);}
    if(c)ops.push({op:'sequence',steps:[{id:c.id,action:'travel',along:places,ms:1400+700*places.length}],local:true});
  }
  for(const id of shown)focusObject({decision:'highlight',focus:id});
  if(places.length||routeAsked)renderConcept();
  const words=rest.match(/[a-z0-9']+/g)||[];
  return {ops,complete:words.every(w=>KIT_FILLER.has(w)),labels:[...new Set(hits.map(h=>h.c.label))]};
}
// While the teacher is still speaking: show prepared things and parts already named. No model call.
function kitPreview(text){
  if(!lessonKit||!['auto','story'].includes($('style').value)||!text)return;
  if(/\b(?:not|no|never|without|don't|doesn't|isn't|instead|remove|delete|erase)\b/i.test(text))return;
  if(mode!=='story'&&canvasNow().length)return;
  const {hits}=kitMatches(text,lessonKit),places=hits.filter(h=>h.place).map(h=>h.c.id);
  if(!hits.length)return;
  if(mode!=='story'){mode='story';showStyle();}
  if(places.length&&lessonKit.places.length){revealPlaces(places,false);renderConcept();}
  for(const {c,place} of hits)if(!place&&c.kind!=='route'&&!items.has(c.id))apply(kitAdd(c));
}
// Where a new picture goes on the map: above its place, stacking upwards, or in the top strip.
function mapSpot(id,at,s){
  const r=scene==='map'&&concept.route;if(!r)return null;
  const home=r.places.find(p=>p.id===at);
  r.anchors??={};
  const project=placeProjector(r.places);
  if(!home&&project.layout){const free=[...items.values()].filter(i=>i.x<200).length;return {x:40,y:40+free%5*112};}
  if(!home){const free=[...items.values()].filter(i=>i.y<150).length;return {x:30+free%9*108,y:40};}
  const pt=project(home);
  const stack=(r.anchors[at]??=[]).filter(o=>o!==id&&items.has(o));
  r.anchors[at]=[...stack,id];
  if(!r.shown.includes(at))r.shown.push(at);
  if(project.layout)return {x:clamp(pt.x-s/2+stack.length*(s*.6),0,1000-s,0),y:clamp(pt.y-s/2,0,600-s,0)};
  return {x:clamp(pt.x-s/2,0,1000-s,0),y:Math.max(40,pt.y-s-14-stack.length*(s+4))};
}
function kitAdd(c){
  const map=scene==='map'&&concept.route,s=map?(lessonKit?.layout?64:96):170,n=[...items.keys()].length;
  let x=90+(n%4)*230,y=n%8<4?190:360;
  if(map)({x,y}=mapSpot(c.id,c.at,s));
  const op={op:'add',id:c.id,draw:c.draw,label:c.standin?c.label:'',x,y,s};
  if(c.at)op.at=c.at;
  if(c.sketch)op.sketch=c.sketch;
  if(c.anim)op.anim=c.anim;
  // A divisible whole is the subject of the lesson: centre it, leaving room for the fraction below.
  if(c.states?.length){const s=c.states[0];Object.assign(op,{draw:s.draw,state:s.name});delete op.sketch;if(s.sketch)op.sketch=s.sketch;}
  if(c.divisible)Object.assign(op,{parts:1,filled:1,label:'',s:map?96:220},map?{}:{x:390,y:110});
  return op;
}

// Map commands from the model: reveal a place (kit or new, with coordinates) or a path.
function ensureMap(){
  if(!(scene==='map'&&concept.route)){
    concept={active:true,route:{places:structuredClone(lessonKit?.places||[]),order:[...(lessonKit?.route||[])],shown:[],line:false,paths:[],
      ...lessonKit?.layout?{layout:structuredClone(lessonKit.layout)}:{}}};
    apply({op:'scene',name:'map'});
  }
  concept.route.paths??=[];
  return concept.route;
}
function mapOp(op){
  const r=ensureMap();
  if(op.op==='place'){
    if(!r.places.some(p=>p.id===op.id)){
      const label=String(op.label||op.id).slice(0,40);
      if(r.layout&&Number.isFinite(op.x)&&Number.isFinite(op.y))r.places.push({id:op.id,label,aliases:[],x:op.x,y:op.y,s:10});
      else if(!r.layout&&Number.isFinite(op.lat)&&Number.isFinite(op.lon))r.places.push({id:op.id,label,aliases:[],lat:op.lat,lon:op.lon});
      else return;
    }
    if(!r.shown.includes(op.id))r.shown.push(op.id);
  }else if(op.op==='route'){
    const path=op.path.filter(id=>r.places.some(p=>p.id===id));
    if(path.length>1&&!r.paths.some(p=>p.join()===path.join()))r.paths.push(path);
  }
  renderConcept();
}
// Move an actor through places in order, then leave it at the last one.
async function travelAlong(i,along,ms,signal){
  const r=scene==='map'&&concept.route;if(!r)return;
  const project=placeProjector(r.places);
  const stops=along.map(id=>r.places.find(p=>p.id===id)).filter(Boolean).map(project);
  if(!stops.length)return;
  const lift=project.layout?i.s/2:i.s+8;  // on a diagram the thing passes through each part
  const frames=[{x:i.x,y:i.y},...stops.map(p=>({x:clamp(p.x-i.s/2,0,1000-i.s,0),y:clamp(p.y-lift,0,600-i.s,0)}))];
  const last=frames.at(-1);
  face(i,last.x<i.x);motion(i,/bird|plane/.test(i.draw)?'fly':'walk');
  i.g.style.transition='none';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduce)i.flight=i.g.animate(frames.map(f=>({transform:`translate(${f.x}px,${f.y}px) scale(${i.s/72})`})),{duration:ms,easing:'ease-in-out'});
  i.x=last.x;i.y=last.y;place(i);
  if(!reduce)await delayStep(ms,signal);
  i.g.getBoundingClientRect();i.g.style.transition='';
  motion(i,i.anim||'still');drawArrows();
}

// A schematic map of the prepared places: approximate coordinates, no borders.
function revealPlaces(ids,routeAsked){
  const r=scene==='map'&&concept.route?concept.route:
    {places:structuredClone(lessonKit.places),order:[...lessonKit.route],shown:[],line:false,
     ...lessonKit.layout?{layout:structuredClone(lessonKit.layout)}:{}};
  r.shown=[...new Set([...r.shown,...ids])];
  r.line=r.line||routeAsked;
  concept={active:true,route:r};
  apply({op:'scene',name:'map'});
}
// A layout diagram is one square frame (x 220..780, y 30..590); coordinates are 0..100 inside it.
const LAYOUT_FRAME={x:220,y:30,size:560};
function placeProjector(places){
  if(places.some(p=>Number.isFinite(p.x))){
    const f=LAYOUT_FRAME,project=p=>({x:f.x+p.x*f.size/100,y:f.y+p.y*f.size/100});
    project.layout=true;return project;
  }
  const lats=places.map(p=>p.lat),lons=places.map(p=>p.lon);
  let w=Math.min(...lons),e=Math.max(...lons),s=Math.min(...lats),n=Math.max(...lats);
  const padLon=Math.max(4,(e-w)*.1),padLat=Math.max(3,(n-s)*.2);
  w-=padLon;e+=padLon;s-=padLat;n+=padLat;
  // The map fills y 170..570; the strip above holds things that belong to no place.
  const k=Math.cos((s+n)/2*Math.PI/180),scale=Math.min(920/((e-w)*k),400/(n-s));
  const cx=(w+e)/2,cy=(s+n)/2;
  const project=p=>({x:500+(p.lon-cx)*k*scale,y:370-(p.lat-cy)*scale});
  project.bounds={w,e,s,n};
  return project;
}
// A sketch (100x100 parts) as an SVG node at x,y with the given size.
function sketchNode(parts,x,y,size,opacity=1){
  const f=el('foreignObject',{x,y,width:size,height:size,opacity}),cv=document.createElement('canvas'),k=Math.min(4,2*devicePixelRatio);
  cv.width=cv.height=Math.round(size*k);cv.style.cssText=`width:${size}px;height:${size}px;display:block`;f.append(cv);
  const ctx=cv.getContext('2d');ctx.scale(size*k/100,size*k/100);paintSketch(ctx,parts);
  return f;
}
// The prepared diagram: its outline, then each part once the teacher has named it.
function drawLayout(r){
  const back=$('back'),project=placeProjector(r.places),f=LAYOUT_FRAME,unit=f.size/100;
  const add=(tag,attrs,text)=>{const node=el(tag,attrs);if(text)node.textContent=text;back.append(node);return node;};
  back.replaceChildren();
  add('rect',{width:1000,height:600,fill:'#fbf8f2'});
  if(r.layout.backdrop?.length)back.append(sketchNode(r.layout.backdrop,f.x,f.y,f.size,.55));
  const byId=new Map(r.places.map(p=>[p.id,p]));
  for(const ids of [r.line?r.order:[],...(r.paths||[])]){
    const path=ids.map(id=>byId.get(id)).filter(Boolean).map(project);
    if(path.length<2)continue;
    add('path',{d:'M'+path.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join('L'),fill:'none',stroke:'#c2410c','stroke-width':3,'stroke-dasharray':'8 7','stroke-linecap':'round',opacity:.7});
  }
  r.drawn??=[];const taken={left:[],right:[]};
  for(const p of r.places){
    if(!r.shown.includes(p.id))continue;
    const {x,y}=project(p),size=Math.max(30,(p.s||10)*unit),left=p.x<50;
    // Only a part named just now animates in; the rest stay as they were.
    const g=el('g',r.drawn.includes(p.id)?{}:{class:'liveReveal'});back.append(g);
    if(!r.drawn.includes(p.id))r.drawn.push(p.id);
    let ly=y;const side=taken[left?'left':'right'];
    while(side.some(t=>Math.abs(t-ly)<26))ly+=26;
    side.push(ly);
    if(p.sketch)g.append(sketchNode(p.sketch,x-size/2,y-size/2,size));
    else g.append(el('circle',{cx:x,cy:y,r:9,fill:'#c2410c',stroke:'#fff','stroke-width':2}));
    // Label outside the outline, with a leader line to the part.
    const lx=left?f.x-14:f.x+f.size+14;
    g.append(el('path',{d:`M${x+(left?-size/2:size/2)} ${y}L${lx+(left?6:-6)} ${ly}`,stroke:'#475569','stroke-width':1.2}));
    const t=el('text',{x:lx,y:ly+6,'text-anchor':left?'end':'start','font-size':20,style:'fill:#1f2937;font-family:system-ui'});
    t.textContent=p.label;g.append(t);
  }
}
function drawRouteMap(r){
  if(r.layout)return drawLayout(r);
  const back=$('back'),project=placeProjector(r.places),{w,e,s,n}=project.bounds;
  const add=(tag,attrs,text)=>{const node=el(tag,attrs);if(text)node.textContent=text;back.append(node);return node;};
  back.replaceChildren();
  add('rect',{width:1000,height:600,fill:'#f4ead2'});
  const step=Math.max(e-w,n-s)>40?10:5;
  for(let lon=Math.ceil(w/step)*step;lon<=e;lon+=step){
    const x=project({lon,lat:0}).x;
    add('path',{d:`M${x} 40V590`,stroke:'#dccfae','stroke-width':1});
    add('text',{x:x+3,y:586,'font-size':11,style:'fill:#9a8a66;font-family:system-ui'},Math.abs(lon)+'°'+(lon<0?'W':'E'));
  }
  for(let lat=Math.ceil(s/step)*step;lat<=n;lat+=step){
    const y=project({lon:0,lat}).y;
    if(y<40||y>590)continue;
    add('path',{d:`M0 ${y}H1000`,stroke:'#dccfae','stroke-width':1});
    add('text',{x:6,y:y-3,'font-size':11,style:'fill:#9a8a66;font-family:system-ui'},Math.abs(lat)+'°'+(lat<0?'S':'N'));
  }
  const byId=new Map(r.places.map(p=>[p.id,p]));
  const lines=[r.line?r.order:r.order.filter(id=>r.shown.includes(id)),...(r.paths||[])];
  for(const ids of lines){
    const path=ids.map(id=>byId.get(id)).filter(Boolean).map(project);
    if(path.length<2)continue;
    const d='M'+path.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join('L');
    add('path',{d,fill:'none',stroke:'#e7c98f','stroke-width':12,'stroke-linecap':'round','stroke-linejoin':'round'});
    const trail=add('path',{d,fill:'none',stroke:'#9c4a1f','stroke-width':3.5,'stroke-dasharray':'10 9','stroke-linecap':'round','stroke-linejoin':'round'});
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)
      trail.append(el('animate',{attributeName:'stroke-dashoffset',from:0,to:-38,dur:'1.4s',repeatCount:'indefinite'}));
  }
  const onPath=new Set((r.paths||[]).flat()),boxes=[];
  const free=(x,y,w)=>!boxes.some(b=>Math.abs(b.x-x)<(b.w+w)/2+4&&Math.abs(b.y-y)<22);
  for(const p of r.places){
    const named=r.shown.includes(p.id);
    if(!named&&!(r.line&&r.order.includes(p.id))&&!onPath.has(p.id))continue;
    const {x,y}=project(p);
    add('circle',{cx:x,cy:y,r:named?7:4,fill:named?'#7a2e12':'#fff8e8',stroke:'#7a2e12','stroke-width':2});
    if(!named)continue;
    const w=p.label.length*9.5;
    const ly=[y+26,y-14,y+46,y-34].find(t=>free(x,t,w))??y+26;
    boxes.push({x,y:ly,w});
    add('text',{x,y:ly,'text-anchor':'middle','font-size':19,class:'liveReveal',
      style:'paint-order:stroke;stroke:#f4ead2;stroke-width:5px'},p.label);
  }
  add('text',{x:994,y:22,'text-anchor':'end','font-size':12,style:'fill:#8a7a58;font-family:system-ui'},
    'Approximate locations from lesson prep · borders not shown');
}

// Dialog: subject, plan, review.
async function runPrep(){
  const plan=$('prepPlan').value.trim(),status=$('prepStatus');
  lessonSubject=$('prepSubject').value;
  if(!plan){lessonKit=null;saveKit();renderKit();status.textContent='Subject saved. Add a plan to prepare visuals.';return;}
  $('tryDemo').disabled=$('drawCustom').disabled=$('compileScript').disabled=$('prepRun').disabled=true;status.textContent='Preparing visuals… this can take up to a minute.';
  try{
    const r=await lessonFetch('/api/prepare',{method:'POST',body:JSON.stringify({subject:lessonSubject,plan})});
    const data=await r.json().catch(()=>({}));
    if(!r.ok||!data.kit)throw Error(data.error||(r.status===429?'Too many requests, try again shortly.':'Preparation failed.'));
    lessonKit=data.kit;lessonKit.plan=plan;saveKit();renderKit();
    status.textContent='Review the visuals. Remove anything you will not teach.';
  }catch(e){status.textContent=e.message;}
  finally{$('tryDemo').disabled=$('drawCustom').disabled=$('compileScript').disabled=$('prepRun').disabled=false;}
}
function renderKit(){
  const list=$('prepResult');list.replaceChildren();
  if(!lessonKit){list.hidden=true;return;}
  list.hidden=false;
  const head=document.createElement('p');
  head.textContent=lessonKit.topic+(lessonKit.summary?' — '+lessonKit.summary:'');
  list.append(head);
  // Rules the prep agent wrote for this lesson; the teacher can edit them, one per line.
  const rulesBox=document.createElement('details');rulesBox.open=true;
  const summary=document.createElement('summary');
  summary.textContent='Lesson rules for the illustrator'+(lessonKit.features?.length?' · board features: '+lessonKit.features.join(', '):'');
  const rules=document.createElement('textarea');
  rules.setAttribute('aria-label','Lesson rules, one per line');rules.style.minHeight='90px';
  rules.value=(lessonKit.rules||[]).join('\n');
  rules.placeholder='No lesson-specific rules. Add one per line, for example how a thing should change as you teach.';
  rules.onchange=()=>{lessonKit.rules=rules.value.split('\n').map(r=>r.trim()).filter(Boolean).slice(0,12).map(r=>r.slice(0,240));saveKit();};
  rulesBox.append(summary,rules);list.append(rulesBox);
  const row=(entry,kind,detail,thumb)=>{
    const li=document.createElement('li'),name=document.createElement('strong'),info=document.createElement('span'),x=document.createElement('button');
    name.textContent=entry.label;info.textContent=detail;x.textContent='Remove';x.setAttribute('aria-label','Remove '+entry.label);
    x.onclick=()=>{
      lessonKit[kind]=lessonKit[kind].filter(e=>e.id!==entry.id);
      if(kind==='places')lessonKit.route=lessonKit.route.filter(id=>id!==entry.id);
      lessonKit.relations=lessonKit.relations.filter(r=>r.from!==entry.id&&r.to!==entry.id);
      if(!lessonKit.concepts.length&&!lessonKit.places.length)lessonKit=null;
      saveKit();renderKit();
    };
    li.append(thumb||document.createElement('span'),name,info,x);ul.append(li);
  };
  const ul=document.createElement('ul');list.append(ul);
  for(const c of lessonKit.concepts){
    const svg=el('svg',{viewBox:'0 0 72 72',width:44,height:44});
    if(c.divisible){
      const look=pieLook(c.draw);
      svg.append(el('circle',{cx:36,cy:36,r:30,fill:look.fill,stroke:look.edge,'stroke-width':2}));
      for(let k=0;k<c.divisible;k++){const a=-Math.PI/2+k*2*Math.PI/c.divisible;svg.append(el('path',{d:`M36 36L${36+30*Math.cos(a)} ${36+30*Math.sin(a)}`,stroke:look.edge,'stroke-width':1.5}));}
    }else if(c.sketch){
      const f=el('foreignObject',{width:72,height:72}),cv=document.createElement('canvas');
      cv.width=cv.height=144;cv.style.cssText='width:72px;height:72px';f.append(cv);svg.append(f);
      const ctx=cv.getContext('2d');ctx.scale(1.44,1.44);paintSketch(ctx,c.sketch);
    }else if(c.kind!=='route')lookup(c.draw).then(art=>{if(art){const g=el('g');copy(parse(art.c),g);copy(parse(art.l),g);svg.append(g);}});
    const how=c.states?.length?'changes: '+c.states.map(s=>s.name).join(' → '):c.kind==='route'?'route on the map':c.divisible?'whole pie, cut into '+c.divisible+' slices':c.sketch?'prepared sketch':c.standin?'picture: '+c.draw:'picture';
    row(c,'concepts',' · '+how+' · says: '+c.aliases.join(', '),svg);
  }
  for(const p of lessonKit.places){
    if(!lessonKit.layout){row(p,'places',` · map point ${p.lat}, ${p.lon} · says: ${p.aliases.join(', ')}`);continue;}
    const svg=el('svg',{viewBox:'0 0 72 72',width:44,height:44});
    if(p.sketch)svg.append(sketchNode(p.sketch,0,0,72));
    row(p,'places',' · part of the diagram'+(p.sketch?'':' (marked with a dot)')+' · says: '+p.aliases.join(', '),svg);
  }
  if(lessonKit.relations.length){
    const rel=document.createElement('p');
    const label=id=>lessonKit.concepts.find(c=>c.id===id)?.label||id;
    rel.textContent='Expected links (drawn only once you say them): '+lessonKit.relations.map(r=>label(r.from)+' '+r.label+' '+label(r.to)).join('; ');
    list.append(rel);
  }
}
async function initPrep(){
  const select=$('prepSubject');
  try{
    const domains=await (await fetch('/api/domains')).json();
    select.replaceChildren(...domains.map(d=>new Option(d.label,d.key)));
  }catch{select.replaceChildren(new Option('General','general'));}
  select.value=lessonSubject;
  if(lessonKit?.plan)$('prepPlan').value=lessonKit.plan;
  $('prepOpen').onclick=()=>{renderKit();$('prepDialog').showModal();};
  $('prepRun').onclick=runPrep;
  select.onchange=()=>{lessonSubject=select.value;if(lessonKit)lessonKit.subject=lessonSubject;saveKit();};
  $('prepClear').onclick=()=>{lessonKit=null;$('prepPlan').value='';saveKit();renderKit();$('prepStatus').textContent='Lesson prep cleared.';};
  showKitInfo();
}
