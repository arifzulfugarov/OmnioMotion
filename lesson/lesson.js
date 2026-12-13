// p5 supplies the canvas, pixel scaling and animation clock. Commands are data only.
function teachingBoard(host, pauseButton) {
  const nodes=new Map(), transitions=new Map();
  const graph=conceptGraph(host,nodes,paintIcon);
  let graphMode=false;
  const colors={blue:'#387bd6',teal:'#149887',orange:'#ea8938',gold:'#f4bd40',red:'#d95558',purple:'#8861ca',gray:'#8294a8',green:'#50a56c'};
  const ink='#203450',tau=Math.PI*2;
  const num=(v,d,min=-2000,max=2000)=>Number.isFinite(+v)?Math.max(min,Math.min(max,+v)):d;
  const color=v=>Object.hasOwn(colors,v)?colors[v]:/^#[a-f0-9]{6}$/i.test(v)?v:colors.blue;
  let t=0,active=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,canvas,ctx;
  function clear(){graph.reset();nodes.clear();transitions.clear();t=0;}
  function apply(op,restore=false){
    if(op.op==='clear'){clear();return;}
    if(typeof op.id!=='string'||!op.id)return;
    graph.reset();
    const prev=nodes.get(op.id);
    if(op.op==='remove'){
      nodes.delete(op.id);transitions.delete(op.id);
      for(const [id,n] of nodes){
        if(n.from===op.id||n.to===op.id)nodes.delete(id);
        if(n.around===op.id){delete n.around;n.anim='idle';}
      }
      return;
    }
    if(!['add','move','arrow'].includes(op.op)||(!prev&&op.op==='move')||(!prev&&nodes.size>=60))return;
    const n={...prev,...op,op:op.op==='move'?prev.op:op.op};
    n.x=num(n.x,500,0,1000);n.y=num(n.y,300,0,600);
    n.w=num(n.w,num(n.s,110),8,980);n.h=num(n.h,n.w,8,580);
    n.label=String(n.label||'').slice(0,80);
    if(prev&&!restore&&!paused&&(prev.x!==n.x||prev.y!==n.y))
      transitions.set(n.id,{x:prev.x,y:prev.y,start:t});
    nodes.set(n.id,n);
  }
  function positions(){
    const placed=new Map();
    function locate(n){
      if(placed.has(n.id))return placed.get(n.id);
      const pos={x:n.x,y:n.y};placed.set(n.id,pos);
      const tr=transitions.get(n.id);
      if(tr){
        const k=Math.min(1,(t-tr.start)/.8),u=k*k*(3-2*k);
        pos.x=tr.x+(n.x-tr.x)*u;pos.y=tr.y+(n.y-tr.y)*u;
        if(k===1)transitions.delete(n.id);
      }
      const a=t*tau/num(n.period,8,.6,120)+num(n.phase,0)*tau/360;
      pos.angle=a;
      if(n.anim==='orbit'&&nodes.has(n.around)){
        const center=locate(nodes.get(n.around)),r=num(n.radius,150,5,600);
        pos.x=center.x+r*Math.cos(a);pos.y=center.y+r*Math.sin(a);
      }
      if(n.anim==='float')pos.y+=Math.sin(a)*16;
      return pos;
    }
    for(const n of nodes.values())locate(n);
    return placed;
  }
  function line(x,y,X,Y){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
  }
  function dot(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();}
  function text(value,x,y,size=19,width=260){
    if(!value)return;
    ctx.save();ctx.fillStyle=ink;ctx.font='600 '+size+'px system-ui';
    ctx.textAlign='center';ctx.textBaseline='middle';
    const lines=[''];
    for(const word of String(value).split(/\s+/)){
      const line=(lines.at(-1)+' '+word).trim();
      if(lines.at(-1)&&ctx.measureText(line).width>width)lines.push(word);
      else lines[lines.length-1]=line;
    }
    const step=size+4,offset=(lines.length-1)*step/2;
    const cy=num(y,300,16+offset,584-offset);
    lines.forEach((line,j)=>{
      const half=Math.min(ctx.measureText(line).width,width)/2;
      ctx.fillText(line,num(x,500,half+5,995-half),cy+j*step-offset,width);
    });
    ctx.restore();
  }
  function arrow(n,points){
    const a=points.get(n.from),b=points.get(n.to);
    if(!a||!b)return;
    const angle=Math.atan2(b.y-a.y,b.x-a.x);
    function edge(id){
      const o=nodes.get(id);
      return Math.min(o.w/(2*Math.abs(Math.cos(angle))),o.h/(2*Math.abs(Math.sin(angle))))+6;
    }
    const start=edge(n.from),end=Math.hypot(b.x-a.x,b.y-a.y)-edge(n.to);
    if(end<=start)return;
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(angle);
    ctx.strokeStyle=ctx.fillStyle=color(n.color);ctx.lineWidth=3;
    line(start,0,end,0);line(end-11,-6,end,0);line(end-11,6,end,0);
    if(n===movingLink)dot(start+(t/num(n.period,4,1,90)%1)*(end-start),0,4);
    ctx.restore();text(n.label,(a.x+b.x)/2,(a.y+b.y)/2-18,16);
  }
  function illustration(n,w,h){
    ctx.save();ctx.scale(w/100,h/100);
    ctx.lineCap='round';
    if(n.draw==='sun'){
      ctx.fillStyle=ctx.strokeStyle='#e99c26';ctx.lineWidth=4;
      for(let j=0;j<12;j++){ctx.rotate(tau/12);line(37,0,46+2*Math.sin(t*2),0);}
      ctx.fillStyle='#ffbf39';dot(0,0,29);
      ctx.fillStyle='#ffda65';dot(-5,-6,20);
    }else if(n.draw==='plant'){
      ctx.strokeStyle='#287555';ctx.lineWidth=4;
      line(0,29,0,-29);
      for(const side of [-1,1]){
        for(let j=0;j<2;j++){
          ctx.save();ctx.translate(0,21-j*30+(side===1?-8:0));
          ctx.scale(side,1);ctx.rotate(.04*Math.sin(t*2+j));
          ctx.fillStyle=j?'#59a85a':'#25856b';
          ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(0,-24,24,-30,39,-27);
          ctx.bezierCurveTo(33,-4,18,4,0,0);ctx.fill();
          ctx.strokeStyle='#b8dd8d';ctx.lineWidth=1.6;line(1,-1,29,-20);ctx.restore();
        }
      }
      ctx.fillStyle='#956445';ctx.beginPath();ctx.ellipse(0,31,42,6,0,0,tau);ctx.fill();
      ctx.strokeStyle='#926144';ctx.lineWidth=2;
      for(const x of [-21,0,21])line(0,31,x,46);
    }else if(n.draw==='cloud'){
      ctx.fillStyle='#a1c6e8';dot(-27,4,18);dot(0,-7,26);dot(26,3,19);ctx.fillRect(-28,0,55,22);
      ctx.fillStyle='#c9e6f8';dot(-4,-12,19);dot(-25,0,13);
    }else{
      ctx.fillStyle='#348acb';ctx.beginPath();ctx.moveTo(0,-46);
      ctx.bezierCurveTo(-115,72,115,72,0,-46);ctx.fill();
      ctx.strokeStyle='#ace6fe';ctx.lineWidth=5;line(-19,4,-12,-8);
    }
    ctx.restore();
  }
  function comparison(rows){
    const height=Math.min(92,540/rows.length),top=(600-height*rows.length)/2;
    rows.forEach((row,j)=>{
      const y=top+j*height;
      const cells=[row.label,row.left,row.right];
      const widths=[228,350,350];
      let x=30;
      cells.forEach((value,k)=>{
        const w=widths[k],dark=!j&&k;
        ctx.fillStyle=dark?(k===1?'#245994':'#11786d'):k===0?'#e7edf4':k===1?'#eff5ff':'#e6f6f1';
        ctx.beginPath();ctx.roundRect(x,y,w,height-6,9);ctx.fill();
        ctx.font=(j&&k?'500 ':'650 ')+Math.min(21,height*.3)+'px system-ui';
        ctx.fillStyle=dark?'white':ink;ctx.textBaseline='middle';ctx.textAlign='center';
        const words=String(value||'').slice(0,100).split(/\s+/),lines=[''];
        for(const word of words){
          const line=(lines.at(-1)+' '+word).trim();
          if(lines.at(-1)&&ctx.measureText(line).width>w-26)lines.push(word);
          else lines[lines.length-1]=line;
        }
        const dy=Math.min(24,(height-10)/lines.length);
        if(lines.length>2)ctx.font='500 '+Math.min(18,dy*.88)+'px system-ui';
        lines.forEach((l,i)=>ctx.fillText(l,x+w/2,y+height/2-3+(i-(lines.length-1)/2)*dy,w-20));
        x+=w+6;
      });
    });
  }
  function shape(n,pos){
    const {x,y,angle}=pos,w=n.w,h=n.h,c=color(n.color);
    ctx.save();ctx.translate(x,y);
    if(n.anim==='spin')ctx.rotate(angle);
    if(n.anim==='pulse'){const s=1+.09*Math.sin(angle);ctx.scale(s,s);}
    ctx.fillStyle=c;ctx.strokeStyle=c;ctx.lineWidth=3;
    switch(n.draw){
      case 'sun':case 'plant':case 'drop':case 'cloud':illustration(n,w,h);break;
      case 'text':break;
      case 'circle':case 'ellipse':
        ctx.beginPath();ctx.ellipse(0,0,w/2,n.draw==='circle'?w/2:h/2,0,0,tau);ctx.fill();break;
      case 'triangle':
        ctx.beginPath();ctx.moveTo(0,-h/2);ctx.lineTo(w/2,h/2);ctx.lineTo(-w/2,h/2);ctx.closePath();ctx.fill();break;
      case 'fraction':{
        const count=Math.floor(num(n.parts,4,1,48)),filled=num(n.filled,1,0,count);
        // Food styles make sharing concrete: frosted cake or pizza slices; taken slices are faded.
        const food={cake:['#f7b6c8','#fff4e0','#d9507a'],pizza:['#f3b443','#f6e3b4','#b7412e']}[n.style];
        if(food){ctx.beginPath();ctx.arc(0,0,w/2+7,0,tau);ctx.fillStyle=food[1];ctx.fill();}
        for(let i=0;i<count;i++){
          const a=i*tau/count-tau/4,b=(i+1)*tau/count-tau/4;
          ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,w/2,a,b);
          ctx.closePath();ctx.fillStyle=food?(i<filled?food[0]:food[1]):i<filled?c:'#dfe7ef';ctx.fill();
          ctx.strokeStyle=food?food[2]:'white';ctx.lineWidth=food?2:3;ctx.stroke();
          if(food&&i<filled){
            const m=(a+b)/2;ctx.fillStyle=food[2];
            for(const r of [.3,.62])dot(Math.cos(m)*w/2*r,Math.sin(m)*w/2*r,Math.max(3,w/40));
          }
        }
        break;
      }
      case 'particles':{
        const count=Math.floor(num(n.count,30,1,120));
        for(let j=0;j<count;j++){
          const k=(j*.618+angle/tau)%1;
          ctx.globalAlpha=.2+.8*Math.abs(Math.sin(k*Math.PI));
          dot((Math.sin(j*73)*.44+.05*Math.sin(angle+j))*w,(n.direction==='down'?1:-1)*(k-.5)*h,3+j%4);
        }
        break;
      }
      case 'path':case 'plot':{
        if(!Array.isArray(n.points))break;
        const pts=n.points.filter(Array.isArray).slice(0,100);
        if(n.draw==='plot'){
          ctx.strokeStyle='#a5b6c8';ctx.lineWidth=2;line(-w/2,-h/2,-w/2,h/2);line(-w/2,h/2,w/2,h/2);
        }
        ctx.strokeStyle=c;ctx.beginPath();ctx.lineWidth=4;
        for(const [u,v] of pts)ctx.lineTo((num(u,0,0,1)-.5)*w,(.5-num(v,0,0,1))*h);
        ctx.stroke();break;
      }
      default:
        ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,Math.min(14,h/4,w/4));
        if(n.draw==='rect')ctx.fill();
        else{ctx.fillStyle=c+'19';ctx.fill();ctx.stroke();}
    }
    ctx.restore();
    const inside=!['sun','plant','cloud','drop','rect','circle','ellipse','triangle','fraction','particles','path','plot'].includes(n.draw);
    text(n.label||(inside&&n.draw!=='text'?String(n.draw):''),x,inside?y:y+h/2+21,n.draw==='text'?24:18,inside?w:240);
  }
  function paintIcon(n){
    // Use fixed-size pictograms inside the space reserved by the layout engine.
    shape({...n,x:0,y:0,w:n.draw==='ellipse'?102:78,h:n.draw==='ellipse'?50:78,
      label:'',anim:'idle'},{x:0,y:0,angle:0});
  }
  let movingLink,highlightId,highlightEnd=0;
  function needsLayout(objects){
    if(objects.some(o=>o.around||['path','plot','pair','particles','fraction'].includes(o.draw)))return false;
    const linked=[...nodes.values()].some(o=>o.op==='arrow');
    if(linked&&objects.every(o=>o.label||o.draw==='box'))return true;
    return objects.some(a=>objects.some(b=>a!==b&&a.label&&b.label&&
      Math.abs(a.x-b.x)<(a.w+b.w)/2+20&&Math.abs(a.y-b.y)<(a.h+b.h)/2+46));
  }
  function render(){
    ctx.fillStyle='#fffef9';ctx.fillRect(0,0,1000,600);
    const objects=[...nodes.values()].filter(n=>n.op==='add');
    const arranged=graphMode||needsLayout(objects);
    graph.show(arranged);
    if(arranged){
      if([...nodes.values()].some(n=>n.op==='add'))graph.render(ctx,t);
      else text('Describe how two or more ideas are connected',500,300,24,800);
      return;
    }
    const pairs=[...nodes.values()].filter(n=>n.draw==='pair');
    if(pairs.length){comparison(pairs);return;}
    const points=positions();
    if(highlightId&&performance.now()<highlightEnd&&nodes.has(highlightId)){
      const n=nodes.get(highlightId),pos=points.get(highlightId);
      ctx.save();ctx.strokeStyle='#e2a632';ctx.lineWidth=4;
      ctx.beginPath();ctx.roundRect(pos.x-n.w/2-9,pos.y-n.h/2-9,n.w+18,n.h+18,18);ctx.stroke();ctx.restore();
    }
    for(const n of nodes.values())if(n.anim==='orbit'&&points.has(n.around)){
      const a=points.get(n.around);
      ctx.save();ctx.strokeStyle='#b8c8db';ctx.setLineDash([5,7]);ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(a.x,a.y,num(n.radius,150,5,600),0,tau);ctx.stroke();ctx.restore();
    }
    const links=[...nodes.values()].filter(n=>n.op==='arrow');
    movingLink=links.filter(n=>n.anim==='flow').at(-1);
    for(const n of links)arrow(n,points);
    for(const n of nodes.values())if(n.op==='add')shape(n,points.get(n.id));
    if(!nodes.size)text('Describe a concept or choose an example',500,300,24,800);
  }
  function show(on,isGraph=graphMode){
    graphMode=isGraph;graph.show(on&&isGraph);
    active=on;host.hidden=!on;pauseButton.hidden=!on;
    pauseButton.textContent=paused?'Play':'Pause';
    if(canvas){if(on)canvas.loop();else canvas.noLoop();}
  }
  pauseButton.onclick=()=>{paused=!paused;show(active);};
  new p5(p=>{
    p.setup=()=>{
      p.createCanvas(1000,600);p.frameRate(30);ctx=p.drawingContext;canvas=p;
      if(!active)p.noLoop();
    };
    p.draw=()=>{if(active){if(!paused)t+=Math.min(p.deltaTime,80)/1000;render();}};
  },host);
  function freeze(id){
    if(!id){paused=true;show(active);return;}
    const n=nodes.get(id),pos=positions().get(id);
    if(n&&pos){
      n.x=pos.x;n.y=pos.y;n.anim='idle';delete n.around;
      transitions.delete(id);
      if(n.draw==='particles'){paused=true;show(active);}
    }
  }
  function focus(id,action){
    const target=nodes.get(id);
    if(!target||!canvas)return;
    const graphPos=graph.focus(id);
    const pos=graphPos||positions().get(id);
    const c=host.querySelector('canvas');
    if(action==='zoom_in'){
      c.style.transformOrigin=(pos.x/10)+'% '+(pos.y/6)+'%';
      c.style.transform='scale(1.6)';
    }else if(!graphPos){
      highlightId=id;highlightEnd=performance.now()+1700;
    }
  }
  return {nodes,clear,apply,show,freeze,focus};
}

