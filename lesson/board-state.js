function card(text){const li=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span');b.textContent='heard';s.textContent=text;li.append(b,s);$('queue').prepend(li);return{text,set:t=>b.textContent=t};}
function clearCanvas(){$('sunPreview').classList.remove('active');resetConcept();resetCamera();trackingOffset=0;if(mode!=='story'){board.clear();return;}for(const n of notes.values())n.remove();notes.clear();for(const id of [...items.keys()])apply({op:'remove',id});arrows.clear();drawArrows();scene='';$('back').replaceChildren();$('stage').classList.remove('night','space');$('nib').setAttribute('visibility','hidden');}
const board=teachingBoard($('board'),$('pause'));
const views={story:'Illustration',explain:'Simulation',graph:'Concept graph',comparison:'Comparison',math:'Mathematics'};
const storageKey='livepen.teaching.v1',undoStack=[];
let mode='explain';
const currentItems=()=>mode!=='story'?board.nodes:items;
let memory={summary:'',recent:[],entities:[]};
function canvasNow(){
  if(mode!=='story')return [...board.nodes.values()];
  return [
    ...scene?[{op:'scene',name:scene,lesson:concept}]:[],
    ...[...items].map(([id,{draw,label,x,y,s,anim,left,drop,seated,speed,sketch,state,parts,filled,fraction,numerator,denominator}])=>({op:'add',id,draw,sketch,state,label,x,y,s,anim,left,drop,seated,speed,parts,filled,fraction,numerator,denominator})),
    ...[...arrows].map(([id,{route,...a}])=>({op:'arrow',id,...a})),
    ...[...notes].map(([id,n])=>({op:id==='title'?'title':'note',id,text:n.textContent,x:+n.getAttribute('x'),y:+n.getAttribute('y')}))
  ];
}
function snapshot(){return JSON.stringify({...currentPage(),memory,pages,pageIndex});}
function updateReplay(){
  $('allBoards').disabled=!canvasNow().length&&pages.length===1;
  $('replay').hidden=mode!=='story'||![...items.values()].some(i=>i.drop);
}
$('replay').onclick=()=>{for(const i of items.values())if(i.drop)playDrop(i);};
function displayMemory(){
  updateReplay();showStyle();boardMenu();
  $('memory').textContent=[memory.summary,...memory.entities.map(e=>[e.name||e.label||e.draw,e.facts].filter(Boolean).join(' — ')),
    ...memory.recent].filter(Boolean).join('\n')||'No memory yet';
}
function save(){
  displayMemory();
  if(scripted.active)return;
  try{localStorage.setItem(storageKey,snapshot());$('saved').textContent='Saved on this browser';}
  catch{$('saved').textContent='Could not save on this browser';}
}
function restore(raw){
  const {style,memory:m,canvas,pages:saved=[null],pageIndex:index=0,title=''}=JSON.parse(raw);
  if(!Array.isArray(saved)||!Number.isInteger(index)||saved[index]!==null||
    !saved.every((p,i)=>i===index||(p&&Object.hasOwn(views,p.style)&&Array.isArray(p.canvas))))throw Error('Invalid boards');
  if(!Object.hasOwn(views,style)||typeof m.summary!=='string'||!Array.isArray(m.recent)||
    !m.recent.every(t=>typeof t==='string')||!Array.isArray(m.entities)||
    !m.entities.every(e=>typeof e.id==='string'&&typeof e.draw==='string')||
    !Array.isArray(canvas)||!canvas.every(o=>['scene','add','arrow','note','title'].includes(o.op)))throw Error('Invalid story');
  clearCanvas();pages=saved;pageIndex=index;boardTitle=title;mode=style;memory=m;showStyle();
  for(const op of canvas)apply(op,true);
  if(mode==='story')layoutStoryLinks();
  displayMemory();
}
function remember(said,ops){
  memory.recent.push(said);
  memory.recent=memory.recent.slice(-12);
  for(const op of ops){
    if(op.op==='summary'){memory.summary=op.text;memory.recent=memory.recent.slice(-3);continue;}
    if(!['add','remember'].includes(op.op))continue;
    const i=currentItems().get(op.id),prev=memory.entities.find(e=>e.id===op.id);
    if((!i&&!prev)||i?.op==='arrow')continue;
    const entry={...prev,id:op.id};
    if(i)Object.assign(entry,{draw:i.draw,label:i.label});
    if(op.op==='remember'){
      if(op.name)entry.name=op.name;
      if(op.facts)entry.facts=op.facts;
    }
    memory.entities=memory.entities.filter(e=>e!==prev).concat(entry).slice(-40);
  }
}
function checkpoint(raw){undoStack.push(raw);if(undoStack.length>20)undoStack.shift();save();}
