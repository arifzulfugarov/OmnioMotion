let stopRecognition=()=>{},micOn=()=>false;
function refreshMic(){
  const session=typeof scripted==='undefined'?null:scripted;
  $('mic').textContent=micOn()?'Stop mic':session?.active?'Start teaching':
    session?.prepared?'Start script & mic':'Start freeform mic';
}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!SR){$('mic').hidden=true;}else{const rec=new SR();rec.lang='en-US';rec.continuous=true;let on=false;
  micOn=()=>on;
  stopRecognition=()=>{on=false;rec.abort();refreshMic();};
  rec.interimResults=true;
  rec.onresult=e=>{
    const pending=[];
    for(let i=0;i<e.results.length;i++){
      const result=e.results[i],words=result[0].transcript;
      if(!result.isFinal)pending.push(words);
      else if(i>=e.resultIndex)say(words);
    }
    if(typeof scripted!=='undefined'&&scripted.active)return scripted.hear(pending.join(' '),false);
    if(!lessonKit){previewSolarSpeech(pending.join(' '));previewWaterSpeech(pending.join(' '));}
    else kitPreview(pending.join(' '));
  };
  // The browser's recognizer streams audio to the browser vendor's speech service.
  const micHelp={
    network:'the browser could not reach its speech service. Use Google Chrome (Brave and some other browsers do not support it) and check VPN or firewall settings. You can still type.',
    'not-allowed':'microphone access is blocked. Allow it from the icon in the address bar, then try again.',
    'service-not-allowed':'speech recognition is disabled in this browser. Use Google Chrome, or type instead.',
    'audio-capture':'no microphone was found. Check your input device in system settings.'
  };
  rec.onerror=e=>{if(e.error!=='no-speech'&&e.error!=='aborted'){on=false;card('Microphone: '+(micHelp[e.error]||e.error)).set('failed');}};
  rec.onend=()=>{previewSolarSpeech('');previewWaterSpeech('');if(on)rec.start();else refreshMic();};
  $('mic').onclick=()=>{
    if(on){on=false;rec.stop();return;}
    if(typeof scripted!=='undefined'&&scripted.prepared)scripted.start();
    rec.start();on=true;refreshMic();
  };
  refreshMic();
}
