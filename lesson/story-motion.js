// All positions use object bounds, independent of subject names or transcript language.
function face(i,left){
  i.left=left;
  i.move.style.scale=(left?'-1':'1')+(i.seated?' .8':' 1');
}
function relativePosition(i,target,relation){
  const gap=16;
  let x=target.x+(target.s-i.s)/2,y=target.y+(target.s-i.s)/2;
  switch(relation){
    case 'above':case 'on':case 'head':y=target.y-i.s-(relation==='above'?gap:0);break;
    case 'below':case 'under':y=target.y+target.s+gap;break;
    case 'inside':break;
    case 'behind':case 'in_front':
      x+=target.s*.36; y=target.y+target.s-i.s;
      if(relation==='behind')target.g.before(i.g);else target.g.after(i.g);
      break;
    default:{
      const room=target.x+target.s+gap+i.s<=1000;
      const left=relation==='left'||(relation!=='right'&&(!room||(i.x<target.x&&target.x>=gap+i.s)));
      x=left?target.x-i.s-gap:target.x+target.s+gap;
      y=target.y+target.s-i.s;
    }
  }
  return {x:clamp(x,0,1000-i.s,i.x),y:clamp(y,0,600-i.s,i.y)};
}
function align(i,target,relation){
  if(!target||target===i)return;
  if(target.marks){i.y=480-i.s;place(i);return;}
  if(relation==='inside')i.s=Math.min(i.s,target.s*.55);
  const below=['under','below'].includes(relation);
  if(below||['on','head','above'].includes(relation)){
    i.s=Math.min(i.s,580-target.s);
    target.y=below?Math.min(target.y,580-i.s-target.s):Math.max(target.y,i.s+16);
  }else if(['beside','left','right'].includes(relation)){
    if(relation==='left')target.x=Math.max(target.x,i.s+16);
    if(relation==='right')target.x=Math.min(target.x,984-i.s-target.s);
  }
  place(target);Object.assign(i,relativePosition(i,target,relation));place(i);
}
function fallTo(i,target,relation,ms=1800){
  const size=Math.min(i.s,target?target.s*.44:i.s);
  const cx=target?target.x+target.s/2:i.x+i.s/2;
  const contact=Math.max(0,(target?target.y:530)-size*.95);
  const start=Math.max(0,Math.min(i.y,contact-100));
  const dx=target&&relation==='head'?(cx>500?-1:1)*(target.s/2+size):0;
  i.x=clamp(cx+dx-size/2,0,1000-size,0);i.s=size;
  i.y=dx?Math.min(600-size,target.y+target.s-size):contact;
  i.anim='idle';motion(i,'idle');clearTimeout(i.timer);
  i.g.style.transition='none';place(i);i.g.getBoundingClientRect();i.g.style.transition='';
  i.drop={start,contact,dx};playDrop(i,ms);
}
function composeStory(ops){
  for(const op of ops){
    if(!['add','move'].includes(op.op))continue;
    const i=items.get(op.id),target=items.get(op.target);
    if(!i)continue;
    if(op.anim==='fall')fallTo(i,target,op.relation);
    else if(op.relation)align(i,target,op.relation);
  }
  drawArrows();
}
function playDrop(i,duration=1800){
  if(!i.drop||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const {start,contact,dx}=i.drop;
  const frames=[];
  for(let j=0;j<=96;j++){
    const t=j/96,u=Math.max(0,Math.min(1,(t-.15)/.36)),v=Math.max(0,Math.min(1,(t-.51)/.38));
    const y=t<.51?start+(contact-start)*u*u:contact+(i.y-contact)*v*v-144*v*(1-v);
    const bounce=t>.89?14*Math.sin(Math.PI*(t-.89)/.11):0;
    frames.push({transform:'translate('+(i.x-dx*(1-v))+'px,'+(y-bounce)+'px) scale('+i.s/72+')'});
  }
  i.flight?.cancel();i.flight=i.g.animate(frames,{duration});
}

// Reserve space for both artwork and edge labels. Keep paths on the same board.
function layoutStoryLinks(){
  if(concept.active)renderConcept();
  if(scene==='map'){drawArrows();return;}  // map positions carry meaning: never rearrange
  const edges=[...arrows.values()].filter(a=>a.connected&&items.has(a.from)&&items.has(a.to));
  if(!edges.length)return;
  const ids=[...new Set(edges.flatMap(a=>[a.from,a.to]))];
  function arrange(dir){
    const g=new dagre.graphlib.Graph({multigraph:true});
    g.setGraph({rankdir:dir,nodesep:44,ranksep:74,edgesep:32,marginx:20,marginy:20});
    ids.forEach((id,j)=>g.setNode('n'+j,{width:148,height:148,id}));
    edges.forEach((a,j)=>g.setEdge('n'+ids.indexOf(a.from),'n'+ids.indexOf(a.to),
      {a,width:a.label?Math.min(190,a.label.length*10+20):0,height:a.label?32:0,labelpos:'c'},'e'+j));
    dagre.layout(g);
    const {width,height}=g.graph(),scale=Math.min(1.38,980/width,575/height);
    return {g,scale,x:(1000-width*scale)/2,y:(600-height*scale)/2};
  }
  const lr=arrange('LR'),tb=arrange('TB');
  const {g,scale,x,y}=lr.scale>=tb.scale?lr:tb;
  function project(p){return {x:x+scale*p.x,y:y+scale*p.y};}
  for(const key of g.nodes()){
    const n=g.node(key),i=items.get(n.id),pos=project(n);
    i.s=148*scale;i.x=pos.x-i.s/2;i.y=pos.y-i.s/2;place(i);
  }
  for(const key of g.edges()){
    const edge=g.edge(key);
    edge.a.route={points:edge.points.map(project),label:edge.a.label?project(edge):null,
      width:edge.width*scale,size:Math.min(21,18*scale)};
  }
  drawArrows();
}
function drawStoryRoute(a){
  const {points,label,width,size}=a.route,tip=points.at(-1),prev=points.at(-2);
  const angle=Math.atan2(tip.y-prev.y,tip.x-prev.x);
  const layer=$('links');
  layer.append(el('polyline',{points:points.map(p=>p.x+','+p.y).join(' '),fill:'none',stroke:'#50748a','stroke-width':2.5,'stroke-linejoin':'round'}),
    el('path',{d:'M0 0 L-12 -6 L-12 6 Z',fill:'#50748a',transform:'translate('+tip.x+' '+tip.y+') rotate('+angle*180/Math.PI+')'}));
  if(label){
    const tx=el('text',{x:label.x,y:label.y,'dominant-baseline':'central','text-anchor':'middle','font-size':size});
    tx.textContent=a.label;layer.append(el('rect',{x:label.x-width/2,y:label.y-size*.8,width,height:size*1.6,rx:9,fill:'#fffdf7'}),tx);
    if(tx.getComputedTextLength()>width-5)tx.setAttribute('font-size',size*(width-5)/tx.getComputedTextLength());
  }
}
function releaseRoutes(id){
  for(const a of arrows.values())if(a.from===id||a.to===id)delete a.route;
}

function delayStep(ms,signal){
  return new Promise(resolve=>{
    if(signal.aborted)return resolve();
    const id=setTimeout(done,ms);
    function done(){clearTimeout(id);signal.removeEventListener('abort',done);resolve();}
    signal.addEventListener('abort',done,{once:true});
  });
}
async function runStep(step,signal){
  const i=items.get(step.id),target=items.get(step.target);
  if(signal.aborted||!i||i===target)return;
  releaseRoutes(step.id);
  const action=step.action,ms=matchMedia('(prefers-reduced-motion: reduce)').matches?0:
    clamp(step.ms,160,4000,action==='stop'?400:1100);
  clearTimeout(i.timer);i.flight?.cancel();delete i.drop;
  if(action==='travel')return travelAlong(i,step.along||[],clamp(step.ms,800,9000,3500),signal);
  const side=target?Math.sign(target.x-i.x)||1:i.left?-1:1;
  if(action==='impulse'||action==='coast'){
    if(action==='impulse'&&target&&ms){
      const dx=i.x-target.x+(target.x<i.x?-target.s:i.s);
      const dy=i.y+i.s-target.y-target.s;
      target.g.animate([{translate:'0px 0px'},{translate:dx+'px '+dy+'px',offset:.5},{translate:'0px 0px'}],{duration:500});
      await delayStep(250,signal);
      if(signal.aborted)return;
    }
    coast(i,step.speed);
  }else if(action==='fall')fallTo(i,target,step.relation,ms);
  else if(['move','approach','follow','flee','jump'].includes(action)){
    let dest={x:step.x,y:step.y};
    if(target)dest=action==='flee'?{x:i.x-side*300,y:i.y}:relativePosition(i,target,step.relation||'beside');
    travel(i,{...dest,anim:step.anim||(action==='jump'?'hop':action==='flee'?'run':'walk'),duration:ms});
  }else if(action==='turn'){
    face(i,target?side<0:!i.left);
  }else if(action==='sit'||action==='stand'){
    i.seated=action==='sit';face(i,i.left);
  }else if(action==='stop'){
    i.speed=0;i.anim='still';motion(i,'still');
  }else if(['bend','point','drink','eat','consume'].includes(action)){
    const tilt=action==='point'?9:22;
    const pose='translateX('+(side*5)+'px) rotate('+(side*tilt)+'deg)';
    if(ms)i.move.animate([{transform:'none'},{transform:pose},{transform:pose},{transform:'none'}],{duration:ms,easing:'ease-in-out'});
    if(target&&action==='consume'&&ms)target.g.animate([{opacity:1},{opacity:0}],{duration:ms,fill:'forwards'});
  }
  await delayStep(ms,signal);
  if(signal.aborted)return;
  if(action==='consume'&&target)apply({op:'remove',id:step.target});
  if(['move','approach','follow','flee','jump'].includes(action))motion(i,i.anim);
  drawArrows();
}
async function playSequence(steps,signal){
  const beats=[];
  for(const step of steps){
    if(!step.parallel||!beats.length)beats.push([]);
    beats.at(-1).push(step);
  }
  // Start after the actors' pen strokes have appeared, with a bounded wait for slow artwork.
  await Promise.race([Promise.all([...items.values()].map(i=>i.ready)),delayStep(2600,signal)]);
  for(const beat of beats){
    if(signal.aborted)return;
    // One malformed step must not undo the whole teaching turn.
    await Promise.all(beat.map(step=>runStep(step,signal).catch(e=>console.warn('Skipped step',step,e))));
  }
}
