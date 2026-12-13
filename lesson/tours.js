// Local rendering for subjects recognized in the live transcript.
const planets=['sun','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'];
function starField(){
  $('back').replaceChildren(...Array.from({length:190},(_,i)=>el('circle',{
    cx:i*397%1000,cy:i*i*31%600,r:.6+i%3*.45,fill:'#b0ccff',opacity:.55
  })));
  const note=el('text',{x:500,y:580,'text-anchor':'middle','font-size':18});
  note.textContent='Sizes and distances are not to scale';
  $('back').append(note);
}
function paintPlanet(item){
  const i=planets.indexOf(item.draw);
  if(scene!=='space'||i<0)return false;
  const r=[74,13,23,25,18,56,43,31,30][i];
  const color=['#ffb637','#b1a59b','#efb86c','#4aa3ff','#e56b46','#eac095','#e9c981','#70dbdd','#5581ef'][i];
  const detail=[
    '', '<circle cx="-4" cy="-4" r="4" fill="#817770"/>',
    '<path d="M-25 -9Q0 6 25 0M-25 3Q0 16 25 12" stroke="#ffda98" stroke-width="6" fill="none"/>',
    '<path fill="#81cf89" d="M-25 -12L-8 -21L-2 -10L-12 0L-6 7L-10 21L-18 7ZM5 -22L24 -15L21 5L10 14L3 1L12 -6Z"/>',
    '<path d="M-15 0L0 -6L11 5L-4 9Z" fill="#ae4935"/>',
    '<path d="M-60 -30H60M-60 -6H60M-60 17H60M-60 38H60" stroke="#bd7756" stroke-width="11"/><ellipse cx="22" cy="17" rx="14" ry="8" fill="#a74431"/>',
    '<path d="M-45 -15H45M-45 3H45" stroke="#cfac6d" stroke-width="7"/>',
    '<path d="M-10 -35L5 35" stroke="#adf0ec" stroke-width="8"/>',
    '<path d="M-32 -6Q0 9 32 0" fill="none" stroke="#325fc9" stroke-width="8"/>'
  ][i];
  const ring='<ellipse rx="69" ry="15" transform="rotate(-19)" fill="none" stroke="#fbe7b2" stroke-width="7"/>';
  const radius=[34,14,21,22,17,33,25,23,22][i];
  const g=el('g',{transform:`translate(36 36) scale(${radius/r})`});
  g.innerHTML=`<defs><clipPath id="disc${i}"><circle r="${r}"/></clipPath></defs>
    ${i===6?ring:''}<circle r="${r}" fill="${color}"/>
    <g clip-path="url(#disc${i})">${detail}
    <circle cx="${-r*.32}" cy="${-r*.18}" r="${r*1.27}" fill="none" stroke="#0a1736" stroke-opacity=".23" stroke-width="${r*.65}"/></g>
    ${i===6?'<path d="M-69 0A69 15 0 0 0 69 0" transform="rotate(-19)" fill="none" stroke="#fbe7b2" stroke-width="7"/>':''}
    `;
  item.boil.append(g);
  return true;
}

