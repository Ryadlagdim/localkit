// ===== Batch processor: run any single-file tool on many files, zip the results =====
(function(){
const fmtB=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
const safe=s=>s.replace(/[\\/:*?"<>|]+/g,'_');
function capture(){const res=[];let txt=null,msg='',prog=null;const el=document.createElement('div');
 const o={el,clear(){},msg(t){if(t)msg=t},text(t){txt=t},html(){},add(b,n){res.push({blob:b,name:n})},progress(p,l){prog&&prog(p,l)},progressStart(){},progressDone(){}};
 return{o,res,get txt(){return txt},get msg(){return msg},onProg(f){prog=f}}}
function eligible(){return LK.list.filter(t=>t.fileTool&&t.fo&&!t.fo.nofile&&!t.online&&t.n!=='Batch Processor')}
LK.add('Files','Batch Processor','Drop many files, pick a tool, run it on every file with per-file progress, then download all results as one ZIP.',()=>{
 const tools=eligible().sort((a,b)=>a.n.localeCompare(b.n));
 let files=[],results=[],running=false,formApi=null;
 const sel=h('select',{style:'max-width:100%'},...tools.map(t=>h('option',{value:t.n},t.cat+': '+t.n)));
 const filt=h('input',{placeholder:'Filter tools (e.g. compress, resize, pdf)',style:'width:220px'});
 filt.oninput=()=>{const q=filt.value.toLowerCase();[...sel.options].forEach(o=>o.hidden=q&&!o.textContent.toLowerCase().includes(q));const v=[...sel.options].find(o=>!o.hidden);if(v&&sel.selectedOptions[0].hidden){sel.value=v.value;sel.onchange()}};
 const inp=h('input',{type:'file',multiple:true});
 const info=h('div',{class:'out'}),optBox=h('div'),list=h('div',{class:'out',style:'margin-top:8px'}),help=h('p',{class:'out'});
 const prefix=h('input',{placeholder:'e.g. new-',style:'width:110px'}),suffix=h('input',{placeholder:'e.g. -small',style:'width:110px'}),numb=h('input',{type:'checkbox'}),keep=h('input',{type:'checkbox'});keep.checked=true;
 const together=h('input',{type:'checkbox'});const togL=h('label',{},'Give all files to the tool at once (for merge-type tools)');
 const run=h('button',{},'Run on all files'),zipB=h('button',{class:'sec',disabled:true},'Download all as ZIP'),stop=h('button',{class:'sec',disabled:true},'Stop');
 let cancel=false;
 const cur=()=>tools.find(t=>t.n===sel.value);
 function setTool(){const t=cur();if(!t)return;formApi=null;optBox.innerHTML='';
  const o=t.fo;formApi=window.__lkform?window.__lkform(o.opts||[]):null;
  help.textContent=t.d;if(formApi)optBox.append(formApi.el);
  const m=!!o.multi;togL.style.display=together.style.display=m?'':'none';if(!m)together.checked=false}
 sel.onchange=setTool;
 inp.onchange=()=>{files=[...inp.files];results=[];draw()};
 function draw(){info.textContent=files.length?files.length+' file'+(files.length>1?'s':'')+' ('+fmtB(files.reduce((a,f)=>a+f.size,0))+')':'No files chosen';
  list.innerHTML='';const rows=together.checked?[{name:'All '+files.length+' files together'}]:files;
  rows.forEach((f,i)=>{const r=results[i]||{};const bar=h('div',{class:'pbar',style:'margin:2px 0'},h('div',{class:'pfill',style:'width:'+(r.pct||0)*100+'%'}),h('span',{class:'plab'},r.label||'Waiting'));
   const row=h('div',{style:'border-bottom:1px solid var(--line,#ddd);padding:6px 0',class:'brow'},h('b',{},f.name),f.size!=null?' ('+fmtB(f.size)+')':'',bar);
   if(r.status)row.dataset.status=r.status;
   if(r.err)row.append(h('div',{style:'color:#c92a2a'},'Error: '+r.err));
   if(r.outs)r.outs.forEach(x=>{const a=h('a',{href:URL.createObjectURL(x.blob),download:x.name},x.name);row.append(h('div',{},a,' ('+fmtB(x.blob.size)+')'))});
   if(r.txt)row.append(h('div',{},'Text result saved as '+r.txtName));
   list.append(row)})}
 const upd=(i,p)=>{results[i]={...results[i],...p};
  const row=list.children[i];if(!row)return;const bar=row.querySelector('.pbar');bar.querySelector('.pfill').style.width=Math.round((results[i].pct||0)*100)+'%';bar.querySelector('.plab').textContent=results[i].label}
 function outName(orig,n,idx){let base=orig.replace(/\.[^.]+$/,''),ext=(orig.match(/\.[^.]+$/)||[''])[0];
  if(!keep.checked&&false)return orig;
  return safe(prefix.value+base+(numb.checked?'-'+String(idx+1).padStart(3,'0'):'')+suffix.value)+ext}
 run.onclick=async()=>{if(running)return;if(!files.length){info.textContent='Choose files first';return}
  const t=cur(),o=t.fo,opts=formApi?formApi.get():{};running=true;cancel=false;run.disabled=true;stop.disabled=false;zipB.disabled=true;await ensureCore();
  const jobs=together.checked?[files]:files.map(f=>[f]);results=jobs.map(()=>({label:'Waiting',pct:0}));draw();
  const names=new Set();
  for(let i=0;i<jobs.length;i++){if(cancel){upd(i,{label:'Stopped',status:'stopped'});continue}
   const c=capture();upd(i,{label:'Working...',pct:.05,status:'run'});c.onProg((p,l)=>upd(i,{pct:Math.max(.05,p),label:l||Math.round(p*100)+'%'}));
   const t0=performance.now();
   try{await o.run(jobs[i],{...opts},c.o);
    const outs=c.res.map(x=>{let n=x.name;const k=n.replace(/\.[^.]+$/,'');const ext=(n.match(/\.[^.]+$/)||[''])[0];
     n=safe(prefix.value+k+(numb.checked?'-'+String(i+1).padStart(3,'0'):'')+suffix.value)+ext;let b=n,j=2;while(names.has(n))n=b.replace(/(\.[^.]+)?$/,'-'+(j++)+'$1');names.add(n);return{blob:x.blob,name:n}});
    let txt=null,txtName=null;
    if(!outs.length&&c.txt!=null){txtName=safe((jobs[i][0].name).replace(/\.[^.]+$/,''))+'.txt';let b=txtName,j=2;while(names.has(txtName))txtName=b.replace('.txt','-'+(j++)+'.txt');names.add(txtName);txt=c.txt;outs.push({blob:new Blob([txt],{type:'text/plain'}),name:txtName})}
    if(!outs.length)throw Error(c.msg||'The tool produced no file');
    upd(i,{pct:1,label:'Done in '+((performance.now()-t0)/1000).toFixed(1)+' s',status:'ok',outs,txt,txtName});
   }catch(e){upd(i,{pct:1,label:'Failed',status:'err',err:e.message||String(e)})}
   draw()}
  running=false;run.disabled=false;stop.disabled=true;
  const ok=results.filter(r=>r.status=='ok').length,bad=results.filter(r=>r.status=='err').length;
  info.textContent=`${ok} of ${jobs.length} done${bad?`, ${bad} failed (the others are still in the ZIP)`:''}.`;
  zipB.disabled=!ok;
  if(bad){const rb=h('button',{class:'sec',style:'margin-left:8px',onclick:async()=>{rb.remove();const idx=results.map((r,i)=>r.status=='err'?i:-1).filter(i=>i>=0);const keepF=idx.map(i=>files[i]);const done=results.filter(r=>r.status=='ok');files=keepF;inp.value='';run.onclick&&0;info.textContent='Retrying '+keepF.length+' failed file(s). Press Run again.';results=[];draw()}},'Retry failed only');info.append(rb)}};
 stop.onclick=()=>{cancel=true;stop.disabled=true};
 zipB.onclick=async()=>{const z=new JSZip();results.forEach(r=>(r.outs||[]).forEach(x=>z.file(x.name,x.blob)));
  const b=await z.generateAsync({type:'blob',compression:'DEFLATE'},m=>{zipB.textContent='Zipping '+Math.round(m.percent)+'%'});zipB.textContent='Download all as ZIP';
  const a=h('a',{href:URL.createObjectURL(b),download:'localkit-batch.zip'});document.body.append(a);a.click();a.remove()};
 together.onchange=draw;
 setTool();draw();
 return h('div',{},help,h('div',{class:'row'},h('label',{},'Tool'),filt,sel),optBox,inp,info,
  h('div',{class:'row'},h('label',{},'Rename outputs: prefix'),prefix,h('label',{},'suffix'),suffix,h('label',{},'add 001, 002...'),numb,togL,together),
  h('div',{class:'row'},run,stop,zipB),list,
  h('p',{class:'out',style:'font-size:.82rem'},'Files are processed one after another in your browser; nothing is uploaded. Online-service tools are not offered here. Very large batches are limited by your device memory. Each file shows its own progress and error; one failure does not stop the rest.'))},
 {fileTool:false,kw:'batch bulk many multiple files convert compress resize merge zip all rename',also:['PDF','Images','Utilities']});
})();
