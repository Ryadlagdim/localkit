const $=(s,e=document)=>e.querySelector(s);
const h=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){if(k.startsWith('on'))e.addEventListener(k.slice(2),a[k]);else if(k==='html')e.innerHTML=a[k];else e.setAttribute(k,a[k])}c.flat().forEach(x=>e.append(x));return e};
const fmt=n=>{const fr=window.I18N&&I18N.lang==='fr',d=v=>String(v).replace('.',fr?',':'.');return n<1024?n+' '+(fr?'o':'B'):n<1048576?d((n/1024).toFixed(1))+' '+(fr?'Ko':'KB'):d((n/1048576).toFixed(2))+' '+(fr?'Mo':'MB')};
function dl(blob,name){const u=URL.createObjectURL(blob);return h('a',{href:u,download:name},'Download '+name)}
function result(box,blob,name,img){box.innerHTML='';box.append(dl(blob,name));if(img){box.append(h('br'));box.append(h('img',{class:'prev',src:URL.createObjectURL(blob)}))}}
const u8=async f=>new Uint8Array(await f.arrayBuffer());
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hashFile(f,alg){return hex(await crypto.subtle.digest(alg,await f.arrayBuffer()))}
// ---- detection by magic bytes then extension
async function detect(f){
 const b=await u8(f.slice(0,16)),s=String.fromCharCode(...b),ext=(f.name.split('.').pop()||'').toLowerCase();
 if(s.startsWith('%PDF'))return'pdf';
 if(ext=='svg')return'svg';
 if(['xlsx','xls','ods'].includes(ext))return'sheet';
 if(s.slice(4,8)=='ftyp'&&/hei|mif1|msf1/.test(s.slice(8,12)))return'heic';
 if(['mp3','wav','ogg','m4a','flac','aac','opus'].includes(ext))return'audio';if(['mp4','mov','webm','mkv','avi','m4v'].includes(ext))return'video';
 if(b[0]==0x89&&s.slice(1,4)=='PNG')return'image';if(b[0]==0xff&&b[1]==0xd8)return'image';
 if(s.startsWith('GIF8')||(s.startsWith('RIFF')&&s.slice(8,12)=='WEBP')||s.startsWith('BM'))return'image';
 if(s.startsWith('PK')&&['docx','xlsx','pptx','epub','odt'].includes(ext))return'office';
 if(s.startsWith('PK'))return'zip';
 if(f.type.startsWith('image/'))return'image';if(f.type.startsWith('audio/'))return'audio';if(f.type.startsWith('video/'))return'video';
 if(['json'].includes(ext))return'json';if(['csv','tsv'].includes(ext))return'csv';
 if(['txt','md','html','css','js','ts','php','py','xml','log','sql','yml','yaml','java','c','cpp'].includes(ext)||f.type.startsWith('text/'))return'text';
 return'binary';
}
let files=[],kinds=[];
async function setFiles(list){
 files=[...list];kinds=await Promise.all(files.map(detect));
 files.forEach((f,i)=>{window.AN&&AN.drop(kinds[i],f.name)});
 const box=$('#files');box.innerHTML='';
 files.forEach((f,i)=>box.append(h('div',{class:'card'},h('span',{class:'badge'},kinds[i].toUpperCase()),f.name,' ',h('span',{style:'color:var(--mut)'},fmt(f.size)+(f.type?' · '+f.type:'')))));
 renderActions();
}
function renderActions(){
 const A=$('#actions');A.innerHTML='';
 const g=h('div',{class:'grid'});A.append(g);
 const f=files[0],k=kinds[0];
 const pdfs=files.filter((_,i)=>kinds[i]=='pdf');
 const imgs=files.filter((_,i)=>kinds[i]=='image');
 if(pdfs.length>1)g.append(mergePdf(pdfs));
 if(k=='pdf'){g.append(splitPdf(f),extractPdf(f),rotatePdf(f),pdfInfo(f))}
 if(imgs.length)g.append(imgToPdf(imgs));
 if(imgs.length)g.append(batchImg(imgs));
 if(imgs.length>1)g.append(mergeImg(imgs));
 if(k=='image'){g.append(convertImg(f),resizeImg(f),filterImg(f))}
 if(k=='zip'||k=='office')g.append(zipList(f));
 if(k=='json')g.append(jsonTool(f));
 if(k=='csv')g.append(csvTool(f));
 if(k=='text'||k=='json'||k=='csv')g.append(textStats(f));
 if(k=='audio'||k=='video')g.append(mediaInfo(f,k));
 if(k=='video')g.append(videoFrame(f));
 if(k=='office')g.append(officeText(f));
 if(k=='text'||k=='json'||k=='csv')g.append(textToPdf(f));
 if(k=='binary')g.append(hexView(f));
 g.append(renameTool(f));
 if(files.length>1)g.append(zipAll());
 (window.extraActions||[]).forEach(fn=>fn(g,files,kinds));
 window.afterFiles&&window.afterFiles(files,kinds);
 g.append(hashTool(f),base64File(f));
}
function card(t,...c){const out=h('div',{class:'out'});return[h('div',{class:'card'},h('h3',{},t),...c,out),out]}
function mk(t,...c){const [el,out]=card(t,...c);el._out=out;return el}
function run(btn,out,fn){btn.onclick=async()=>{out.textContent='Working...';btn.disabled=true;try{await ensureCore();await fn()}catch(e){out.textContent='Error: '+e.message}btn.disabled=false}}
function parseRanges(str,n){const set=[];for(const part of str.split(',')){const m=part.trim().match(/^(\d+)(?:-(\d+))?$/);if(!m)continue;let a=+m[1],b=+(m[2]||m[1]);a=Math.max(1,a);b=Math.min(n,b);for(let i=a;i<=b;i++)set.push(i-1)}return set}
// ---- PDF
function splitPdf(f){const inp=h('input',{value:'1-2, 3',style:'width:180px'}),b=h('button',{},'Split into files (ZIP)'),b2=h('button',{class:'sec'},'Every page separate');
 const el=card('Split PDF',h('div',{class:'row'},h('label',{},'Groups of pages, comma separated'),inp),h('div',{class:'row'},b,b2));const out=el[1];
 const go=async(each)=>{const src=await PDFLib.PDFDocument.load(await u8(f));const n=src.getPageCount();
  const groups=each?[...Array(n).keys()].map(i=>String(i+1)):inp.value.split(',');const zip=new JSZip();
  for(const g of groups){const idx=parseRanges(g,n);if(!idx.length)continue;const d=await PDFLib.PDFDocument.create();(await d.copyPages(src,idx)).forEach(p=>d.addPage(p));zip.file(`${f.name.replace(/\.pdf$/i,'')}_${g.trim().replace(/\s/g,'')}.pdf`,await d.save())}
  result(out,await zip.generateAsync({type:'blob'}),'split.zip')};
 run(b,out,()=>go(false));run(b2,out,()=>go(true));return el[0]}
