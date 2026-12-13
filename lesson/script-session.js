// Ephemeral session. The ordinary board and kit stay in browser storage.
const scripted=(()=>{
  let track,controller,ready,revision=0;
  function invalidate(){
    revision++;
    $('prepStatus').textContent='';
    ready=null;
    refreshMic();
    $('previewPanel').hidden=true;
    $('reviewCue').onchange=null;
    $('customPreview').replaceChildren();
    $('startScript').hidden=true;
    $('cueList').replaceChildren();
  }
  async function prepare(provider){
    invalidate();
    const version=revision,plan=$('prepPlan').value.trim(),status=$('prepStatus');
    if(provider!=='demo'&&(!plan||plan.length>20000)){
      status.textContent='Enter a script of up to 20,000 characters.';return;
    }
    if(micOn())stopRecognition();
    $('mic').disabled=true;
    const buttons=['prepRun','compileScript','drawCustom','tryDemo'];
    for(const id of buttons)$(id).disabled=true;
    status.textContent=provider==='custom'?'Codex is drawing the lesson…':'Preparing artwork and narration cues…';
    try{
      const response=provider==='demo'?await fetch('/api/demo'):
        await lessonFetch(provider==='custom'?'/api/custom':'/api/prepare',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({subject:$('prepSubject').value,plan,script:true})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok||!data.cues?.length)throw Error(data.error||'Could not prepare script. Try again shortly.');
      if(version!==revision)return;
      const {kit,cues}=data;
      if(data.custom){
        if(data.script)$('prepPlan').value=data.script;
        customBoard.preview(cues);
      }
      const pictures=kit.concepts.flatMap(c=>[c,...(c.states||[])]);
      await Promise.all(pictures.filter(c=>c.draw&&!c.sketch&&!c.divisible).map(c=>lookup(c.draw)));
      if(version!==revision)return;
      const names=new Map([...kit.concepts,...kit.places].map(c=>[c.id,c.label]));
      for(const cue of cues){
        const li=document.createElement('li');
        const actions=(cue.actions||[]).map(a=>[names.get(a.id),a.action,names.get(a.target),a.state].filter(Boolean).join(' '));
        li.textContent='“'+cue.phrase+'” → '+(cue.caption||[...cue.show.map(id=>names.get(id)),...actions].join(', '));
        $('cueList').append(li);
      }
      ready=data;
      $('startScript').hidden=false;
      status.textContent='Ready · '+cues.length+' cues. Start the script, then speak or type.';
    }catch(error){if(version===revision)status.textContent=error.message;}
    finally{
      for(const id of buttons)$(id).disabled=false;
      $('mic').disabled=false;
      refreshMic();
    }
  }
  function start(){
    if(!ready||track)return;
    cancel();
    clearTimeout(artTimer);artQueue.clear();
    track=cueTrack(ready.cues);
    refreshMic();
    lessonKit=ready.kit;
    controller=new AbortController();
    $('prepDialog').close();
    $('text').value='';
    resetBoard();
    if(ready.custom){
      $('boardNav').hidden=true;
      $('customPreview').replaceChildren();
      freshBoard('story',lessonKit.topic);
    }
    for(const id of ['prepOpen','pdfOpen','style','example','new','undo','legacy'])$(id).hidden=true;
    $('nextCue').hidden=$('endScript').hidden=false;
    $('saved').textContent='Script session · temporary';
    $('stage').unpauseAnimations();
    update();
  }
  function update(){
    $('prepInfo').textContent=track.next?'Cue '+(track.index+1)+' · “'+track.next.phrase+'”':'Script complete';
    $('nextCue').disabled=!track.next;
  }
  function play(cue){
    if(ready.custom){
      $('stage').unpauseAnimations();
      customBoard.draw($('customLayers'),cue);
      card(cue.phrase).set('drawn');
      directionStatus({decision:'draw',view:'story',intent:cue.caption});
      $('executionInfo').textContent='Custom illustration';
      return;
    }
    if(cue.newBoard||mode!=='story'){
      stop();
      freshBoard('story',lessonKit.topic);
    }
    $('stage').unpauseAnimations();
    const entries=cue.show.map(id=>lessonKit.concepts.find(c=>c.id===id)).filter(Boolean);
    const places=lessonKit.places.filter(p=>cue.show.includes(p.id)).map(p=>p.id);
    const route=entries.some(c=>c.kind==='route');
    if(places.length||route){
      revealPlaces(places,route);
      renderConcept();
    }
    for(const c of entries)if(c.kind!=='route'&&!items.has(c.id))apply(kitAdd(c));
    for(const step of cue.actions){
      const {id,action,target,label}=step;
      if(action==='link')apply({op:'link',id:'link_'+arrows.size+'_'+track.index,from:id,to:target,label});
      else if(action==='remove')apply({op:'remove',id});
      else if(action==='highlight')focusObject({decision:'highlight',focus:id});
      else if(action==='fraction')apply({op:'move',id,parts:step.parts,filled:step.filled});
      else if(action==='state'){
        const state=lessonKit.concepts.find(c=>c.id===id).states.find(s=>s.name===step.state);
        apply({op:'move',id,state:state.name,draw:state.draw,sketch:state.sketch});
      }else runStep(step,controller.signal).catch(console.error);
    }
    card(cue.phrase).set('drawn');
    directionStatus({decision:'draw',view:'story',intent:cue.phrase});
    $('executionInfo').textContent='Drawn from script';
    updateReplay();boardMenu();
  }
  function dispatch(cues){
    for(const cue of cues)play(cue);
    update();
  }
  function stop(){
    controller?.abort();
    if(track)controller=new AbortController();
  }
  function bind(){
    $('scriptFile').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      invalidate();
      const version=revision;
      try{
        if(file.size>80000)throw Error('Choose a shorter text script.');
        const text=await file.text();
        if(version===revision){$('prepPlan').value=text;$('prepStatus').textContent='Select Prepare script to illustrate your script.';}
      }catch(error){$('prepStatus').textContent=error.message;}
      e.target.value='';
    };
    for(const id of ['prepPlan','prepSubject'])$(id).addEventListener('input',invalidate);
    for(const id of ['prepClear','prepRun'])$(id).addEventListener('click',invalidate);
    $('compileScript').onclick=()=>prepare('kit');
    $('drawCustom').onclick=()=>prepare('custom');
    $('tryDemo').onclick=()=>prepare('demo');
    $('startScript').onclick=start;
    $('nextCue').onclick=()=>dispatch(track.advance());
    $('endScript').onclick=()=>{
      stop();stopRecognition();cancel();clearCanvas();
      $('customLayers').replaceChildren();
      track=null;controller=null;lessonKit=null;
      $('prepPlan').value='';invalidate();
      location.reload();
    };
  }
  return {bind,stop,start,get prepared(){return !!ready&&!track;},get active(){return !!track;},hear:(text,final=true)=>dispatch(track.hear(text,final))};
})();
