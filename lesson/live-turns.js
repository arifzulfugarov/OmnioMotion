function cancel(){
  waiting.splice(0).forEach(c=>c.set('stopped'));
  if(ctl){ctl.abort();restore(ctl.before);ctl=null;}
}
function say(text){
  if(scripted.active)return scripted.hear(text);
  text=text.trim();if(!text||boardCommand(text))return;
  if(/^(go back|undo|previous (view|diagram|explanation)|(?:let.s )?go back to (?:the )?previous (view|diagram|explanation))[.!]?$/i.test(text)){
    $('undo').click();return;
  }
  if(/^(clear|(?:clear|erase|delete|remove)\s+(?:all|everything|the drawing|the canvas))[.!]?$/i.test(text)){
    cancel();const before=snapshot();clearCanvas();boardTitle='';checkpoint(before);card(text).set('done');return;
  }
  const remove=text.match(/^(?:remove|erase|delete|clear)\s+(?:the )?(.+?)[.!]?$/i);
  if(remove&&!ctl){
    const target=remove[1].toLowerCase();
    const matches=[...currentItems()].filter(([id,i])=>[i.draw,i.label,memory.entities.find(e=>e.id===id)?.name]
      .some(name=>name?.toLowerCase()===target));
    if(matches.length===1){
      cancel();const before=snapshot();apply({op:'remove',id:matches[0][0]});
      remember(text,[]);checkpoint(before);card(text).set('done');return;
    }
  }
  const moments=teachingMoments(text);
  for(const [i,sentence] of moments.entries())waiting.push({...card(sentence),script:moments.length>1,more:i<moments.length-1});
  work();
}
async function stream(url,said,signal,onOp,style=$('style').value){
  const excerpts=materials.query(said,memory.recent);
  $('contextInfo').textContent=excerpts.length?'PDF context · pages '+excerpts.map(p=>p.page).join(', '):'';
  const r=await lessonFetch(url,{method:'POST',signal,body:JSON.stringify({said,materials:excerpts,memory,boards:catalogue(),scene:canvasNow().map(({sketch,...obj})=>sketch?{...obj,illustrated:true}:obj),current:mode,style,subject:lessonSubject,kit:lessonKit})});
  if(!r.ok)throw new Error(r.status);
  const reader=r.body.getReader(),dec=new TextDecoder();let buf='';
  for(;;){const {value,done}=await reader.read();if(done)break;buf+=dec.decode(value,{stream:true});const lines=buf.split('\n');buf=lines.pop();
    for(const l of lines)if(l)onOp(JSON.parse(l));}
}
// Some speech engines finalize a phrase at a teacher's deliberate pause.
function waitingForWords(text){
  return /\b(?:an equal(?: and)?|eaten by|feeds on|is eaten|is caused by|leads to|depends on|consists of|is made of|eats)\s*(?:a|an|the)?[.,…! ]*$/i.test(text);
}
function joinNarration(previous,spoken){
  if(!waitingForWords(previous)||introduction(spoken))return spoken;
  const prefix=previous.replace(/[.,…! ]+$/,'');
  // Recognition can transcribe a conjunction at a pause as the article "an".
  if(/\ban equal$/i.test(prefix))spoken=spoken.replace(/^an(?=\s+opposite\b)/i,'and');
  return prefix+' '+spoken;
}
function introduction(text){
  const words=text.toLowerCase().replace(/^today, /,'today ').replace(/[.!… ]+$/,'').replace(/[’']/g,"'");
  if(/^(?:the |an? )?(?:[a-z-]+ ){1,4}(?:cycle|chain|web|system|theory|law|process|topic)s?$/.test(words)&&
     !/\b(draw|show|give|explain|create|illustrate|describe|compare|generate|imagine|picture|visualize)\b/.test(words))return true;
  if(/\b(draw|show|give|generate|create|illustrate|imagine|picture|visualize|compare|eats|eaten|feeds|causes|moves|orbits|flows|how|why|which|where|when|that|because|first|start with)\b|[,;:!?]/.test(words))return false;
  return /^(?:(?:the |an? )?(?:animal )?food chains?|(?:today |now )?(?:we are|we're|we will|we'll|i'm|i am|i will|i want to|we want to|let's|let us) (?:going to )?(?:talk(?:ing)? about|learn(?:ing)? about|discuss(?:ing)?|study(?:ing)?|explore|introduce|explain) .{1,65}|(?:today's |our )?(?:topic|lesson)(?: today)? is .{1,60})$/.test(words);
}
async function work(){
  if(ctl||!waiting.length)return;
  $('contextInfo').textContent='';
  // Spoken sentences that piled up while the board was busy go as one turn; a pasted script plays one by one.
  const batch=[waiting.shift()];
  while(!batch[0].script&&waiting.length&&!waiting[0].script)batch.push(waiting.shift());
  const spoken=batch.map(c=>c.text).join(' '),previous=memory.recent.at(-1)||'';
  const said=joinNarration(previous,spoken);
  $('allBoards').disabled=true;
  const mark=s=>batch.forEach(c=>c.set(s)),mine=ctl=new AbortController(),ops=[];
  mine.before=snapshot();mark('thinking');
  let revisited=false,plan=null,replace=false,issue='',partial=false;
  const priorVisual=JSON.stringify(canvasNow());
  $('executionInfo').textContent='Choosing a visual action…';
  let next=$('style').value==='auto'?mode:$('style').value,switched=false;
  try{
    $('stage').unpauseAnimations();
    if(!lessonKit&&['auto','story'].includes($('style').value)&&liveIllustration(said)){
      remember(said,[]);checkpoint(mine.before);mark('done');
      // Speech recognition sometimes delivers several sentences together.
      if(batch[0].more&&concept.active&&priorVisual!==JSON.stringify(canvasNow())){
        mine.before=snapshot();
        await new Promise(resolve=>setTimeout(resolve,950));
      }
      return;
    }
    if(!lessonKit&&['auto','story'].includes($('style').value)&&holdSolarScene(said)){
      directionStatus({decision:'listen',intent:'Keeping the current solar system view',view:mode});
      remember(said,[]);save();mark('listening');return;
    }
    if(introduction(said)||waitingForWords(said)){
      directionStatus({decision:'listen',intent:waitingForWords(said)?'Waiting for the sentence to finish':'Topic noted',view:mode});
      remember(said,[]);checkpoint(mine.before);
      mark(waitingForWords(said)?'waiting for more':'topic noted');return;
    }
    // Prepared concepts appear immediately. The model only handles what else was said.
    const local=kitMoment(said);
    const localSteps=(local?.ops||[]).flatMap(o=>o.op==='sequence'?o.steps:[]);
    const localTravel=new Set(localSteps.map(s=>s.id));
    const localPlay=localSteps.length?playSequence(localSteps,mine.signal):null;
    if(local){
      ops.push(...local.ops);
      directionStatus({decision:local.ops.length?'draw':'highlight',topic:lessonKit.topic,view:'story',intent:'Prepared: '+local.labels.join(', ')});
      if(local.complete){
        if(localPlay){mark('playing');await localPlay;if(ctl!==mine){mark('stopped');return;}}
        $('executionInfo').textContent=local.ops.length?'Drawn from lesson prep':'Already on the board';
        remember(spoken,ops);checkpoint(mine.before);mark('done');return;
      }
      next=mode;mark('drawing');
      $('executionInfo').textContent='Drawn from lesson prep · asking the model for the rest…';
    }
    const explicitView=/\b(graph|diagram|chart|compare|plot|simulat|concept map|equation)/i.test(said);
    try{await stream('/api/draw',said,mine.signal,op=>{
      if(ctl!==mine)return;
      if(op.op==='error'){if(local?.ops.length){issue='The model call failed; prepared drawings kept';return;}throw Error('Drawing failed');}
      if(op.op==='progress'){
        $('executionInfo').textContent=op.message;mark('retrying');return;
      }
      if(op.op==='unexecuted'){issue=op.message;partial=!!op.partial;return;}
      if(op.op==='direction'){
        plan=op;next=op.view;directionStatus(op);
        if(op.decision==='revisit'){
          if(pages[op.number-1])changePage(op.number-1);
          revisited=true;
        }
        replace=['transition','new_board'].includes(op.decision);
        if(['stop','highlight','zoom_in','zoom_out'].includes(op.decision))focusObject(op);
        return;
      }
      if(revisited||op.op==='clear'&&!canvasNow().length)return;
      if(next!==mode&&op.op!=='add'&&op.op!=='scene'&&op.op!=='remember'&&op.op!=='summary')return;
      if((replace||next!==mode||op.op==='clear')&&!['remember','summary'].includes(op.op)){
        if(replace&&plan.decision==='new_board')freshBoard(next,plan.topic);
        else{clearCanvas();mode=next;showStyle();}
        replace=false;switched=true;
        if(op.op==='clear')return;
      }
      ops.push(op);
      if(!['remember','summary'].includes(op.op)){
        mark('drawing');
        if(mode==='story')apply(op);
      }
    },local&&!explicitView&&$('style').value==='auto'?'story':undefined);
    }catch(e){
      // Keep what the lesson prep already drew if only the model call failed.
      if(!local?.ops.length||mine.signal.aborted||ctl!==mine)throw e;
      issue='The model call failed; prepared drawings kept';
    }
    if(ctl!==mine){mark('stopped');return;}
    // Commit diagrams in one frame, after all endpoints and labels have arrived.
    if(mode!=='story')for(const op of ops)if(!['remember','summary'].includes(op.op))apply(op);
    if(switched&&!currentItems().size)throw Error('Missing replacement view');
    if(mode==='story'){
      composeStory(ops);
      if(ops.some(op=>['feed','link'].includes(op.op)))layoutStoryLinks();
      // The prepared travel already played; the model's copy of the same journey is skipped.
      const steps=ops.flatMap(op=>op.op==='sequence'&&!op.local?op.steps.filter(s=>!(s.action==='travel'&&localTravel.has(s.id))):[]);
      if(localPlay)await localPlay;
      if(steps.length){
        mark('playing');await playSequence(steps,mine.signal);
        if(ctl!==mine){mark('stopped');return;}
      }
    }
    if(plan?.topic&&(!boardTitle||plan.decision==='transition'))boardTitle=plan.topic.slice(0,40);
    if(batch[0].script&&waiting.length){
      if(mode==='story'&&ops.some(o=>o.op==='add'))
        await Promise.race([Promise.all([...items.values()].map(i=>i.ready)),delayStep(3000,mine.signal)]);
      await delayStep(plan?.decision==='listen'?150:850,mine.signal);
      if(ctl!==mine){mark('stopped');return;}
    }
    remember(spoken,ops);

    const intentional=['listen','hold','highlight','zoom_in','zoom_out','stop','revisit'].includes(plan?.decision);
    const transient=ops.some(o=>o.op==='sequence'&&o.steps.some(s=>items.has(s.id)&&s.action!=='wait')||
      o.op==='move'&&items.has(o.id)&&actions.includes(o.anim));
    if(!issue&&!intentional&&!transient&&priorVisual===JSON.stringify(canvasNow()))
      issue='The requested operation left the scene unchanged';
    if(issue&&local?.ops.length){
      $('decision').textContent='draw · from lesson prep';
      $('executionInfo').textContent='Drawn from lesson prep · model added nothing ('+issue+')';
      issue='';
    }else if(issue){
      $('decision').textContent=(plan?.decision||'draw')+(partial?' · partial drawing':' · no visual change');
      $('executionInfo').textContent=issue;
    }else{
      $('executionInfo').textContent=intentional?'':(transient?'Animation played':'Scene updated');
    }
    checkpoint(mine.before);
    mark(issue?(partial?'partial drawing':'no visual change'):revisited?'revisited':intentional?plan.decision:'done');
  }catch(e){
    if(!mine.signal.aborted)console.error('Teaching turn failed:',e);
    if(ctl===mine){restore(mine.before);directionStatus({decision:'failed',intent:'Previous scene restored: '+(e?.message||e)});}
    mark(mine.signal.aborted?'stopped':'failed');
  }finally{if(ctl===mine){ctl=null;updateReplay();work();}}
}