function extractPdf(f){const inp=h('input',{value:'1,3-4'}),b=h('button',{},'Extract / delete');const sel=h('select',{},h('option',{value:'keep'},'Keep these pages'),h('option',{value:'del'},'Delete these pages'));
 const el=card('Extract or delete pages',h('div',{class:'row'},inp,sel,b));run(b,el[1],async()=>{const src=await PDFLib.PDFDocument.load(await u8(f));const n=src.getPageCount();let idx=parseRanges(inp.value,n);if(sel.value=='del')idx=[...Array(n).keys()].filter(i=>!idx.includes(i));if(!idx.length)throw Error('No pages selected');
  const d=await PDFLib.PDFDocument.create();(await d.copyPages(src,idx)).forEach(p=>d.addPage(p));result(el[1],new Blob([await d.save()],{type:'application/pdf'}),'pages.pdf')});return el[0]}
function rotatePdf(f){const sel=h('select',{},...[90,180,270].map(v=>h('option',{value:v},v+'°'))),b=h('button',{},'Rotate all pages');const el=card('Rotate PDF',h('div',{class:'row'},sel,b));
 run(b,el[1],async()=>{const d=await PDFLib.PDFDocument.load(await u8(f));d.getPages().forEach(p=>p.setRotation(PDFLib.degrees((p.getRotation().angle+ +sel.value)%360)));result(el[1],new Blob([await d.save()],{type:'application/pdf'}),'rotated.pdf')});return el[0]}