const examples={
  compare:[
    {id:'header',draw:'pair',label:'Rectangle',left:'Area',right:'Perimeter'},
    {id:'meaning',draw:'pair',label:'Measures',left:'Space inside',right:'Distance around'},
    {id:'formula',draw:'pair',label:'Formula',left:'Length × width',right:'2 × (length + width)'},
    {id:'sample',draw:'pair',label:'5 cm by 3 cm',left:'15 cm²',right:'16 cm'}
  ],
  plant:[
    {id:'plant',draw:'plant',label:'Plant',x:500,y:312,w:182},
    {id:'sun',draw:'sun',label:'Sun',x:175,y:108,w:115},
    {id:'water',draw:'drop',label:'Water',x:175,y:450,w:92},
    {id:'oxygen',draw:'box',label:'Oxygen',x:855,y:312,w:170,h:74,color:'teal'},
    {op:'arrow',id:'light',from:'sun',to:'plant',label:'Light energy',anim:'flow',color:'gold'},
    {op:'arrow',id:'uptake',from:'water',to:'plant',label:'Absorbed by roots',anim:'flow'},
    {op:'arrow',id:'release',from:'plant',to:'oxygen',label:'Releases',anim:'flow',color:'teal'}
  ],
  cycle:[
    {id:'water',draw:'box',label:'Liquid water'},
    {id:'vapor',draw:'box',label:'Water vapor'},
    {id:'cloud',draw:'box',label:'Cloud droplets'},
    {id:'rain',draw:'box',label:'Rain'},
    {op:'arrow',id:'a',from:'water',to:'vapor',label:'evaporates into'},
    {op:'arrow',id:'b',from:'vapor',to:'cloud',label:'condenses into'},
    {op:'arrow',id:'c',from:'cloud',to:'rain',label:'combine to form'},
    {op:'arrow',id:'d',from:'rain',to:'water',label:'collects as'}
  ],
  orbit:[
    {id:'sun',draw:'circle',label:'Sun',x:500,y:300,w:124,color:'gold'},
    {id:'earth',draw:'circle',label:'Earth',w:54,color:'blue',anim:'orbit',around:'sun',radius:190,period:20},
    {id:'moon',draw:'circle',label:'Moon',w:20,color:'gray',anim:'orbit',around:'earth',radius:68,period:5,phase:180}
  ],
  fraction:[
    {id:'title',draw:'text',label:'Equivalent fractions',x:500,y:80,w:430},
    {id:'left',draw:'fraction',label:'1 / 2',x:285,y:300,w:285,parts:2,filled:1,color:'teal'},
    {id:'equals',draw:'text',label:'=',x:500,y:300,w:50},
    {id:'right',draw:'fraction',label:'4 / 8',x:715,y:300,w:285,parts:8,filled:4,color:'teal'}
  ],
  water:[
    {id:'water',draw:'rect',x:500,y:474,w:620,h:96,label:'Liquid water',color:'blue'},
    {id:'vapor',draw:'particles',x:500,y:274,w:480,h:288,color:'teal',period:5,count:42},
    {id:'label',draw:'text',x:500,y:80,w:450,label:'Evaporation'}
  ]
};