const chainSubjects=['sun','grass','plant','grasshopper','rabbit','mouse','frog','snake','fox','hawk','eagle','owl'];
const subjectPattern=new RegExp('\\b(sunlight|sunshine|grass hopper|bunny|mice|'+[...planets,...chainSubjects].join('|')+ ')s?\\b','gi');
// Unmatched descriptive fragments should not enter the free-drawing model.
// Commands and explicit topic changes still go through the normal director.
function holdSolarScene(said){
  if(boardTitle!=='Solar system'||mode!=='story')return false;
  return !/^(?:please |can you |could you )?(?:draw|show|illustrate|create|generate|zoom|focus|remove|delete|erase|compare|switch|change topic|new lesson|let['’]s (?:move|switch|talk|learn|explore))\b/i.test(said);
}
// Each annotation requires its own spoken phrase. Keep incomplete phrases
// across recognition boundaries, without adding them to the drawing yet.
const solarFacts=[
  ['rocky',/\brocky planets\b/],
  ['gas',/\bgas giants\b/],
  ['ice',/\bice giants\b/],
  ['earthYear',/\b(?:365|three hundred (?:and )?sixty five) days\b/],
  ['neptuneYear',/\b(?:165|one hundred (?:and )?sixty five) (?:earth )?years\b/],
  ['earthDay',/\b(?:24|twenty four) hours\b/]
];
function hearSolarFacts(c,words){
  const phrase=((c.fragment||'')+' '+words).toLowerCase().replace(/[-,]/g,' ').replace(/\s+/g,' ').trim();
  const facts=c.facts??={};
  for(const [key,pattern] of solarFacts){
    if(!pattern.test(phrase))continue;
    facts[key]=true;
    if(key==='earthYear'||key==='neptuneYear')c.phase='orbit';
  }
  c.fragment=phrase.match(/\b(?:rocky|gas|ice|365|165(?: earth)?|24|twenty(?: four)?|(?:one|three) hundred(?: and)?(?: sixty(?: five)?)?(?: earth)?)$/)?.[0]||'';
}
let previewKey='';
// Show a provisional Sun while the recognizer is still revising the sentence.
// Only final transcripts enter the board, history and undo stack.
function previewSolarSpeech(words){
  const preview=$('sunPreview');
  const solar=boardTitle==='Solar system'||/\bsolar[ -]+system\b/i.test(words);
  const show=solar&&['auto','story'].includes($('style').value)&&
    !canvasNow().length&&/\b(?:sun|son)\b/i.test(words)&&
    !/\b(?:not|don't|remove|delete|erase)\b/i.test(words);
  preview.classList.toggle('active',show);
  if(!concept.active||boardTitle!=='Solar system'||scene!=='space')return;
  const draft={...concept,facts:{...concept.facts}};
  hearSolarFacts(draft,words);
  const key=solarFacts.filter(([k])=>draft.facts[k]&&!concept.facts?.[k]).map(([k])=>k).join(',');
  if(key!==previewKey){
    renderConcept(key?draft:concept);
    previewKey=key;
  }
}
function liveIllustration(said){
  let text=said.toLowerCase();
  if(liveWater(text))return true;
  if(boardTitle==='Food chain'||/grass|food chain/.test(text))text=text.replace(/\bplants?\b/g,'grass');
  const solarIntro=/\bsolar[ -]+system\b/.test(text);
  if(boardTitle==='Solar system'||solarIntro||/\bcent(?:er|re)\b/.test(text))text=text.replace(/\bson\b/g,'sun');
  if(/\b(zoom|remove|delete|erase|compare|why|what|don't|doesn't|not|instead|move to the left)\b|\?/.test(text))return false;
  const hits=[...text.matchAll(subjectPattern)].map(m=>({
    name:({sunlight:'sun',sunshine:'sun','grass hopper':'grasshopper',bunny:'rabbit',mice:'mouse'})[m[1]]||m[1],
    start:m.index,end:m.index+m[0].length
  }));
  const names=[...new Set(hits.map(h=>h.name))];
  const solar=solarIntro||(/\bcent(?:er|re)\b/.test(text)&&names.includes('sun')&&!boardTitle)||names.some(n=>planets.includes(n)&&n!=='sun');
  const food=/\bfood (chain|web)s?\b/.test(text)||names.includes('grasshopper')||
    (names.length>1&&/\b(eats?|eaten|feeds?|sunlight|energy)\b/.test(text));
  const firstSun=names.length===1&&names[0]==='sun'&&!canvasNow().length&&!boardTitle;
  const continueSun=boardTitle==='Sun'&&names.some(n=>n==='grass'||n==='plant');
  const title=solar?'Solar system':food||continueSun?'Food chain':firstSun?'Sun':boardTitle;
  if(title==='Sun'&&names.length===1&&names[0]==='sun'){
    freshBoard('story','Sun');
    apply({op:'add',id:'sun',draw:'sun',s:200,x:400,y:180,anim:'still',label:'Sun'});
    return true;
  }
  if(!['Solar system','Food chain'].includes(title))return false;
  const space=title==='Solar system',order=space?planets:chainSubjects;
  if(names.some(n=>!order.includes(n)))return false;
  const cue=space?/moon|satellite|asteroid|orbit|gravity|gravitational|rocky planet|giant|rotat|spin|tilted|on its side|axis|day and night|speeds|revolve|closer to|years|rings/:/energy|ecosystem|producer|consumer|photosynth|predator|decompos|bacteria|fungi|nutrient|soil|population|organism|remains|continuing the cycle/;
  const factCue=space&&(concept.fragment||solarFacts.some(([,pattern])=>pattern.test(text.replace(/-/g,' ')))||/\b(?:gas|ice|rocky|165|365|24|hundred|sixty five)$/.test(text));
  if(!factCue&&!names.length&&!solarIntro&&!cue.test(text)&&!/solar system|food (chain|web)|^now[,. ]*$/.test(text))return false;
  if(!names.length&&/\b(draw|show|complete|whole)\b/.test(text))return false;
  if(boardTitle==='Sun'&&mode==='story'&&items.size===1&&items.has('sun')){
    boardTitle=title;
    if(space){apply({op:'remove',id:'sun'});if(!names.includes('sun'))names.unshift('sun');}
  }
  if(title!==boardTitle||mode!=='story')freshBoard('story',title);
  const changing=!names.length&&items.size&&cue.test(text);
  directionStatus({decision:names.length?'draw':changing?'animate':'listen',topic:title,view:'story',intent:names.join(', ')||(changing?said:space?'Listening for the Sun or a planet':'Waiting for subjects')});
  $('executionInfo').textContent='';
  if(!names.length&&!items.size)return true;
  apply({op:'scene',name:space?'space':'meadow'});
  const known=[...items.keys()];
  const ids=[...new Set([...known,...names])].filter(id=>order.includes(id)).sort((a,b)=>order.indexOf(a)-order.indexOf(b));
  const gap=1000/ids.length;
  for(const [j,id] of ids.entries()){
    const s=Math.min(210,gap*(space?.75:.63));
    const x=gap*(j+.5)-s/2,y=(space?270:235)-s/2;
    if(!items.has(id)){
      apply({op:'add',id,draw:id,label:id[0].toUpperCase()+id.slice(1),anim:'still',s,x,y},true);
      const node=items.get(id);
      node.g.classList.add('liveReveal');
      node.g.style.animationDelay=Math.max(0,names.indexOf(id))*.32+'s';
    }
    const node=items.get(id);
    node.x=x;node.y=y;node.s=s;place(node);
    const label=node.g.querySelector('text');
    if(label)label.remove();
  }
  if(!space&&!/population|fewer|struggle|decompos|nutrient|die|may be consumed/.test(text)){
    function link(from,to){
      if(from&&to&&from!==to)apply({op:'arrow',id:from+'-'+to,from,to});
    }
    for(let i=1;i<hits.length;i++){
      const a=hits[i-1],b=hits[i],between=text.slice(a.end,b.start);
      if(a.name==='sun'||b.name==='sun')continue;
      if(/\b(eats?|eating|ate|feeds? on|consumes?|catches|hunts?)\b/.test(between))link(b.name,a.name);
      else if(/\b(eaten|consumed|caught|feeds?|energy|passes|to|food for)\b/.test(between))link(a.name,b.name);
    }
    if(names.length===1&&/\b(eats?|feeds? on|eaten by)\b/.test(text)){
      const previous=known.filter(n=>n!==names[0]).at(-1);
      if(/^(it|this|that) (eats|feeds on)/.test(text)||/eaten by (it|this|that)/.test(text))link(names[0],previous);
      else link(previous,names[0]);
    }
    if(/sunlight|sunshine|photosynth|energy|shines|helps/.test(text)){
      for(const plant of ['grass','plant'])if(items.has('sun')&&items.has(plant)&&
        (names.includes(plant)||names.includes('sun')))link('sun',plant);
    }
  }
  drawArrows();
  updateConcept(text,space,names);
  renderConcept();
  return true;
}

// Store the concepts already spoken with the board so undo and revisits restore motion.
let concept={};
function resetConcept(){
  concept={};previewKey='';
  $('concept').replaceChildren();
  $('things').style.visibility='';
  $('stage').unpauseAnimations();
}
function updateConcept(t,space,names){
  const c=concept;
  c.active=true;
  c.focus=names.at(-1)||(space?c.focus:'');
  if(space){
    if(/moon|natural satellite/.test(t))c.moon=true;
    if(c.focus==='uranus'&&/side|rotat|tilt|axis/.test(t))c.tilt=true;
    if(/asteroid/.test(t))c.belt=true;
    hearSolarFacts(c,t);
    if(/orbit|revolve|gravitational/.test(t)&&items.has('sun')&&!/moon|satellite/.test(t)){
      if(items.size===1)c.gravity=true;
      else if(/planets|speed|closer|365|165|earth years/.test(t))c.phase='orbit';
    }
    if(/different speeds|faster|closer to/.test(t))c.speed=true;
    if(/faster/.test(t)&&/closer|inner|nearer/.test(t))c.innerFaster=true;
    // A microphone final can end between the planet name and its description.
    // Keep an explicit Earth subject for one continuation, never infer it from
    // Earth being on the board or the phrase "Earth years".
    const earthSubject=/\bearth(?:['’]s)?\s+(?:(?:also|itself|is|slowly)\s+)*(?:rotat\w*|spin\w*|turns? on|has day and night)\b/.test(t);
    const continued=c.earthPending&&/^(?:it |which |also |is )*(?:rotat\w*|spin\w*|turns? on)\b/.test(t);
    c.earthPending=/\bearth[,. ]*$/.test(t)&&!/(?:orbit|years|days|moon|planets)/.test(t);
    const daylight=/\bday and night\b/.test(t);
    const earthDay=daylight&&(/\b(?:on|of) earth\b/.test(t)||c.phase==='spin'||c.earthPending);
    if(items.has('earth')&&(earthSubject||continued||earthDay)&&
       !/on (?:its |the )?side|around (?:the )?sun|earth years|\bmoon\b/.test(t)){
      c.phase='spin';
      if(daylight)c.night=true;
    }else if(c.phase==='spin'&&names.some(id=>id!=='earth'&&id!=='sun')){
      c.phase='lineup';
    }
    return;
  }
  c.roles??={};
  for(const [phrase,id] of [['producer','grass'],['primary consumer','grasshopper'],['secondary consumer','frog'],['tertiary consumer','snake'],['top predator','eagle']]){
    if(t.includes(phrase)&&items.has(id))c.roles[id]=phrase;
  }
  if(/photosynth/.test(t))c.phase='light';
  if(/eat|feeds on|hunts/.test(t)&&!c.population)c.phase='feeding';
  if(/energy (moves|flows)|energy is transferred|small portion|each stage/.test(t))c.phase='energy';
  if(/small portion|each stage|less energy/.test(t))c.loss=true;
  if(/decompos|bacteria|fungi|nutrient|soil|remains/.test(t))c.phase='soil';
  if(/new grass|help.*grow|continuing the cycle/.test(t))c.grow=true;
  if(/population|fewer frogs|struggle|grass may be consumed|depend on one another/.test(t)){
    c.phase='change';
    const p=c.population??={};
    if(/frog.*decreas|fewer frogs/.test(t))p.frog='Fewer frogs';
    if(/grass ?hopper.*increas/.test(t))p.grasshopper='May increase';
    if(/more grass|grass.*consumed/.test(t))p.grass='More eaten';
    if(/snake.*struggle|enough food/.test(t))p.snake='Less prey';
    if(/depend|entire ecosystem/.test(t))c.summary=true;
  }
}

function renderConcept(c=concept){
  if(c.route){if(scene==='map')drawRouteMap(c.route);return;}
  if(c.water&&scene==='watercycle')return drawWater(c.water);
  const facts=c.facts||{};
  const layer=$('concept'),space=scene==='space';
  layer.replaceChildren();
  const ids=[...items.keys()].filter(id=>(space?planets:chainSubjects).includes(id));
  const center=id=>{const n=items.get(id);return n.x+n.s/2;};
  const add=(tag,attrs,parent=layer)=>{const n=el(tag,attrs);parent.append(n);return n;};
  function caption(x,y,value,cls=''){
    const n=add('text',{x,y,class:cls});n.textContent=value;return n;
  }
  const motionOK=!matchMedia('(prefers-reduced-motion:reduce)').matches;
  function animate(n,attrs,tag='animate'){
    if(motionOK)add(tag,{repeatCount:'indefinite',...attrs},n);
  }
  function dot(path,color,r,dur,delay=0){
    const n=add('circle',{r,fill:color});
    if(motionOK)animate(n,{path,dur:dur+'s',begin:-delay+'s'},'animateMotion');
    else n.remove();
  }
  const line=(d,stroke,width=2)=>add('path',{d,stroke,fill:'none','stroke-width':width,'stroke-linecap':'round'});
  const special=space&&['orbit','spin'].includes(c.phase);
  $('things').style.visibility=special?'hidden':'';
  for(const id of ids){
    const n=items.get(id);
    n.g.querySelector('text')?.remove();
    if(special)continue;
    const x=center(id);
    const y=n.y+n.s+29;
    caption(x,y,n.label);
    if(c.focus===id){
      const halo=add('ellipse',{cx:x,cy:n.y+n.s/2,rx:n.s*.55,ry:n.s*.55,fill:'none',stroke:space?'#ffda82':'#40986d','stroke-width':2});
      animate(halo,{attributeName:'opacity',values:'.25;1;.25',dur:'2s'});
    }
    if(c.roles?.[id])caption(x,y+24,c.roles[id],'small');
  }
  if(!space){
    const headings={light:'Photosynthesis',feeding:'Who eats whom?',energy:'Energy moves through the food chain',soil:'Decomposers recycle nutrients',change:c.summary?'One change affects the whole ecosystem':'What if there are fewer frogs?'};
    if(headings[c.phase])caption(500,62,headings[c.phase],'heading');
    for(const a of arrows.values()){
      const f=items.get(a.from),to=items.get(a.to);
      if(!f||!to)continue;
      const x=f.x+f.s,y=to.x;
      dot(`M${x} 235 Q${(x+y)/2} 195 ${y} 235`,'#f49b20',5,1.8);
    }
    if(c.phase==='energy'&&c.loss){
      caption(500,410,'Less energy reaches each successive consumer');
      ids.filter(id=>id!=='sun').sort((a,b)=>center(a)-center(b)).forEach((id,j)=>{
        const h=78*.58**j;
        const bar=add('rect',{x:center(id)-39,y:509-h,width:78,height:h,rx:4,fill:'#19836d'});
        animate(bar,{attributeName:'opacity',values:'.45;1;.45',dur:'3s',begin:j*.4+'s'});
      });
    }
    if(c.phase==='soil'){
      add('rect',{x:95,y:437,width:810,height:108,rx:32,fill:'#e8d4b8'});
      caption(203,500,'Dead organisms');
      for(let j=0;j<5;j++){
        const b=add('rect',{x:387+j*13,y:461+j%2*17,width:10,height:18,rx:5,fill:'#29816c'});
        animate(b,{attributeName:'y',values:[462+j%2*16,453+j%2*16,462+j%2*16].join(';'),dur:1+j*.2+'s'});
      }
      add('path',{d:'M481 497V474H463Q483 431 506 474H491V497Z',fill:'#d97042',stroke:'#783925','stroke-width':2});
      caption(446,525,'Bacteria & fungi');
      caption(663,500,'Soil nutrients');
      for(const x of [295,521,...c.grow?[740]:[]]){
        line(`M${x} 488h55m-9 -7l9 7 -9 7`,'#815634',3);
        dot(`M${x} 488h52`,'#fff7b2',5,1.6);
      }
      if(c.grow){
        const plant=add('path',{d:'M842 504V470Q814 470 813 448Q842 448 842 470Q845 447 873 448Q870 470 842 470',fill:'#54a35a',stroke:'#23613d','stroke-width':3});
        animate(plant,{attributeName:'opacity',values:'.4;1;1;.4',dur:'4s'});
        caption(842,527,'Growth');
      }
    }
    if(c.phase==='change'){
      for(const [id,value] of Object.entries(c.population)){
        if(!items.has(id))continue;
        const x=center(id),up=id==='grasshopper',color=up?'#208363':'#b95331';
        const arrow=line(up?`M${x} 158v-48m-13 13l13 -13 13 13`:`M${x} 110v48m-13 -13l13 13 13 -13`,color,6);
        animate(arrow,{type:'translate',attributeName:'transform',values:'0 -6;0 6;0 -6',dur:'1.6s'},'animateTransform');
        caption(x,397,value);
      }
    }
    return;
  }
  if(c.phase==='spin'){
    caption(500,60,c.night?'Earth’s rotation creates day and night':'Earth spins on its axis','heading');
    add('circle',{cx:103,cy:290,r:63,fill:'#ffbf42'});
    for(const y of [239,290,341]){
      line(`M187 ${y}H324l-10 -7m10 7 -10 7`,'#fdda82');
      dot(`M187 ${y}H324`,'#fff6bb',5,1.8);
    }
    caption(254,390,'Sunlight');
    const globe=add('g',{transform:'translate(520 290)'});
    const clip=add('clipPath',{id:'earthDisc'},globe);
    add('circle',{r:152},clip);
    add('circle',{r:152,fill:'#368ef2'},globe);
    const surface=add('g',{'clip-path':'url(#earthDisc)'},globe);
    const land=add('g',{},surface);
    for(const dx of [-360,0,360]){
      add('path',{transform:`translate(${dx} 0)`,d:'M-165 -92L-99 -127 -56 -86 -90 -30 -54 12 -90 113 -116 30 -110 -21Z M-18 -62L44 -128 165 -80 126 -15 67 -43 34 66 8 81 -25 -5 7 -35Z M98 50L143 36 157 81 110 89Z',fill:'#81d6a1'},land);
    }
    animate(land,{attributeName:'transform',type:'translate',from:'-180 0',to:'180 0',dur:'9s'},'animateTransform');
    if(c.night){
      add('path',{d:'M0 -152A152 152 0 0 1 0 152Z',fill:'#030c27',opacity:.8},globe);
      caption(438,485,'Day');caption(600,485,'Night');
    }
    line('M520 110V470','#d1ecff').setAttribute('stroke-dasharray','6 6');
    if(facts.earthDay){caption(760,285,'One rotation');caption(760,319,'≈ 24 hours');}
    return;
  }
  if(c.phase==='orbit'){
    caption(500,43,facts.earthYear||facts.neptuneYear?'How long is a year?':'Planets orbit the Sun','heading');
    const cx=365,cy=303;
    add('circle',{cx,cy,r:27,fill:'#ffbb38'});
    const colors=['','#cbbfb4','#edba72','#4ba6ff','#f57750','#e7b384','#f1d395','#81e4df','#658aff'];
    for(let i=1;i<planets.length;i++){
      const id=planets[i];
      if(!items.has(id))continue;
      const period=id==='earth'&&facts.earthYear?'≈ 365 days':
        id==='neptune'&&facts.neptuneYear?'≈ 165 Earth years':'';
      const r=24+i*28;
      add('circle',{cx,cy,r,fill:'none',stroke:period?colors[i]:'#42567a','stroke-width':1.4});
      const g=add('g',{transform:`translate(${cx} ${cy}) rotate(${i*137})`});
      const orbit=add('g',{},g);
      animate(orbit,{attributeName:'transform',type:'rotate',from:'0',to:'-360',dur:(4+i*(c.speed?4:2))+'s'},'animateTransform');
      add('circle',{cx:r,r:[0,5,7,8,6,12,10,8,8][i],fill:colors[i]},orbit);
      if(i===6)add('ellipse',{cx:r,rx:15,ry:4,stroke:'#ffe5ac',fill:'none'},orbit);
      if(i===3&&c.moon){
        const satellite=add('circle',{cx:r+12,r:2.5,fill:'#fff'},orbit);
        animate(satellite,{attributeName:'transform',type:'rotate',from:`0 ${r} 0`,to:`-360 ${r} 0`,dur:'2s'},'animateTransform');
      }
      const y=114+i*43;
      add('circle',{cx:685,cy:y-6,r:7,fill:colors[i]});
      caption(747,y,items.get(id).label);
      if(period)caption(889,y,period);
    }
    if(c.speed)caption(798,92,c.innerFaster?'Inner planets orbit faster':'Different orbital speeds');
    caption(781,520,'Orbital speeds are illustrative','small');
    return;
  }
  if(c.gravity&&ids.length===1){
    caption(500,62,'Gravity keeps planets in orbit','heading');
    for(let j=0;j<3;j++){
      const ring=add('ellipse',{cx:500,cy:270,rx:203+j*78,ry:137+j*26,stroke:'#7996bf',fill:'none','stroke-dasharray':'7 8'});
      animate(ring,{attributeName:'stroke-dashoffset',from:0,to:-150,dur:'6s'});
    }
  }
  if(c.moon&&items.has('earth')){
    const earth=items.get('earth'),x=center('earth'),r=earth.s*.49;
    add('circle',{cx:x,cy:270,r,stroke:'#8392b2',fill:'none'});
    const moon=add('circle',{cx:x+r,cy:270,r:7,fill:'#f0ebdc'});
    animate(moon,{attributeName:'transform',type:'rotate',from:`0 ${x} 270`,to:`-360 ${x} 270`,dur:'6s'},'animateTransform');
    caption(x,251-r,'Moon','small');
  }
  if(c.tilt&&items.has('uranus')&&!facts.ice){
    const x=center('uranus');
    line(`M${x-39} 278l78 -16`,'#a7f6ff').setAttribute('stroke-dasharray','5 4');
    caption(x,385,'Tilted axis','small');
  }
  if(c.belt&&items.has('mars')&&items.has('jupiter')){
    const x=(center('mars')+center('jupiter'))/2;
    for(let j=0;j<40;j++)add('circle',{cx:x+(j*13%21)-10,cy:155+j*5,r:1+j%3,fill:'#baaa96'});
    caption(x,134,'Asteroid belt','small');
  }
  if(facts.rocky||facts.gas||facts.ice){
    for(const [key,first,last,title,color] of [['rocky','mercury','mars','Rocky planets','#f28961'],['gas','jupiter','saturn','Gas giants','#efc57b'],['ice','uranus','neptune','Ice giants','#70dbe7']]){
      if(!facts[key]||!items.has(first)||!items.has(last))continue;
      const x=center(first),end=center(last);
      line(`M${x-39} 395v11H${end+39}v-11`,color,4);
      caption((x+end)/2,443,title);
    }
  }
}

// Water cycle. A visual event and the vocabulary naming it are independent.
const waterTopic=/\b(?:water|hydrologic(?:al)?) cycle\b/;
const waterCues={
  landscape:/landscape|mountains?|trees?|rivers?|ocean|\bsea\b/,
  ocean:/ocean|\bsea\b/, mountains:/mountains?/, trees:/\btrees?\b|\bplants?\b/, river:/\brivers?\b/,
  sun:/\b(?:sun|son|sunlight)\b/, heat:/heats?|warm[s]? the water/,
  vapor:/evapora|water vapou?r|rise into the atmosphere/,
  evaporation:/evaporation/, droplets:/droplets?|cools? down|condens/,
  clouds:/\bclouds?\b/, condensation:/condensation/,
  rain:/\brain(?:fall|water)?\b/, precipitation:/precipitation/, snow:/\bsnow(?:fall)?\b/,
  flow:/flows? down|run[ -]?off|returning to the ocean/,
  runoff:/run[ -]?off/, seep:/seeps?|soaks?|infiltrat/, groundwater:/ground ?water/,
  infiltration:/infiltration/, roots:/roots?|absorb water/, leaves:/leaves|transpir/,
  transpiration:/transpiration/, repeat:/cycle repeats|heats? it again|water returns to the ocean/,
  warm:/temperature (?:increases|rises)|warmer|more water can evaporate/,
  moisture:/moisture/, solid:/\bsolid\b/, gas:/\bgaseous\b|\bgas\b/
};
function waterState(previous,text){
  const w={...previous};
  for(const [key,pattern] of Object.entries(waterCues)){
    if(pattern.test(text))w[key]=true;
  }
  if(/\bliquid\b/.test(text)&&(/between|states|solid|changing/.test(text)||w.repeat))w.liquid=true;
  if(/water vapou?r/.test(text)&&/plants|leaves|roots/.test(text)&&!previous.vapor)delete w.vapor;
  return w;
}
function liveWater(text){
  const start=waterTopic.test(text);
  if(!start&&(boardTitle!=='Water cycle'||mode!=='story'||
      /food chain|food web|solar system|\b(?:mercury|venus|mars|jupiter|saturn|neptune|uranus)\b|^(?:draw|show|compare|zoom|switch|create|remove|erase)\b/.test(text)))return false;
  if(boardTitle!=='Water cycle'||mode!=='story')freshBoard('story','Water cycle');
  const previous=concept.water||{};
  const water=waterState(previous,text);
  const added=Object.keys(water).filter(k=>!previous[k]);
  directionStatus({decision:added.length?'draw':'listen',topic:'Water cycle',view:'story',
    intent:added.length?added.join(', '):'Following narration'});
  $('executionInfo').textContent='';
  if(!Object.keys(water).length)return true;
  apply({op:'scene',name:'watercycle'});
  concept={active:true,water};
  renderConcept();
  return true;
}
function previewWaterSpeech(words){
  if(boardTitle!=='Water cycle'||mode!=='story')return;
  drawWater(waterState(concept.water||{},words.toLowerCase()));
}

function drawWater(w){
  const layer=$('concept');
  const parts=new Map();
  const part=(name,markup)=>parts.set(name,markup);
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const moving=!matchMedia('(prefers-reduced-motion:reduce)').matches;
  const travel=(path,seconds,offset)=>moving?
    `<animateMotion path="${path}" dur="${seconds}s" begin="-${offset}s" repeatCount="indefinite"/>`:'';
  const label=(x,y,title,color='#17465c')=>{
    const width=title.length*9.5+24;
    return `<g transform="translate(${x} ${y})"><rect x="${-width/2}" y="-18" width="${width}" height="32" rx="16" fill="#fffffa" opacity=".94"/><text y="4" style="fill:${color}">${title}</text></g>`;
  };
  const flow=(d,color,width=4,seconds=2)=>`<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none" stroke-dasharray="7 15">${moving?`<animate attributeName="stroke-dashoffset" from="0" to="-66" dur="${seconds}s" repeatCount="indefinite"/>`:''}</path>`;
  if(Object.keys(w).length)part('sky',`
    <defs>
      <linearGradient id="wcSky" x2="0" y2="1"><stop stop-color="#9ad7f5"/><stop offset=".68" stop-color="#fff5d8"/></linearGradient>
      <linearGradient id="wcSea" x2="0" y2="1"><stop stop-color="#36c8ce"/><stop offset="1" stop-color="#166da4"/></linearGradient>
    </defs>
    <rect width="1000" height="600" fill="url(#wcSky)"/>`);
  if(w.sun)part('sun',`<g transform="translate(102 91)">
    <circle r="75" fill="#fff3ba" opacity=".38"/><circle r="43" fill="#ffca44" stroke="#f59b28" stroke-width="3"/>
    ${many(12,i=>`<path d="M0 -53V-64" transform="rotate(${i*30})" stroke="#f6a526" stroke-width="5" stroke-linecap="round"/>`)}</g>`);
  if(w.sun&&w.heat&&w.ocean)part('heat',many(3,i=>flow(`M${70+i*28} 171l${i*24} 221`,'#eaa131',3,3)));
  if(w.mountains)part('peaks',`
    <path d="M402 392L641 233 730 306 924 187 1000 263V429Z" fill="#8ca7b1"/>
    <path d="M521 401L783 177 1000 374V445Z" fill="#658092"/>
    <path d="M783 177L740 303 630 388 521 401Z" fill="#a2bac0"/>
    <path d="M783 177L820 310 868 351 747 297Z" fill="#7894a4"/>
    ${w.snow?'<path d="M705 244L783 177 861 248 806 229 786 249 756 224Z M855 229L924 187 980 243 934 222 912 236 901 216Z" fill="#f8fdff"/>':''}`);
  if(w.landscape)part('hills',`
    <path d="M241 438Q488 295 696 345Q838 389 1000 294V600H280Z" fill="#82b677"/>
    <path d="M205 468Q437 311 619 381T1000 360V600H211Z" fill="#a6cf74"/>
    <path d="M254 483Q477 418 691 443T1000 402V600H241Z" fill="#b98459"/>
    <path d="M275 508Q463 453 711 480T1000 439V600H260Z" fill="#936249"/>
    ${many(60,i=>`<ellipse cx="${380+i*131%625}" cy="${483+i*37%116}" rx="${3+i%6}" ry="3" fill="#704b38" opacity=".38"/>`)}`);
  if(w.ocean)part('sea',`<path d="M0 413Q70 405 141 413T285 413Q390 458 324 600H0Z" fill="url(#wcSea)"/>
    ${many(17,i=>`<path d="M${i*71%270} ${425+i*29%154}q15 -6 30 0t30 0" fill="none" stroke="#a9f5ee" stroke-width="3" opacity=".75"/>`)}
    <text x="146" y="506" style="fill:white;letter-spacing:3px">Ocean</text>`);
  const river='M775 290Q742 342 667 349C548 361 791 404 610 408Q423 397 294 437';
  if(w.river)part('river',`<path d="M775 289Q747 345 665 354C582 368 805 407 617 417Q425 409 302 454L268 427Q414 392 608 399C761 398 522 354 660 344Q733 340 775 289" fill="#38b9da"/>`);
  if(w.flow&&w.river)part('run',flow(river,'#efffff',5,1.3));
  if(w.trees)part('grove',[[392,386,.71],[542,378,.7],[465,388,1.1],[913,375,.87],[965,361,.62]].map(([x,y,k])=>`
    <g transform="translate(${x} ${y}) scale(${k})">
      <ellipse rx="37" ry="7" fill="#447451" opacity=".32"/>
      <path d="M-5 0L-3 -74H4L6 0" fill="#774831"/>
      <path d="M0 -138Q-79 -39 0 -41Q78 -39 0 -138" fill="#237457"/>
      <path d="M0 -138Q-78 -39 0 -41Z" fill="#43975e"/>
      <path d="M0 -35V-104M0 -56L-21 -77M0 -69L17 -87" fill="none" stroke="#195a43" stroke-width="3"/>
    </g>`).join(''));
  if(w.roots)part('roots',`<path d="M465 387V439L443 475M465 434L499 467M465 421L439 438" stroke="#75412b" stroke-width="4" fill="none"/>`+flow('M443 475L465 439V339','#82efff',3));
  if(w.vapor&&w.ocean)part('vapor',many(w.warm?7:4,i=>{
    const x=171+i*(w.warm?25:47);
    return flow(`M${x} 393C${x+72} 304 ${x-55} 221 ${x+68} 136`,'#238ab6',w.warm?5:3,w.warm?1.2:2.6);
  }));
  if(w.droplets)part('dew',many(w.moisture?46:20,i=>`<circle cx="${327+i*83%231}" cy="${68+i*29%62}" r="${2+i%4}" fill="#379cc8">${travel('M0 0l38 -12',3,i*.36)}</circle>`));
  if(w.leaves&&w.trees)part('leaves',many(3,i=>flow(`M${435+30*i} 256q-21 -53 18 -101`,'#248870',3)));
  if(w.clouds)part('cloud',`<path d="M604 116C544 113 559 54 617 65C622 12 706 10 725 56C756 20 815 35 821 72C891 49 914 122 852 122Z" fill="${w.rain?'#d9e7f2':'#fff'}" stroke="#85afc8" stroke-width="3"/>`);
  if(w.rain)part('rain',many(26,i=>`<path d="M${583+i*37%153} 0l-4 12" stroke="#237bb8" stroke-width="3" stroke-linecap="round" transform="translate(0 ${moving?123:128+i*43%115})">${travel('M0 0l-23 142',1.2,i*.17)}</path>`));
  if(w.snow)part('snow',many(18,i=>`<g transform="translate(${768+i*47%116} ${moving?129:135+i*31%65})"><path d="M-5 0H5M-3 -5L3 5M3 -5L-3 5" stroke="white" stroke-width="2"/>${travel('M0 0q25 20 0 42t0 42',3,i*.47)}</g>`));
  if(w.seep)part('seep',many(4,i=>flow(`M${747+i*42} 414l-8 119`,'#92eaff',4)));
  if(w.groundwater)part('aquifer',`<path d="M1000 522Q689 511 319 555L313 600H1000Z" fill="#358fae"/>`+flow('M970 545Q689 531 330 570','#a8f4ff',4));
  if(w.repeat)part('cycle',flow('M235 391C321 20 551 20 705 133','#206d99',3,3));
  if(w.warm)part('warm',label(257,45,'Temperature ↑','#b84621'));
  if(w.moisture)part('moisture',label(439,44,'More moisture','#086e95'));
  if(w.evaporation)part('evaporation',label(244,276,'Evaporation'));
  if(w.condensation)part('condensation',label(718,85,'Condensation'));
  if(w.precipitation)part('precipitation',label(665,193,'Precipitation'));
  if(w.runoff)part('runoff',label(643,376,'Surface runoff'));
  if(w.infiltration)part('infiltration',label(808,474,'Infiltration'));
  if(w.groundwater)part('groundwater',label(626,565,'Groundwater'));
  if(w.transpiration)part('transpiration',label(449,204,'Transpiration'));
  if(w.liquid)part('liquid',label(146,549,'Liquid'));
  if(w.solid)part('solid',label(913,167,'Solid'));
  if(w.gas)part('gas',label(257,208,'Gas'));

  // Keep existing motion running while the next phrase adds a layer.
  const existing=new Map([...layer.children].map(n=>[n.dataset.wc,n]));
  let previous=null;
  for(const [key,svg] of parts){
    let node=existing.get(key);
    if(!node){
      node=el('g',{'data-wc':key,class:'liveReveal'});
      layer.insertBefore(node,previous?previous.nextSibling:layer.firstChild);
    }
    if(node.waterMarkup!==svg){node.innerHTML=svg;node.waterMarkup=svg;}
    existing.delete(key);
    previous=node;
  }
  for(const node of existing.values())node.remove();
}