function pdfInfo(f){const b=h('button',{class:'sec'},'Show info');const el=card('PDF info',b);run(b,el[1],async()=>{const d=await PDFLib.PDFDocument.load(await u8(f));const s=d.getPage(0).getSize();el[1].textContent=`Pages: ${d.getPageCount()}\nPage 1 size: ${Math.round(s.width)} x ${Math.round(s.height)} pt\nTitle: ${d.getTitle()||'-'}\nAuthor: ${d.getAuthor()||'-'}`});return el[0]}
function mergePdf(list){const b=h('button',{},'Merge '+list.length+' PDFs');const el=card('Merge PDFs',h('div',{},list.map(x=>x.name).join(' + ')),h('div',{class:'row'},b));
 run(b,el[1],async()=>{const d=await PDFLib.PDFDocument.create();for(const f of list){const s=await PDFLib.PDFDocument.load(await u8(f));(await d.copyPages(s,s.getPageIndices())).forEach(p=>d.addPage(p))}result(el[1],new Blob([await d.save()],{type:'application/pdf'}),'merged.pdf')});return el[0]}
function loadImg(f){return new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(Error('Cannot read image'));i.src=URL.createObjectURL(f)})}
const toBlob=(c,t,q)=>new Promise(r=>c.toBlob(r,t,q));
function imgToPdf(list){const b=h('button',{},'Create PDF from '+list.length+' image(s)');const el=card('Images to PDF',h('div',{class:'row'},b));
 run(b,el[1],async()=>{const d=await PDFLib.PDFDocument.create();for(const f of list){const im=await loadImg(f);const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);const png=new Uint8Array(await (await toBlob(c,'image/png')).arrayBuffer());const e=await d.embedPng(png);const p=d.addPage([im.width,im.height]);p.drawImage(e,{x:0,y:0,width:im.width,height:im.height})}result(el[1],new Blob([await d.save()],{type:'application/pdf'}),'images.pdf')});return el[0]}
