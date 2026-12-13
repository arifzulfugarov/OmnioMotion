// Allocate space for both concepts and predicates. Choose the most legible orientation.
function conceptGraph(host,nodes,paintIcon=null){
  let layout=null,focus=null,enabled=false;
  const palette=['#2464af','#087b73','#8046aa','#b95522','#446c31'];
  function arrange(ctx,dir){
    const g=new dagre.graphlib.Graph({multigraph:true});
    g.setGraph({rankdir:dir,nodesep:38,ranksep:74,edgesep:28,marginx:26,marginy:24});
    const ids=new Map();
    ctx.font='600 21px system-ui';
    for(const n of nodes.values())if(n.op==='add'){
      const id='n'+ids.size;
      const lines=[''];
      for(const word of (n.label||n.id).split(/\s+/)){
        const line=(lines.at(-1)+' '+word).trim();
        if(lines.at(-1)&&ctx.measureText(line).width>188)lines.push(word);
        else lines[lines.length-1]=line;
      }
      ids.set(n.id,id);
      const icon=paintIcon&&['sun','plant','cloud','drop','triangle','ellipse','circle','rect'].includes(n.draw);
      g.setNode(id,{id:n.id,lines,icon,width:Math.max(145,Math.min(250,40+Math.max(...lines.map(l=>ctx.measureText(l).width)))),
        height:(icon?110:44)+lines.length*26,color:icon?'#42677c':palette[(ids.size-1)%palette.length]});
    }
    ctx.font='600 16px system-ui';
    let index=0;
    for(const e of nodes.values())if(e.op==='arrow'&&ids.has(e.from)&&ids.has(e.to)){
      g.setEdge(ids.get(e.from),ids.get(e.to),{...e,width:e.label?Math.min(200,24+ctx.measureText(e.label).width):0,
        height:e.label?32:0,labelpos:'c'},'e'+index++);
    }
    dagre.layout(g);
    const {width,height}=g.graph(),scale=Math.min(1.35,1000/width,600/height);
    return {g,scale,x:(1000-width*scale)/2,y:(600-height*scale)/2};
  }
  host.addEventListener('click',event=>{
    if(!enabled||!layout)return;
    const rect=host.getBoundingClientRect(),unit=Math.min(rect.width/1000,rect.height/600);
    const {g,x,y,scale}=layout;
    const px=((event.clientX-rect.left-rect.width/2)/unit+500-x)/scale;
    const py=((event.clientY-rect.top-rect.height/2)/unit+300-y)/scale;
    const hit=g.nodes().map(k=>g.node(k)).find(n=>Math.abs(n.x-px)<=n.width/2&&Math.abs(n.y-py)<=n.height/2);
    focus=hit&&hit.id!==focus?hit.id:null;
  });
  function render(ctx,time){
    if(!layout){
      const lr=arrange(ctx,'LR'),tb=arrange(ctx,'TB');
      layout=lr.scale>=tb.scale?lr:tb;
    }
    const {g,x,y,scale}=layout;
    const nearby=new Set([focus]);
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.lineJoin='round';ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';
    function box(n,r,fill){
      ctx.beginPath();ctx.roundRect(n.x-n.width/2,n.y-n.height/2,n.width,n.height,r);
      ctx.fillStyle=fill;ctx.fill();
    }
    const edges=g.edges().map(k=>g.edge(k));
    for(const e of edges){
      const lit=!focus||e.from===focus||e.to===focus;
      if(lit){nearby.add(e.from);nearby.add(e.to);}
      ctx.globalAlpha=lit?1:.13;
      const pts=e.points, tip=pts.at(-1),prev=pts.at(-2);
      ctx.beginPath();for(const p of pts)ctx.lineTo(p.x,p.y);
      ctx.strokeStyle='#71849d';ctx.lineWidth=2.4;ctx.stroke();
      if(lit&&focus){
        ctx.save();ctx.strokeStyle='#116b9c';ctx.setLineDash([6,36]);ctx.lineDashOffset=-time*32;ctx.stroke();ctx.restore();
      }
      ctx.save();ctx.translate(tip.x,tip.y);ctx.rotate(Math.atan2(tip.y-prev.y,tip.x-prev.x));
      ctx.fillStyle='#35567c';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-13,-6);ctx.lineTo(-13,6);ctx.fill();ctx.restore();
    }
    for(const e of edges)if(e.label){
      ctx.globalAlpha=!focus||e.from===focus||e.to===focus?1:.2;
      box(e,14,'#eef3f8');ctx.fillStyle='#27476a';ctx.font='600 16px system-ui';
      ctx.fillText(e.label,e.x,e.y,e.width-12);
    }
    for(const k of g.nodes()){
      const n=g.node(k),selected=focus===n.id;
      ctx.globalAlpha=!focus||nearby.has(n.id)?1:.23;
      box(n,17,selected?n.color:'#ffffff');ctx.strokeStyle=n.icon?'#a7bdc8':n.color;ctx.lineWidth=n.icon?1.6:2.6;ctx.stroke();
      if(n.icon){
        ctx.save();ctx.translate(n.x,n.y-n.height/2+50);
        paintIcon(nodes.get(n.id));ctx.restore();
      }
      ctx.fillStyle=selected?'white':'#1f354e';ctx.font='600 21px system-ui';
      n.lines.forEach((s,j)=>ctx.fillText(s,n.x,n.y+(n.icon?38:0)+26*(j-(n.lines.length-1)/2),n.width-20));
    }
    ctx.restore();
  }
  function focusNode(id){
    if(!enabled||!layout)return;
    const {g,x,y,scale}=layout;
    const n=g.nodes().map(k=>g.node(k)).find(o=>o.id===id);
    if(n){focus=id;return {x:x+scale*n.x,y:y+scale*n.y};}
  }
  return {render,focus:focusNode,reset(){layout=null;focus=null;},show(on){enabled=on;host.style.cursor=on?'pointer':'';}};
}
