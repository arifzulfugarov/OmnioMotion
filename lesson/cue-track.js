// Interim transcripts replace one another. Only final results extend the history.
function cueTrack(cues) {
  let index=0, committed=[], consumed=0;
  const tokens=text=>text.toLowerCase().match(/[\p{L}\p{N}_]+/gu)||[];
  const phrases=cues.map(c=>tokens(c.phrase));

  function locate(words,phrase){
    for(let i=consumed;i<=words.length-phrase.length;i++){
      if(phrase.every((word,j)=>words[i+j]===word||
        (word==='and'&&words[i+j]==='an'&&phrase.length>1)))return i+phrase.length;
    }
    return -1;
  }
  function hear(text,final=true){
    const words=committed.concat(tokens(text)), matches=[];
    while(index<cues.length){
      let end=locate(words,phrases[index]);
      // A missed cue should not stall the lesson. Catch up only on a distinctive
      // confirmed phrase nearby, including the drawings it depends on.
      let found=index;
      if(final&&end<0){
        for(let i=index+1;i<Math.min(index+3,cues.length);i++){
          if(phrases[i].length<3)continue;
          end=locate(words,phrases[i]);
          if(end>=0){found=i;break;}
        }
      }
      if(end<0)break;
      consumed=end;
      while(index<=found)matches.push(cues[index++]);
    }
    if(final){
      committed=words.slice(consumed).slice(-10);
      consumed=0;
    }
    return matches;
  }
  function advance(){
    committed=[];consumed=0;
    if(index<cues.length)return [cues[index++]];
    return [];
  }
  return {hear,advance,get index(){return index;},get next(){return cues[index];}};
}