// ---- Images
function convertImg(f){const sel=h('select',{},...['image/png','image/jpeg','image/webp'].map(t=>h('option',{value:t},t.split('/')[1].toUpperCase()))),q=h('input',{type:'range',min:.1,max:1,step:.05,value:.85}),b=h('button',{},'Convert / compress');
 const el=card('Convert & compress image',h('div',{class:'row'},sel,h('label',{},'Quality'),q,b));run(b,el[1],async()=>{const im=await loadImg(f);const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');if(sel.value=='image/jpeg'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(im,0,0);const bl=await toBlob(c,sel.value,+q.value);result(el[1],bl,f.name.replace(/\.\w+$/,'')+'.'+sel.value.split('/')[1].replace('jpeg','jpg'),true);el[1].append(`\n${fmt(f.size)} -> ${fmt(bl.size)}`)});return el[0]}
function resizeImg(f){const w=h('input',{type:'number',value:800,style:'width:90px'}),b=h('button',{},'Resize (keep ratio)');const el=card('Resize image',h('div',{class:'row'},h('label',{},'Width px'),w,b));
 run(b,el[1],async()=>{const im=await loadImg(f);const c=document.createElement('canvas');c.width=+w.value;c.height=Math.round(im.height*c.width/im.width);c.getContext('2d').drawImage(im,0,0,c.width,c.height);result(el[1],await toBlob(c,'image/png'),'resized.png',true)});return el[0]}
function filterImg(f){const sel=h('select',{},...['grayscale','invert','sepia','blur'].map(v=>h('option',{},v))),b=h('button',{},'Apply');const el=card('Image filter',h('div',{class:'row'},sel,b));
 run(b,el[1],async()=>{const im=await loadImg(f);const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.filter=sel.value=='blur'?'blur(4px)':sel.value+'(1)';x.drawImage(im,0,0);result(el[1],await toBlob(c,'image/png'),'filtered.png',true)});return el[0]}

const PRESETS={'Web (1280px, q80)':{w:1280,q:.8,t:'image/jpeg'},'WhatsApp (1600px, q70)':{w:1600,q:.7,t:'image/jpeg'},'Instagram square (1080)':{w:1080,h:1080,q:.9,t:'image/jpeg'},'LinkedIn post (1080x1350)':{w:1080,h:1350,q:.9,t:'image/jpeg'},'Passport 413x531':{w:413,h:531,q:.95,t:'image/jpeg'},'Thumbnail (200px, WebP)':{w:200,q:.8,t:'image/webp'},'Tiny file (800px, q50)':{w:800,q:.5,t:'image/jpeg'}};
function batchImg(list){const sel=h('select',{},...Object.keys(PRESETS).map(k=>h('option',{},k))),b=h('button',{},'Apply to '+list.length+' image(s)');
 const el=card('Photo presets: compress & resize',h('div',{class:'row'},h('label',{},'Profile'),sel,b));
 run(b,el[1],async()=>{const p=PRESETS[sel.value],z=new JSZip();let before=0,after=0;
  for(const f of list){const im=await loadImg(f);let w=p.w,hh=p.h||Math.round(im.height*p.w/im.width);if(im.width<w&&!p.h){w=im.width;hh=im.height}
   const c=document.createElement('canvas');c.width=w;c.height=hh;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,hh);
   const sc=p.h?Math.max(w/im.width,hh/im.height):w/im.width;const dw=im.width*sc,dh=im.height*sc;x.drawImage(im,(w-dw)/2,(hh-dh)/2,dw,dh);
   const bl=await toBlob(c,p.t,p.q);before+=f.size;after+=bl.size;z.file(f.name.replace(/\.\w+$/,'')+'.'+p.t.split('/')[1].replace('jpeg','jpg'),bl)}
  result(el[1],list.length==1?await z.files[Object.keys(z.files)[0]].async('blob'):await z.generateAsync({type:'blob'}),list.length==1?Object.keys(z.files)[0]:'photos.zip',list.length==1);
  el[1].append(`\n${fmt(before)} -> ${fmt(after)}`)});return el[0]}
function mergeImg(list){const dir=h('select',{},h('option',{value:'v'},'Vertical'),h('option',{value:'hz'},'Horizontal'),h('option',{value:'g'},'Grid (2 columns)')),b=h('button',{},'Merge into one image');
 const el=card('Merge photos into one image',h('div',{class:'row'},dir,b));
 run(b,el[1],async()=>{const ims=await Promise.all(list.map(loadImg));const W=600;let c=document.createElement('canvas'),x;
  if(dir.value=='v'){const hs=ims.map(i=>Math.round(i.height*W/i.width));c.width=W;c.height=hs.reduce((a,b)=>a+b,0);x=c.getContext('2d');let y=0;ims.forEach((i,k)=>{x.drawImage(i,0,y,W,hs[k]);y+=hs[k]})}
  else if(dir.value=='hz'){const H=600,ws=ims.map(i=>Math.round(i.width*H/i.height));c.height=H;c.width=ws.reduce((a,b)=>a+b,0);x=c.getContext('2d');let p=0;ims.forEach((i,k)=>{x.drawImage(i,p,0,ws[k],H);p+=ws[k]})}
  else{const cw=500,rows=[];for(let i=0;i<ims.length;i+=2)rows.push(ims.slice(i,i+2));const rh=rows.map(r=>Math.max(...r.map(i=>Math.round(i.height*cw/i.width))));c.width=cw*2;c.height=rh.reduce((a,b)=>a+b,0);x=c.getContext('2d');let y=0;rows.forEach((r,ri)=>{r.forEach((i,k)=>x.drawImage(i,k*cw,y,cw,Math.round(i.height*cw/i.width)));y+=rh[ri]})}
  result(el[1],await toBlob(c,'image/png'),'merged.png',true)});return el[0]}
async function openCamera(){const m=h('div',{class:'card'}),v=h('video',{autoplay:'',playsinline:'',style:'width:100%;max-height:320px'}),snap=h('button',{},'Take photo'),stop=h('button',{class:'sec'},'Close'),shots=[];
 try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});v.srcObject=s;
 snap.onclick=()=>{const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);c.toBlob(bl=>{shots.push(new File([bl],'photo'+(shots.length+1)+'.jpg',{type:'image/jpeg'}));setFiles(shots)},'image/jpeg',.92)};
 stop.onclick=()=>{s.getTracks().forEach(t=>t.stop());m.remove()};m.append(h('h3',{},'Camera'),v,h('div',{class:'row'},snap,stop));$('#files').before(m)}catch(e){alert('Camera not available: '+e.message)}}

