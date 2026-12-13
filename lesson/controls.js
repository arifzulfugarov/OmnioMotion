$('text').onkeydown=e=>{if(e.key==='Enter'){say(e.target.value);e.target.value='';}};
function showStyle(){
  const lesson=mode!=='story';
  $('stage').style.display=lesson?'none':'';
  board.show(lesson,mode==='graph');
  $('example').hidden=scripted.active;
  $('viewName').textContent=canvasNow().length?'Showing '+views[mode]:'';
  $('text').placeholder=$('style').value==='auto'?'Describe what you’re teaching or ask a follow-up':'Next explanation · '+views[$('style').value];
}
$('style').onchange=showStyle;
$('example').onchange=()=>{
  const key=$('example').value;if(!key)return;
  cancel();const before=snapshot();
  freshBoard(({cycle:'graph',fraction:'math',compare:'comparison'})[key]||'explain',$('example').selectedOptions[0].text);
  showStyle();
  const ops=examples[key].map(n=>({op:'add',...n}));
  ops.forEach(op=>apply(op));remember($('example').selectedOptions[0].text,ops);
  $('example').value='';checkpoint(before);
};
$('stop').onclick=()=>{
  scripted.stop();cancel();resetCamera();
  if(mode==='story'){
    $('stage').pauseAnimations();
    for(const i of items.values()){i.speed=0;i.flight?.cancel();clearTimeout(i.timer);i.anim='still';motion(i,'still');}
  }else board.freeze();
  directionStatus({decision:'stop',view:mode,intent:'Playback stopped'});save();
};
function resetBoard(){
  cancel();clearCanvas();pages=[null];pageIndex=0;boardTitle='';undoStack.length=0;memory={summary:'',recent:[],entities:[]};
  $('queue').replaceChildren();displayMemory();
  $('style').value='auto';mode='explain';showStyle();directionStatus({decision:'listen',intent:'Waiting for narration'});
}
$('new').onclick=()=>{
  resetBoard();
  try{localStorage.removeItem(storageKey);$('saved').textContent='Autosaves on this browser';}
  catch{$('saved').textContent='Could not clear browser storage';}
};
$('undo').onclick=()=>{
  const pending=!!ctl;cancel();
  if(!pending&&undoStack.length){restore(undoStack.pop());save();}
};
$('allBoards').onclick=openOverview;
bindBoardControls();
initPrep();
scripted.bind();
$('style').value='auto';showStyle();boardMenu();
try{
  for(const [key,name] of [['story','Story'],['lesson','Explain'],['graph','Graph']]){
    const old='livepen.'+key+'.v1';
    if(localStorage.getItem(old)){$('legacy').add(new Option(name,old));$('legacy').hidden=false;}
  }
  const raw=localStorage.getItem(storageKey);
  if(raw){restore(raw);$('saved').textContent='Restored from this browser';}
}catch{$('saved').textContent='Saved lesson unavailable';}
$('legacy').onchange=()=>{
  const key=$('legacy').value;if(!key)return;
  cancel();const before=snapshot();
  try{restore(localStorage.getItem(key));checkpoint(before);$('queue').replaceChildren();}
  catch{restore(before);$('saved').textContent='Earlier lesson unavailable';}
  $('legacy').value='';
};
