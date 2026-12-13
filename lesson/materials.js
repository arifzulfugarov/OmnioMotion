// Local text retrieval. No PDF bytes, page renderings or image assets in model requests.
const materials=(()=>{
  let library=null,db=null,index=[],frequency=new Map(),busy=false;
  const el=id=>document.getElementById(id);
  const status=msg=>el('pdfStatus').textContent=msg;
  const stop=new Set('the this that there here now how what our with from into will and are you show let can about please draw then when where for why was its would have has which their'.split(' '));
  const terms=text=>new Set((text.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[])
    .filter(w=>!stop.has(w)&&w.length>1).map(w=>w.replace(/^([a-z]{4,}[^s])s$/,'$1')));
  function buildIndex(){
    index=[];frequency.clear();
    library?.pages.forEach((text,i)=>{
      const words=text.split(/\s+/).filter(Boolean);
      for(let j=0;j<words.length;j+=75){
        const excerpt=words.slice(j,j+95).join(' ').slice(0,800);
        const keys=terms(excerpt);
        index.push({page:i+1,excerpt,keys});
        for(const key of keys)frequency.set(key,1+(frequency.get(key)||0));
        if(j+95>=words.length)break;
      }
    });
  }
  function query(said,recent=[]){
    if(!library?.enabled||!index.length)return [];
    const current=terms(said),prior=terms(recent.slice(-2).join(' '));
    const weight=k=>Math.log(1+index.length/(frequency.get(k)||1));
    const ranked=index.map(({keys,page,excerpt})=>{
      let score=0,context=0;
      for(const k of current)if(keys.has(k))score+=weight(k);
      for(const k of prior)if(keys.has(k))context+=weight(k);
      return {page,excerpt,score:score?score+.2*context:0};
    }).filter(p=>p.score>0).sort((a,b)=>b.score-a.score);
    const matches=[];
    for(const {page,excerpt} of ranked){
      if(!matches.some(p=>p.page===page))matches.push({page,excerpt});
      if(matches.length===3)break;
    }
    return matches;
  }
  function update(){
    el('pdfOpen').textContent=library?.enabled?'PDF context on':'Lesson PDF';
    el('pdfLibrary').hidden=!library;
    el('pdfName').textContent=library?library.name+' · '+library.pages.length+' pages':'';
    el('pdfShare').checked=!!library?.enabled;
    el('pdfPage').replaceChildren(...(library?.pages||[]).map((text,i)=>new Option('Page '+(i+1),i)));
    el('pdfText').textContent=library?.pages.find(Boolean)||'';
    if(library)el('pdfPage').value=String(library.pages.findIndex(Boolean));
  }
  function store(action){
    return new Promise((resolve,reject)=>{
      if(!db)return reject(Error('Local library unavailable'));
      const tx=db.transaction('lessons','readwrite'),req=action(tx.objectStore('lessons'));
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  async function persist(){
    const current=library;
    try{await store(s=>current?s.put(current,'active'):s.delete('active'));}
    catch{status('Browser storage unavailable. Changes apply only to this session.');}
  }
  async function init(){
    try{
      db=await new Promise((resolve,reject)=>{
        const req=indexedDB.open('livepen.materials',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('lessons');
        req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
      });
      const saved=await store(s=>s.get('active'));
      if(saved&&!library&&!busy){
        library={name:saved.name,pages:saved.pages.map(p=>typeof p==='string'?p:p.text||''),enabled:saved.enabled===true};
        buildIndex();update();
      }
    }catch{status('Local storage is unavailable. You can still prepare a PDF for this session.');}
  }
  async function prepare(file){
    if(!file||busy)return;
    busy=true;el('pdfFile').disabled=true;el('pdfLibrary').hidden=true;
    let pdf;
    try{
      status('Reading PDF locally…');
      const engine=await import('/pdf.min.mjs');
      engine.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
      pdf=await engine.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useWasm:false,useWorkerFetch:false}).promise;
      const pages=[];
      for(let number=1;number<=pdf.numPages;number++){
        status('Indexing page '+number+' of '+pdf.numPages+'…');
        const page=await pdf.getPage(number),content=await page.getTextContent();
        pages.push(content.items.map(i=>i.str+(i.hasEOL?'\n':' ')).join('').trim());
        page.cleanup();
      }
      if(!pages.some(Boolean))throw Error('No readable text. Choose a PDF with selectable text.');
      library={name:file.name,pages,enabled:false};
      buildIndex();update();status(pages.filter(Boolean).length+' pages with text. Enable context below to use this PDF.');
      await persist();
    }catch(e){status(e.message);update();}
    finally{busy=false;el('pdfFile').disabled=false;el('pdfFile').value='';if(pdf)await pdf.destroy();}
  }
  el('pdfOpen').onclick=()=>el('pdfDialog').showModal();
  el('pdfFile').onchange=e=>prepare(e.target.files[0]);
  el('pdfPage').onchange=e=>{el('pdfText').textContent=library.pages[+e.target.value]||'No selectable text on this page.';};
  el('pdfShare').onchange=e=>{
    library.enabled=e.target.checked;update();status(library.enabled?'Context enabled.':'Context disabled.');persist();
  };
  el('pdfForget').onclick=async()=>{
    library=null;buildIndex();update();status('PDF context removed.');await persist();
  };
  init();
  return {query};
})();
