const loadScript=src=>new Promise((r,j)=>{if(document.querySelector(`script[src="${src}"]`))return r();const s=document.createElement('script');s.src=src;s.onload=r;s.onerror=()=>j(Error('Cannot load '+src));document.head.append(s)});
// ---------- ffmpeg
let FF=null;
async function ff(out){
 if(FF)return FF;
 await loadScript('lib/ffmpeg/ffmpeg.js');
 out.textContent='Loading media engine (31 MB, first time only)...';
 const f=new FFmpegWASM.FFmpeg();
 const abs=p=>new URL(p,location.href).href;
 await f.load({coreURL:abs('lib/ffmpeg/ffmpeg-core.js'),wasmURL:abs('lib/ffmpeg/ffmpeg-core.wasm')});
 FF=f;return f}
function badFF(f){try{f.terminate()}catch(e){}FF=null}
async function runFF(file,args,outName,out,mime){
 const f=await ff(out);const inName='in_'+file.name.replace(/[^\w.]/g,'_');
 window.__ffOut=out;if(!f.__p){f.__p=1;f.on('progress',({progress})=>{if(window.__ffOut&&window.__ffBusy)setBar(window.__ffOut,Math.max(0,Math.min(1,progress)))})}window.__ffBusy=true;setBar(out,0);
 await f.writeFile(inName,new Uint8Array(await file.arrayBuffer()));
 const code=await f.exec(['-i',inName,...args,outName]);window.__ffBusy=false;
 if(code!==0){await f.deleteFile(inName).catch(()=>{});badFF(f);throw Error('ffmpeg failed (exit '+code+')')}
 const data=await f.readFile(outName);await f.deleteFile(inName).catch(()=>{});await f.deleteFile(outName).catch(()=>{});
 const bl=new Blob([data.buffer],{type:mime});result(out,bl,outName,mime.startsWith('image'));
 out.append(`\n${fmt(file.size)} -> ${fmt(bl.size)}`);
 if(mime.startsWith('video')||mime.startsWith('audio')){const m=h(mime.startsWith('video')?'video':'audio',{controls:'',src:URL.createObjectURL(bl),style:'width:100%;max-height:220px;margin-top:8px'});out.append(m)}}
