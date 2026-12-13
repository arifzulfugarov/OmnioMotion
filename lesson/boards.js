// The active board lives in the renderer. Other boards are plain drawing commands.
// All boards share lesson memory, including when a teacher revisits an earlier one.
let pages=[null],pageIndex=0,boardTitle='';
function pageName(canvas,title){
  if(title)return title;
  const labels=canvas.filter(n=>n.op==='add').map(n=>n.label||n.draw).filter(Boolean);
  return labels.slice(0,3).join(' · ').slice(0,48)||'New board';
}
function currentPage(){
  return {style:mode,canvas:canvasNow(),title:boardTitle};
}
function catalogue(){
  return pages.map((p,i)=>{
    const {style,canvas,title}=p||currentPage();
    return {number:i+1,active:i===pageIndex,view:style,title:pageName(canvas,title),
      subjects:canvas.filter(n=>n.op==='add').slice(0,6).map(n=>String(n.label||n.draw).slice(0,28))};
  });
}
function boardMenu(){
  const menu=$('boards');
  menu.replaceChildren(...catalogue().map(p=>new Option(p.number+' · '+p.title,p.number-1)));
  menu.value=String(pageIndex);
  $('prevBoard').disabled=pageIndex===0;
  $('nextBoard').disabled=pageIndex===pages.length-1;
}
function changePage(index,style=mode,title=''){
  if(index===pageIndex||index<0||index>pages.length)return;
  const dest=pages[index];
  pages[pageIndex]=structuredClone(currentPage());
  clearCanvas();pageIndex=index;pages[index]=null;
  mode=dest?.style||style;boardTitle=dest?.title||title;
  showStyle();
  if(dest)for(const op of dest.canvas)apply(op,true);
  if(mode==='story')layoutStoryLinks();
  boardMenu();
}
function freshBoard(style,title=''){
  if(canvasNow().length)changePage(pages.length,style,title);
  else{mode=style;boardTitle=title;showStyle();}
}
function navigate(index){
  cancel();
  if(index===pageIndex||!pages[index])return;
  const before=snapshot();changePage(index);checkpoint(before);
}
function bindBoardControls(){
$('boards').onchange=e=>navigate(+e.target.value);
$('prevBoard').onclick=()=>navigate(pageIndex-1);
$('nextBoard').onclick=()=>navigate(pageIndex+1);
$('addBoard').onclick=()=>{
  cancel();if(!canvasNow().length)return;
  const before=snapshot();freshBoard(mode);checkpoint(before);
};
}
function boardCommand(text){
  const cmd=text.toLowerCase().replace(/[.!?]+$/,'').trim();
  if(/^(?:show (?:me )?)?(?:the )?(?:overview|whole picture|big picture)$/.test(cmd)){
    openOverview();return true;
  }
  if(/^(?:start (?:a )?)?(?:new|fresh|blank) board$/.test(cmd)){$('addBoard').click();return true;}
  if(cmd==='previous board'||cmd==='next board'){
    navigate(pageIndex+(cmd==='next board'?1:-1));return true;
  }
  const m=cmd.match(/^(?:(?:go|take me) (?:back )?to |show (?:me )?)?(?:the )?board (\d+)$/);
  if(m&&+m[1]<=pages.length&&+m[1]>0){navigate(+m[1]-1);return true;}
  return false;
}

// A read-only map of the recorded links, including previously split boards.
// Preserve separate concepts with different names even if an id was reused.
const mapNodes=new Map();
let mapGraph=null;
function openOverview(){
  if(ctl)return;
  const dialog=$('overview'),surface=$('mapCanvas'),ctx=surface.getContext('2d');
  mapNodes.clear();
  const links=new Set();
  for(const [index,saved] of pages.entries()){
    const page=saved||currentPage(),keys=new Map();
    const add=(id,label)=>{
      if(!mapNodes.has(id))mapNodes.set(id,{op:'add',id,label});
    };
    for(const n of page.canvas)if(n.op==='add'){
      const label=n.label||memory.entities.find(e=>e.id===n.id&&e.draw===n.draw)?.name||n.draw||n.id;
      const key=JSON.stringify([n.id,String(label).toLowerCase()]);
      keys.set(n.id,key);add(key,String(label));
    }
    function link(from,to,label){
      if(!from||!to||from===to)return;
      const sig=JSON.stringify([from,to,label]);
      if(links.has(sig))return;
      links.add(sig);const id='edge'+links.size;
      mapNodes.set(id,{id,op:'arrow',from,to,label:label||''});
    }
    for(const n of page.canvas){
      if(n.op==='arrow')link(keys.get(n.from),keys.get(n.to),n.label);
      if(n.anim==='orbit')link(keys.get(n.id),keys.get(n.around),'orbits');
    }
    if(!keys.size&&page.canvas.length)add('page'+index,pageName(page.canvas,page.title));
  }
  if(!mapGraph){
    mapGraph=conceptGraph(surface,mapNodes);
    surface.addEventListener('click',drawMap);
    $('mapZoom').oninput=()=>{surface.style.width=$('mapZoom').value+'%';};
  }
  function drawMap(){
    ctx.setTransform(2,0,0,2,0,0);ctx.fillStyle='#fffef9';ctx.fillRect(0,0,1000,600);
    if(mapNodes.size)mapGraph.render(ctx,0);
  }
  mapGraph.reset();mapGraph.show(true);$('mapZoom').value=100;surface.style.width='100%';
  dialog.showModal();drawMap();
}