function videoFrame(f){const t=h('input',{type:'number',value:1,step:.1,style:'width:80px'}),b=h('button',{},'Save frame as PNG');const el=card('Video: grab a frame',h('div',{class:'row'},h('label',{},'At second'),t,b));
 run(b,el[1],async()=>{const v=h('video',{src:URL.createObjectURL(f),muted:''});await new Promise(r=>{v.onloadedmetadata=r});v.currentTime=Math.min(+t.value,v.duration);await new Promise(r=>{v.onseeked=r});const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);result(el[1],await toBlob(c,'image/png'),'frame.png',true)});return el[0]}
function officeText(f){const b=h('button',{},'Extract text');const el=card('Document text (docx/xlsx/pptx)',h('div',{class:'row'},b));
 run(b,el[1],async()=>{const z=await JSZip.loadAsync(f);let out='';const names=Object.keys(z.files).filter(n=>/word\/document\.xml|ppt\/slides\/slide\d+\.xml|xl\/sharedStrings\.xml|content\.xml/.test(n));
  for(const n of names){const x=await z.files[n].async('string');out+=x.replace(/<\/(w:p|a:p|si)>/g,'\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')+'\n'}
  if(!out.trim())throw Error('No readable text found');result(el[1],new Blob([out]),'text.txt')});return el[0]}
function textToPdf(f){const b=h('button',{},'Convert to PDF');const el=card('Text to PDF',h('div',{class:'row'},b));
 run(b,el[1],async()=>{const t=(await f.text()).replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]/g,'?'),d=await PDFLib.PDFDocument.create(),fn=await d.embedFont(PDFLib.StandardFonts.Courier),W=595,H=842,L=80;let p=d.addPage([W,H]),y=H-50;
  for(const raw of t.split('\n')){const parts=raw.match(/.{1,80}/g)||[''];for(const ln of parts){if(y<50){p=d.addPage([W,H]);y=H-50}p.drawText(ln.replace(/\t/g,'  '),{x:40,y,size:9,font:fn});y-=12}}
  result(el[1],new Blob([await d.save()],{type:'application/pdf'}),f.name.replace(/\.\w+$/,'')+'.pdf')});return el[0]}
function hexView(f){const b=h('button',{class:'sec'},'Show first 256 bytes');const el=card('Hex view (unknown file type)',b);run(b,el[1],async()=>{const a=await u8(f.slice(0,256));let o='';for(let i=0;i<a.length;i+=16){const r=[...a.slice(i,i+16)];o+=i.toString(16).padStart(4,'0')+'  '+r.map(x=>x.toString(16).padStart(2,'0')).join(' ').padEnd(48)+' '+r.map(x=>x>31&&x<127?String.fromCharCode(x):'.').join('')+'\n'}el[1].textContent=o});return el[0]}
function renameTool(f){const i=h('input',{value:f.name}),b=h('button',{class:'sec'},'Save copy');const el=card('Rename / change extension',h('div',{class:'row'},i,b));run(b,el[1],async()=>{result(el[1],f,i.value)});return el[0]}
// ---- zip
function zipList(f){const b=h('button',{},'List contents'),b2=h('button',{class:'sec'},'Extract all (re-zip)');const el=card('Archive contents',h('div',{class:'row'},b));
 run(b,el[1],async()=>{const z=await JSZip.loadAsync(f);el[1].textContent='';Object.values(z.files).forEach(e=>el[1].append(e.name+(e.dir?'':'')+'\n'));});return el[0]}