const VIDF={'MP4 (H.264)':['-c:v','libx264','-preset','ultrafast','-c:a','aac','mp4','video/mp4'],'WebM (VP8)':['-c:v','libvpx','-b:v','1M','-c:a','libvorbis','webm','video/webm'],'GIF':['-vf','fps=10,scale=480:-1','-an','gif','image/gif']};
const AUDF={'MP3':['-c:a','libmp3lame','-q:a','4','mp3','audio/mpeg'],'WAV':['-c:a','pcm_s16le','wav','audio/wav'],'OGG':['-c:a','libvorbis','-q:a','4','ogg','audio/ogg']};
function fmtSel(o){return h('select',{},...Object.keys(o).map(k=>h('option',{},k)))}
function setBar(out,pct,label){let bar=out.querySelector('.pbar');if(!bar){bar=h('div',{class:'pbar'},h('div',{class:'pfill'}),h('span',{class:'plab'}));out.append(bar)}bar.querySelector('.pfill').style.width=Math.round(pct*100)+'%';bar.querySelector('.plab').textContent=label||Math.round(pct*100)+'%'}
window.setBar=setBar;
function ffTools(g,files,kinds){
 const f=files[0],k=kinds[0];if(k!='video'&&k!='audio')return;
 const F=k=='video'?VIDF:AUDF;
 {const sel=fmtSel(F),b=h('button',{},'Convert'),[el,out]=card('Convert '+k,h('div',{class:'row'},sel,b));
  run(b,out,()=>{const a=F[sel.value],n=a.length;return runFF(f,a.slice(0,n-2),'output.'+a[n-2],out,a[n-1])});g.append(el)}
 {const s=h('input',{type:'number',value:0,min:0,step:.5,style:'width:80px'}),d=h('input',{type:'number',value:10,min:.5,step:.5,style:'width:80px'}),b=h('button',{},'Trim'),[el,out]=card('Trim '+k,h('div',{class:'row'},h('label',{},'Start (s)'),s,h('label',{},'Length (s)'),d,b));
  run(b,out,()=>runFF(f,['-ss',s.value,'-t',d.value,...(k=='video'?['-c:v','libx264','-preset','ultrafast','-c:a','aac']:['-c:a','libmp3lame'])],k=='video'?'trimmed.mp4':'trimmed.mp3',out,k=='video'?'video/mp4':'audio/mpeg'));g.append(el)}
 if(k=='video'){
  {const q=h('select',{},h('option',{value:'30'},'Light (CRF 30)'),h('option',{value:'35'},'Strong (CRF 35)'),h('option',{value:'40'},'Max (CRF 40)')),sc=h('select',{},h('option',{value:'-2:-2'},'Keep size'),h('option',{value:'-2:720'},'720p'),h('option',{value:'-2:480'},'480p')),b=h('button',{},'Compress'),[el,out]=card('Compress video',h('div',{class:'row'},q,sc,b));
   run(b,out,()=>runFF(f,['-c:v','libx264','-preset','ultrafast','-crf',q.value,'-vf','scale='+sc.value,'-c:a','aac','-b:a','96k'],'compressed.mp4',out,'video/mp4'));g.append(el)}
  {const b=h('button',{},'Extract MP3'),[el,out]=card('Extract audio',h('div',{class:'row'},b));
   run(b,out,()=>runFF(f,['-vn','-c:a','libmp3lame','-q:a','3'],'audio.mp3',out,'audio/mpeg'));g.append(el)}}
}
// ---------- OCR
let ocrW={};
function ocrTool(g,files,kinds){
 const f=files[0];if(kinds[0]!='image')return;
 const lang=h('select',{},h('option',{value:'eng'},'English'),h('option',{value:'fra'},'French')),b=h('button',{},'Read text'),[el,out]=card('OCR: image to text',h('div',{class:'row'},lang,b));
 run(b,out,async()=>{await loadScript('lib/ocr/tesseract.min.js');out.textContent='Loading OCR engine...';
  const abs=p=>new URL(p,location.href).href.replace(/\/$/,'');
  const w=await Tesseract.createWorker(lang.value,1,{workerPath:abs('lib/ocr/worker.min.js'),corePath:abs('lib/ocr'),langPath:abs('lib/ocr'),gzip:true,workerBlobURL:false,logger:m=>{if(m.status)setBar(out,m.progress||0,m.status+' '+Math.round((m.progress||0)*100)+'%')}});
  const r=await w.recognize(f);await w.terminate();out.textContent='';out.append(r.data.text||'(no text found)',h('br'),dl(new Blob([r.data.text]),'ocr.txt'))});
 g.append(el)}
// ---------- HEIC
function heicTool(g,files,kinds){
 const f=files[0];if(kinds[0]!='heic')return;
 const sel=h('select',{},h('option',{value:'image/jpeg'},'JPG'),h('option',{value:'image/png'},'PNG')),b=h('button',{},'Convert HEIC'),[el,out]=card('HEIC (iPhone photo) to JPG/PNG',h('div',{class:'row'},sel,b));
 run(b,out,async()=>{await loadScript('lib/heic2any.min.js');const r=await heic2any({blob:f,toType:sel.value,quality:.9});const bl=Array.isArray(r)?r[0]:r;result(out,bl,f.name.replace(/\.\w+$/,'')+(sel.value=='image/png'?'.png':'.jpg'),true)});
 g.append(el)}
// ---------- QR scan
function qrScan(g,files,kinds){
 if(kinds[0]!='image')return;const f=files[0],b=h('button',{},'Scan QR code'),[el,out]=card('Read a QR code from this image',b);
 run(b,out,async()=>{const im=await loadImg(f),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const r=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);out.textContent=r?r.data:'No QR code found'});g.append(el)}
