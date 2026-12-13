// The server sends a tree of vetted drawing primitives. Never insert model HTML.
const customBoard=(()=>{
  function build([tag,attrs,text,children]){
    if(reduced()&&tag.startsWith('animate'))return null;
    const shape=el(tag,attrs);
    if(text)shape.textContent=text;
    for(const child of children){
      const node=build(child);
      if(node)shape.append(node);
    }
    return shape;
  }
  function reduced(){return matchMedia('(prefers-reduced-motion: reduce)').matches;}
  function draw(host,cue,animate=true){
    if(cue.clear)host.replaceChildren();
    for(const old of [...host.children]){
      if(old.layerName===cue.layer||cue.remove.includes(old.layerName))old.remove();
    }
    const group=build(cue.art);
    group.layerName=cue.layer;
    host.append(group);
    // New SMIL animations start at the spoken cue, even minutes into the lesson.
    if(!reduced())for(const motion of group.querySelectorAll('animateMotion,animateTransform')){
      motion.beginElement();
    }
    if(!animate||reduced())return;
    const strokes=group.querySelectorAll('path,line,polyline,polygon,ellipse,circle,rect');
    let delay=0;
    for(const path of strokes){
      const style=getComputedStyle(path);
      if(style.stroke==='none'||style.strokeDasharray!=='none'){
        path.animate([{opacity:0},{opacity:style.opacity}],{duration:380,fill:'backwards'});
        continue;
      }
      const length=path.getTotalLength();
      if(!length)continue;
      path.animate([{strokeDasharray:String(length),strokeDashoffset:length,fillOpacity:0},
                    {strokeDasharray:String(length),strokeDashoffset:0,fillOpacity:style.fillOpacity}],
                   {duration:640,delay,fill:'backwards',easing:'ease-out'});
      delay+=Math.min(90,650/strokes.length);
    }
  }
  function preview(cues){
    const select=$('reviewCue'),canvas=$('customPreview');
    $('previewPanel').hidden=false;
    select.replaceChildren(...cues.map((c,i)=>new Option((i+1)+' · '+c.caption,i)));
    select.onchange=()=>{
      canvas.replaceChildren();
      for(let i=0;i<=Number(select.value);i++)draw(canvas,cues[i],false);
    };
    select.value=String(cues.length-1);
    select.onchange();
  }
  return {draw,preview};
})();
