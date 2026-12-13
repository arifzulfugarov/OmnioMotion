// Feed complete sentences to the director, without previewing future events.
function teachingMoments(text){
  const sentences=typeof Intl.Segmenter==='function'
    ?[...new Intl.Segmenter(undefined,{granularity:'sentence'}).segment(text)].map(v=>v.segment)
    :text.split(/(?<=[.!?])\s+/);
  const parts=[];
  for(let sentence of sentences.flatMap(s=>s.split(/\n+|;\s+|,\s+(?=(?:now |then |next |imagine ))/i))){
    sentence=sentence.trim();
    while(sentence.length>600){
      const offset=sentence.lastIndexOf(' ',600);
      const n=offset>0?offset:600;
      parts.push(sentence.slice(0,n));sentence=sentence.slice(n).trimStart();
    }
    if(sentence)parts.push(sentence);
  }
  return parts;
}
function directionStatus(plan){
  const title=plan.decision.replaceAll('_',' ');
  $('decision').textContent=title;
  $('executionInfo').textContent=['draw','animate','update','transition','new_board','summarize'].includes(plan.decision)?'Preparing visual…':'';
  $('directionInfo').textContent=[plan.topic,plan.intent,plan.cue,views[plan.view]].filter(Boolean).join(' · ');
}
function resetCamera(){
  $('stage').setAttribute('viewBox','0 0 1000 600');
  $('board').style.overflow='hidden';
  const c=$('board').querySelector('canvas');
  if(c)c.style.transform='';
}
function focusObject(plan){
  if(plan.decision==='zoom_out'){resetCamera();return;}
  const i=currentItems().get(plan.focus);
  if(!i)return;
  if(plan.decision==='stop'){
    if(mode==='story'){
      i.flight?.cancel();clearTimeout(i.timer);i.speed=0;i.anim='still';motion(i,'still');
    }else board.freeze(i.id);
    return;
  }
  if(mode!=='story'){board.focus(i.id,plan.decision);return;}
  if(plan.decision==='zoom_in'){
    const w=clamp(i.s*3.2,400,1000,600),h=w*.6;
    const x=clamp(i.x+i.s/2-w/2,0,1000-w,0),y=clamp(i.y+i.s/2-h/2,0,600-h,0);
    $('stage').setAttribute('viewBox',[x,y,w,h].join(' '));
  }else if(plan.decision==='highlight'){
    i.g.animate([{filter:'none'},{filter:'drop-shadow(0 0 10px #e8a023)'},{filter:'none'}],{duration:1600});
  }
}
function drawSurface(i){
  // Surface geometry is separate from the bounding boxes used for icon placement.
  i.s=0;i.x=0;i.y=480;i.anim='still';i.g.replaceChildren();
  i.g.style.transform='none';i.g.append(el('rect',{x:0,y:480,width:1000,height:120,fill:'#e8edf1'}),
    el('path',{d:'M0 480H1000',stroke:'#60778a','stroke-width':3}));
  const marks=el('g');i.marks=marks;
  for(let x=0;x<=1100;x+=50)marks.append(el('path',{d:'M'+x+' 483v12',stroke:'#98acb9','stroke-width':2}));
  i.g.append(marks);$('things').prepend(i.g);
}
function coast(i,speed){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  i.speed=clamp(speed,-350,350,i.speed||125);
  i.anim='still';motion(i,'still');
  i.g.style.transition='none';
  if(!motionFrame)motionFrame=requestAnimationFrame(advanceScene);
}
let motionFrame=0,lastFrame=0,trackingOffset=0;
function advanceScene(now){
  const dt=lastFrame?Math.min(.06,(now-lastFrame)/1000):0;
  lastFrame=now;motionFrame=0;
  const moving=[...items.values()].filter(i=>i.speed);
  if(mode!=='story'||!moving.length){lastFrame=0;return;}
  const lead=moving[0],edge=lead.speed>0?670-lead.s/2:330-lead.s/2;
  const follow=lead.speed>0?lead.x>=edge:lead.x<=edge;
  const pan=follow?lead.speed*dt:0;trackingOffset+=pan;
  for(const i of items.values()){
    if(i.marks){i.marks.setAttribute('transform','translate('+(-((trackingOffset%50+50)%50))+' 0)');continue;}
    if(!pan&&!i.speed)continue;
    if(pan&&!i.speed&&((pan>0&&i.x < -i.s)||(pan<0&&i.x>1000)))continue;
    i.x+=dt*(i.speed||0)-pan;i.g.style.transition='none';place(i);
    if(i.speed&&/ball|wheel|marble|tire/.test(i.draw)){
      i.angle=(i.angle||0)+dt*i.speed*360/(Math.PI*i.s);
      i.move.style.transformOrigin='center';i.move.style.rotate=i.angle+'deg';
    }
  }
  motionFrame=requestAnimationFrame(advanceScene);
}