function zipAll(){const b=h('button',{},'Zip all '+files.length+' files');const el=card('Zip files together',h('div',{class:'row'},b));run(b,el[1],async()=>{const z=new JSZip();files.forEach(f=>z.file(f.name,f));result(el[1],await z.generateAsync({type:'blob',compression:'DEFLATE'}),'files.zip')});return el[0]}
// ---- text
function jsonTool(f){const b=h('button',{},'Prettify'),b2=h('button',{class:'sec'},'Minify');const el=card('JSON',h('div',{class:'row'},b,b2));
 const go=m=>async()=>{const o=JSON.parse(await f.text());result(el[1],new Blob([JSON.stringify(o,null,m?0:2)]),'out.json')};run(b,el[1],go(0));run(b2,el[1],go(1));return el[0]}
function csvTool(f){const b=h('button',{},'Convert to JSON');const el=card('CSV',h('div',{class:'row'},b));
 run(b,el[1],async()=>{const t=(await f.text()).trim().split(/\r?\n/),sep=f.name.endsWith('.tsv')?'\t':',',hd=t[0].split(sep);const o=t.slice(1).map(l=>{const c=l.split(sep);return Object.fromEntries(hd.map((k,i)=>[k.trim(),c[i]]))});result(el[1],new Blob([JSON.stringify(o,null,2)]),'data.json')});return el[0]}
function textStats(f){const b=h('button',{class:'sec'},'Count');const el=card('Text stats',b);run(b,el[1],async()=>{const t=await f.text();el[1].textContent=`Characters: ${t.length}\nWords: ${(t.match(/\S+/g)||[]).length}\nLines: ${t.split('\n').length}`});return el[0]}
function mediaInfo(f,k){const el=card(k+' preview');const m=h(k=='audio'?'audio':'video',{controls:'',src:URL.createObjectURL(f),style:'width:100%;max-height:260px'});el[0].insertBefore(m,el[1]);return el[0]}
function hashTool(f){const sel=h('select',{},...['SHA-256','SHA-1','SHA-512'].map(v=>h('option',{},v))),b=h('button',{class:'sec'},'Compute');const el=card('File checksum',h('div',{class:'row'},sel,b));run(b,el[1],async()=>{el[1].textContent=await hashFile(f,sel.value)});return el[0]}
function base64File(f){const b=h('button',{class:'sec'},'To Base64');const el=card('Base64 encode',b);run(b,el[1],async()=>{const s=await new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result.split(',')[1]);x.readAsDataURL(f)});result(el[1],new Blob([s]),f.name+'.b64.txt')});return el[0]}
// ---- standalone tools
const T={};
T['QR basic']=()=>{const t=h('textarea',{style:'min-height:70px'}),sz=h('input',{type:'number',value:300,style:'width:80px'}),fg=h('input',{type:'color',value:'#000000'}),bg=h('input',{type:'color',value:'#ffffff'}),b=h('button',{},'Generate'),out=h('div',{class:'out'});t.value='https://example.com';
 const go=()=>{const q=qrcode(0,'M');q.addData(t.value||' ');q.make();const n=q.getModuleCount(),s=+sz.value,m=Math.floor(s/(n+8)),px=m*(n+8),c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');x.fillStyle=bg.value;x.fillRect(0,0,px,px);x.fillStyle=fg.value;for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+4)*m,(r+4)*m,m,m);c.toBlob(bl=>{out.innerHTML='';out.append(h('img',{class:'prev',src:URL.createObjectURL(bl),style:'background:#fff'}),h('br'),dl(bl,'qr.png'))})};
 b.onclick=go;return h('div',{class:'card'},h('h3',{},'QR code generator (text, link, WiFi...)'),t,h('div',{class:'row'},h('label',{},'Size'),sz,h('label',{},'Color'),fg,bg,b),out)};
T['Password']=()=>{const n=h('input',{type:'number',value:20,style:'width:70px'}),sy=h('input',{type:'checkbox',checked:''}),o=h('div',{class:'out',style:'font-size:18px'}),b=h('button',{},'Generate');
 b.onclick=()=>{const cs='abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'+(sy.checked?'!@#$%^&*-_=+?':'');const a=crypto.getRandomValues(new Uint32Array(+n.value));o.textContent=[...a].map(v=>cs[v%cs.length]).join('')};b.click();
 return h('div',{class:'card'},h('h3',{},'Password generator'),h('div',{class:'row'},h('label',{},'Length'),n,h('label',{},'Symbols'),sy,b),o)};
T['Text tools']=()=>{const t=h('textarea'),o=h('div',{class:'out'}),ops={'Base64 encode':s=>btoa(unescape(encodeURIComponent(s))),'Base64 decode':s=>decodeURIComponent(escape(atob(s))),'URL encode':encodeURIComponent,'URL decode':decodeURIComponent,'JSON prettify':s=>JSON.stringify(JSON.parse(s),null,2),'UPPERCASE':s=>s.toUpperCase(),'lowercase':s=>s.toLowerCase(),'Slugify':s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),'Count words':s=>(s.match(/\S+/g)||[]).length+' words, '+s.length+' chars'};
 const row=h('div',{class:'row'});for(const k in ops)row.append(h('button',{class:'sec',onclick:()=>{try{o.textContent=ops[k](t.value)}catch(e){o.textContent='Error: '+e.message}}},k));
 return h('div',{class:'card'},h('h3',{},'Text & code tools'),t,row,o)};