window.extraActions=[ffTools,ocrTool,heicTool,qrScan];
// ---------- QR generator (many types, verified by decoding)
const esc=s=>s.replace(/([\\;,:"])/g,'\\$1');
const QRT={
 'Text / link':[['Text or URL','https://example.com','area']],
 'WiFi':[['Network name','MyWiFi'],['Password',''],['Security','WPA','sel:WPA,WEP,nopass']],
 'vCard (contact)':[['Full name','Ryad Lagdim'],['Phone',''],['Email',''],['Company',''],['Website','']],
 'Email':[['To',''],['Subject',''],['Body','']],
 'SMS':[['Number',''],['Message','']],
 'Phone call':[['Number','']],
 'WhatsApp chat':[['Number with country code, no +',''],['Message','']]};
function qrPayload(type,v){
 switch(type){
 case 'Text / link':return v[0];
 case 'WiFi':return `WIFI:T:${v[2]};S:${esc(v[0])};P:${esc(v[1])};;`;
 case 'vCard (contact)':return `BEGIN:VCARD\nVERSION:3.0\nFN:${v[0]}\nTEL:${v[1]}\nEMAIL:${v[2]}\nORG:${v[3]}\nURL:${v[4]}\nEND:VCARD`;
 case 'Email':return `mailto:${v[0]}?subject=${encodeURIComponent(v[1])}&body=${encodeURIComponent(v[2])}`;
 case 'SMS':return `SMSTO:${v[0]}:${v[1]}`;
 case 'Phone call':return 'tel:'+v[0];
 case 'WhatsApp chat':return `https://wa.me/${v[0]}?text=${encodeURIComponent(v[1])}`}}
T['QR code']=()=>{
 const type=h('select',{},...Object.keys(QRT).map(k=>h('option',{},k))),fields=h('div'),out=h('div',{class:'out'}),sz=h('input',{type:'number',value:400,style:'width:80px'}),fg=h('input',{type:'color',value:'#000000'}),bg=h('input',{type:'color',value:'#ffffff'}),ec=h('select',{},...['L','M','Q','H'].map(x=>h('option',{selected:x=='M'?'':null},x))),b=h('button',{},'Generate');
 let inputs=[];const build=()=>{fields.innerHTML='';inputs=QRT[type.value].map(([l,d,t])=>{let i;if(t=='area')i=h('textarea',{style:'min-height:70px'});else if(t&&t.startsWith('sel:'))i=h('select',{},...t.slice(4).split(',').map(x=>h('option',{},x)));else i=h('input',{style:'width:100%'});if(i.tagName!='SELECT')i.value=d;fields.append(h('label',{style:'display:block'},l),i);return i})};
 type.onchange=build;build();
 const go=()=>{const data=qrPayload(type.value,inputs.map(i=>i.value)),q=qrcode(0,ec.value);q.addData(data,'Byte');q.make();const n=q.getModuleCount(),m=Math.max(2,Math.floor(+sz.value/(n+8))),px=m*(n+8),c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');x.fillStyle=bg.value;x.fillRect(0,0,px,px);x.fillStyle=fg.value;for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+4)*m,(r+4)*m,m,m);
  const d=jsQR(x.getImageData(0,0,px,px).data,px,px),ok=d&&d.data===data;
  c.toBlob(bl=>{out.innerHTML='';out.append(h('img',{class:'prev',src:URL.createObjectURL(bl)}),h('br'),dl(bl,'qr.png'),h('br'),ok?'Verified: scanning this QR returns the exact content.':'Warning: could not verify this QR (try a larger size or lower contrast risk).')})};
 b.onclick=go;
 return h('div',{class:'card'},h('h3',{},'QR code generator'),h('div',{class:'row'},type),fields,h('div',{class:'row'},h('label',{},'Size'),sz,h('label',{},'Colors'),fg,bg,h('label',{},'Error correction'),ec,b),out)};
window.__qrTest=(t,v)=>{type_=t};
initTabs();