T['Hash text']=()=>{const t=h('textarea'),o=h('div',{class:'out'}),row=h('div',{class:'row'});for(const a of['SHA-1','SHA-256','SHA-512'])row.append(h('button',{class:'sec',onclick:async()=>{o.textContent=hex(await crypto.subtle.digest(a,new TextEncoder().encode(t.value)))}},a));return h('div',{class:'card'},h('h3',{},'Hash text'),t,row,o)};
T['Color']=()=>{const c=h('input',{type:'color',value:'#6c8cff'}),o=h('div',{class:'out'}),u=()=>{const v=c.value,r=parseInt(v.slice(1,3),16),g=parseInt(v.slice(3,5),16),b=parseInt(v.slice(5,7),16);o.textContent=`${v}\nrgb(${r}, ${g}, ${b})`};c.oninput=u;u();return h('div',{class:'card'},h('h3',{},'Color converter'),c,o)};
T['Unix time']=()=>{const i=h('input',{value:Math.floor(Date.now()/1e3)}),o=h('div',{class:'out'}),u=()=>{const d=new Date(+i.value*1e3);o.textContent=isNaN(d)?'Invalid':d.toISOString()+'\n'+d.toString()};i.oninput=u;u();return h('div',{class:'card'},h('h3',{},'Timestamp to date'),i,o)};
window.T=T;window.card=card;window.run=run;window.h=h;window.result=result;window.u8=u8;window.fmt=fmt;window.loadImg=loadImg;window.toBlob=toBlob;window.mk=mk;
const tabs=$('#tabs'),tl=$('#tools');
function show(n){[...tabs.children].forEach(x=>x.classList.toggle('on',x.textContent==n));tl.innerHTML='';tl.append(T[n]())}
window.initTabs=()=>{tabs.innerHTML='';for(const n in T)if(n!='QR basic')tabs.append(h('button',{class:'tab',onclick:()=>show(n)},n));show('QR code')};
const drop=$('#drop'),fi=$('#fi');drop.onclick=()=>fi.click();drop.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();fi.click()}};fi.onchange=()=>setFiles(fi.files);
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');setFiles(e.dataTransfer.files)};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{if(e.target!==drop&&!drop.contains(e.target)){e.preventDefault();setFiles(e.dataTransfer.files)}});
window.__setFiles=setFiles;

$('#camBtn').onclick=openCamera;
