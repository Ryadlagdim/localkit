// ===== Compression tools: never return a larger file =====
(function(){
const base=n=>n.replace(/\.[^.]+$/,''),ext=n=>((n.match(/\.([^.]+)$/)||[])[1]||'').toLowerCase();
const fb=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
const IMG=['jpg','jpeg','png','webp','bmp','gif'],OFF=['docx','xlsx','pptx','odt','ods','odp'],ARC=['zip','epub','jar'],TXT=['json','csv','tsv','txt','svg','html','htm','css','xml','md','log','sql','js'];
const mime={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
const toBlob=(c,t,q)=>new Promise(r=>c.toBlob(r,t,q));
async function bmp(blob){return await createImageBitmap(blob)}
async function reenc(blob,type,q,maxDim){const b=await bmp(blob);let w=b.width,h=b.height,s=maxDim&&Math.max(w,h)>maxDim?maxDim/Math.max(w,h):1;w=Math.round(w*s);h=Math.round(h*s);
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(type=='image/jpeg'){x.fillStyle='#fff';x.fillRect(0,0,w,h)}x.drawImage(b,0,0,w,h);return await toBlob(c,type,q)}
async function hasAlpha(blob){const b=await bmp(blob),c=document.createElement('canvas');const s=Math.min(1,256/Math.max(b.width,b.height));c.width=Math.max(1,b.width*s|0);c.height=Math.max(1,b.height*s|0);const x=c.getContext('2d');x.drawImage(b,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data;for(let i=3;i<d.length;i+=4)if(d[i]<250)return true;return false}
const minTxt=(t,e)=>{
 if(e=='json')return JSON.stringify(JSON.parse(t));
 if(e=='csv'||e=='tsv')return t.split(/\r?\n/).map(l=>l.replace(/[ \t]+$/,'')).filter((l,i,a)=>l!==''||i<a.length-1).join('\n').replace(/\n+$/,'\n');
 if(e=='svg')return t.replace(/<\?xml[^>]*\?>/g,'').replace(/<!DOCTYPE[^>]*>/gi,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<metadata[\s\S]*?<\/metadata>/gi,'').replace(/<(sodipodi:namedview|inkscape:[a-z]+)[\s\S]*?(\/>|<\/\1>)/gi,'').replace(/\s+(xml:space|inkscape:[\w-]+|sodipodi:[\w-]+)="[^"]*"/g,'').replace(/>\s+</g,'><').replace(/\s{2,}/g,' ').trim();
 if(e=='html'||e=='htm')return t.replace(/<!--(?!\[if)[\s\S]*?-->/g,'').replace(/>\s+</g,'> <').replace(/[ \t]*\n[ \t]*/g,'\n').replace(/\n{2,}/g,'\n').trim();
 if(e=='css')return t.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,' ').replace(/\s*([{}:;,>])\s*/g,'$1').replace(/;}/g,'}').trim();
 if(e=='xml')return t.replace(/<!--[\s\S]*?-->/g,'').replace(/>\s+</g,'><').trim();
 return t.replace(/[ \t]+$/gm,'').replace(/\n{3,}/g,'\n\n')};
async function gzip(blob){const cs=new CompressionStream('gzip');return await new Response(blob.stream().pipeThrough(cs)).blob()}
async function recompressZip(f,o,prog){await ensureCore();const z=await JSZip.loadAsync(await f.arrayBuffer());const names=Object.keys(z.files).filter(n=>!z.files[n].dir);let i=0,imgsDone=0;const out=new JSZip();
 for(const n of names){const e=ext(n);let data=await z.file(n).async('uint8array');
  if(o.imgs&&['jpg','jpeg','png'].includes(e)&&n.match(/media|images|Pictures|ppt\/|word\/|xl\//i)){try{const bl=new Blob([data],{type:mime[e]});const alpha=e=='png'&&await hasAlpha(bl);
    const nb=alpha?await reenc(bl,'image/png',1,o.maxDim):await reenc(bl,'image/jpeg',o.q,o.maxDim);if(nb&&e!='png'&&nb.size<data.length||(alpha&&nb.size<data.length)){data=new Uint8Array(await nb.arrayBuffer());imgsDone++}
    else if(e=='png'&&!alpha){/* converting PNG to JPEG would need renaming inside the package: skipped to keep the file valid */}}catch(_){}}
  const already=['jpg','jpeg','png','gif','webp','mp3','mp4','zip','gz','jar'].includes(e);
  out.file(n,data,{compression:already?'STORE':'DEFLATE',compressionOptions:{level:9},date:z.files[n].date});prog&&prog(++i/names.length,i+' / '+names.length)}
 const b=await out.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:9},mimeType:f.type||'application/zip'});return{blob:b,imgs:imgsDone}}
async function pagesToPdf(f,scale,q,prog){const doc=await openJs(f),n=doc.numPages,d=await PDFLib.PDFDocument.create();
 for(let i=1;i<=n;i++){prog&&prog(.3+.6*i/n,`Page ${i}/${n}`);const c=await renderPage(doc,i,scale),jp=new Uint8Array(await (await toBlob(c,'image/jpeg',q)).arrayBuffer()),e=await d.embedJpg(jp),p=d.addPage([c.width/scale,c.height/scale]);p.drawImage(e,{x:0,y:0,width:c.width/scale,height:c.height/scale})}
 return new Blob([await d.save()],{type:'application/pdf'})}
async function compressAny(f,o,prog){const e=ext(f.name),r={name:f.name,before:f.size,tried:[]};const st=o.strength||'balanced';const cands=[];prog&&prog(.05,'Analyzing');
 const tryC=(blob,name,label,warn)=>{r.tried.push({label,size:blob?blob.size:0,warn:!!warn});if(blob&&blob.size<f.size)cands.push({blob,name,label,warn});};
 if(IMG.includes(e)){const nat=e=='jpg'?'image/jpeg':e=='png'?'image/png':e=='webp'?'image/webp':'image/png';const alpha=(e=='png'||e=='gif'||e=='webp')&&await hasAlpha(f);
  const att=st=='light'?[[nat,.92,0,'Re-encoded, same format, quality 0.92']]:
   st=='balanced'?[[nat,.8,2560,'Quality 0.80, max 2560px'],['image/webp',.78,2560,'WebP quality 0.78, max 2560px']]:
   [[nat,.55,1600,'Quality 0.55, max 1600px'],['image/webp',.5,1600,'WebP quality 0.50, max 1600px'],['image/jpeg',.5,1600,'JPEG quality 0.50, max 1600px']];
  let i=0;for(const [t,q,m,label] of att){prog&&prog(.15+.7*i++/att.length,'Trying: '+label);
   if(t=='image/jpeg'&&alpha){r.tried.push({label:label+' (skipped: picture has transparency)',size:0,skip:true});continue}
   try{const b=await reenc(f,t,q,m||undefined);const ne=t=='image/jpeg'?'jpg':t=='image/webp'?'webp':'png';
    tryC(b,base(f.name)+'-compressed.'+ne,label+(ne!=e&&!(e=='jpeg'&&ne=='jpg')?' (format: '+ne.toUpperCase()+')':''),t!='image/png'&&e=='png')}catch(x){r.tried.push({label:label+' (failed: '+(x.message||x)+')',size:0})}}}
 else if(e=='pdf'){await ensureCore();
  try{const d=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{ignoreEncryption:true,updateMetadata:false});
   try{d.setTitle('');d.setAuthor('');d.setSubject('');d.setKeywords([]);d.setProducer('');d.setCreator('')}catch(_){}
   prog&&prog(.2,'Lossless rewrite');const b=new Blob([await d.save({useObjectStreams:true,addDefaultPage:false})],{type:'application/pdf'});
   tryC(b,base(f.name)+'-compressed.pdf','Lossless structure rewrite, metadata stripped (text stays selectable)')}catch(x){r.tried.push({label:'Lossless rewrite (failed: '+(x.message||x)+')',size:0})}
  if(st!='light'){try{const b=await pagesToPdf(f,2,.8,prog);tryC(b,base(f.name)+'-compressed.pdf','Pages re-drawn as sharp pictures (scale 2, JPEG 0.80). Text becomes an image',true)}catch(x){r.tried.push({label:'Picture rewrite HQ (failed: '+(x.message||x)+')',size:0})}}
  if(st=='extreme'){try{const b=await pagesToPdf(f,1.3,.55,prog);tryC(b,base(f.name)+'-compressed.pdf','Pages re-drawn smaller (scale 1.3, JPEG 0.55). Text becomes an image, visible quality loss',true)}catch(x){r.tried.push({label:'Picture rewrite small (failed: '+(x.message||x)+')',size:0})}}}
 else if(OFF.includes(e)||ARC.includes(e)){const pr=st=='light'?{q:.85,maxDim:2500}:st=='balanced'?{q:.75,maxDim:2000}:{q:.5,maxDim:1300};
  const v1=await recompressZip(f,{imgs:false},prog);tryC(v1.blob,base(f.name)+'-compressed.'+e,'Repacked at maximum deflate level');
  if(o.imgs!==false){const v2=await recompressZip(f,{imgs:true,q:pr.q,maxDim:pr.maxDim},prog);tryC(v2.blob,base(f.name)+'-compressed.'+e,`Repacked + pictures inside shrunk (q ${pr.q}, max ${pr.maxDim}px)`,st=='extreme')}}
 else if(e=='gz'||e=='7z'||e=='rar'||e=='mp4'||e=='mov'||e=='mkv'||e=='webm'||e=='mp3'||e=='ogg'||e=='m4a'||e=='wav'||e=='flac'||e=='avi'||e=='wmv'){
  r.tried.push({label:'Nothing safe to try in this tool',size:0,skip:true});
  r.extra=['mp4','mov','mkv','webm','avi','wmv'].includes(e)?'Video: use the Video Compress tool (it re-encodes in your browser; slow for large files).':['mp3','ogg','m4a','wav','flac'].includes(e)?'Audio: use the Audio Converter to a lower bitrate (WAV and FLAC shrink a lot as MP3/OGG).':'This format is already compressed; nothing to gain.'}
 else{const txt=TXT.includes(e)||(f.type||'').startsWith('text/');
  if(txt){let t=await f.text(),m=t;try{m=minTxt(t,e)}catch(x){m=t}
   tryC(new Blob([m],{type:f.type||'text/plain'}),base(f.name)+'.min.'+e,'Minified (whitespace and comments removed, content unchanged)');
   if(st!='light'){const g=await gzip(new Blob([m]));tryC(g,base(f.name)+'.min.'+e+'.gz','Minified + gzip (.gz, unpack with any archive tool)')}}
  else{const g=await gzip(f);tryC(g,f.name+'.gz','gzip (.gz, unpack with any archive tool)')}}
 const win=cands.sort((a,b)=>a.blob.size-b.blob.size)[0];
 r.blob=win?win.blob:null;r.after=win?win.blob.size:f.size;if(win){r.name=win.name;r.note=win.label+'.';r.warn=win.warn}
 return r}
const sizeLine=r=>r.blob?`${fb(r.before)} -> ${fb(r.after)} (${Math.round(100-r.after/r.before*100)}% smaller)`:`${fb(r.before)} unchanged`;
const show=(out,r,f)=>{out.clear();out.add(r.blob||f,r.blob?r.name:f.name);const box=h('div',{class:'out',style:'margin-top:6px'},h('b',{},sizeLine(r)),h('br'));
 if(r.note)box.append(r.note+' ');if(r.warn)box.append(h('b',{style:'color:#b45309'},'Quality loss: the result is lossy. '));
 box.append(r.blob?'':'Nothing tried came out smaller, so the original is returned (a larger file is never returned).');
 if(r.extra)box.append(h('div',{},r.extra));
 if(r.tried&&r.tried.length){box.append(h('div',{style:'margin-top:4px'},h('b',{},'What was tried:')));const ul=h('ul',{style:'margin:2px 0 0 18px;font-size:.84rem'});r.tried.forEach(t=>ul.append(h('li',{},t.label+': '+(t.skip?'skipped':t.size?fb(t.size)+(t.size<r.before?' (smaller)':' (not smaller)'):'failed'))));box.append(ul)}
 out.el.append(box)};
const STR={k:'strength',l:'Strength',t:'sel',o:[['light','Light (lossless only)'],['balanced','Balanced'],['extreme','Extreme (smallest, visible quality loss)']],v:'balanced'};
LK.file('Files','Compress Anything','Drop any file and get the smallest safe version with before and after sizes: images are re-encoded, PDFs rewritten losslessly, Office/ZIP files recompressed (pictures shrunk), text/JSON/CSV/SVG/HTML/CSS minified, other files gzipped. A larger result is never returned. Runs fully in your browser.',{kinds:['image','pdf','office','ext:zip','ext:json','ext:csv','ext:svg','ext:txt'],accept:'*/*',also:['Images','PDF','Utilities','Data'],kw:'compress reduce size smaller shrink optimize minify zip gzip memory space auto',btn:'Compress',
 opts:[STR,{k:'imgs',l:'Shrink pictures inside Office/ZIP files',t:'chk',v:true}],
 run:async(fs,o,out)=>{out.progress(.05,'Starting');const r=await compressAny(fs[0],o,(p,l)=>out.progress(p,l));out.progressDone();show(out,r,fs[0])}});
LK.file('Images','Compress Image to Target Size','Shrink a JPEG or WebP image to fit a size you choose (for example under 200 KB for an upload form). It lowers quality first, then dimensions. If the original is already smaller you get it back unchanged.',{kinds:['image'],accept:'image/*',kw:'image compress target size kb under limit upload reduce',btn:'Compress',
 opts:[{k:'kb',l:'Target size (KB)',t:'num',v:200,w:'90px'},{k:'fmt',l:'Format',t:'sel',o:[['image/jpeg','JPEG'],['image/webp','WebP']],v:'image/jpeg'}],
 run:async(fs,o,out)=>{const f=fs[0],target=Math.max(5,o.kb)*1024;if(f.size<=target){out.clear();out.add(f,f.name);out.el.append(h('div',{class:'out'},`Already ${fb(f.size)}, under the ${fb(target)} target. Original returned.`));return}
  let scale=1,best=null;const b=await bmp(f);
  for(let round=0;round<8&&!best;round++){const W=Math.round(b.width*scale),H=Math.round(b.height*scale);const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');if(o.fmt=='image/jpeg'){x.fillStyle='#fff';x.fillRect(0,0,W,H)}x.drawImage(b,0,0,W,H);
   let lo=.05,hi=.95,got=null;for(let i=0;i<7;i++){const m=(lo+hi)/2,bl=await toBlob(c,o.fmt,m);if(bl.size<=target){got=bl;lo=m}else hi=m;out.progress((round*7+i)/56,`Size pass ${round+1}`)}
   if(got)best={bl:got,W,H};else scale*=.8}
  if(!best)throw Error('Could not reach '+fb(target)+' without making the image tiny. Try a larger target.');
  out.progressDone();out.clear();const ne=o.fmt=='image/jpeg'?'jpg':'webp';out.add(best.bl,base(f.name)+'-'+Math.round(target/1024)+'kb.'+ne);
  out.el.append(h('div',{class:'out',style:'margin-top:6px'},h('b',{},`${fb(f.size)} -> ${fb(best.bl.size)} (${Math.round(100-best.bl.size/f.size*100)}% smaller)`),h('br'),`${b.width}x${b.height} -> ${best.W}x${best.H}. Transparency is lost with JPEG.`))}});
LK.file('Business','Shrink Office File (DOCX/XLSX/PPTX)','Make a Word, Excel or PowerPoint file smaller by shrinking the pictures inside it and recompressing the package. The file stays a valid Office file. Runs in your browser.',{kinds:['office'],accept:'.docx,.xlsx,.pptx,.odt,.ods,.odp',also:['Files'],kw:'docx xlsx pptx office compress shrink reduce size images word excel powerpoint',btn:'Shrink',
 opts:[STR],
 run:async(fs,o,out)=>{const r=await compressAny(fs[0],{strength:o.strength,imgs:true},(p,l)=>out.progress(p,l));out.progressDone();show(out,r,fs[0])}});
LK.file('Files','ZIP Recompress','Re-pack a ZIP at the maximum compression level (and optionally shrink pictures inside). Never returns a larger file. 7z, RAR and tar cannot be created in the browser.',{kinds:['ext:zip'],accept:'.zip,.epub,.jar',kw:'zip recompress smaller archive compress',btn:'Recompress',
 opts:[STR,{k:'imgs',l:'Also shrink JPG/PNG pictures inside',t:'chk',v:false}],
 run:async(fs,o,out)=>{const r=await compressAny(fs[0],o,(p,l)=>out.progress(p,l));out.progressDone();show(out,r,fs[0])}});
LK.file('Files','GZIP Compress','Compress any file with gzip (.gz). If gzip does not make it smaller, the original is returned.',{accept:'*/*',kw:'gzip gz compress archive',btn:'Compress',
 run:async(fs,o,out)=>{const f=fs[0];out.progress(.4,'Compressing');const g=await gzip(f);out.progressDone();out.clear();if(g.size<f.size){out.add(g,f.name+'.gz');out.el.append(h('div',{class:'out'},`${fb(f.size)} -> ${fb(g.size)} (${Math.round(100-g.size/f.size*100)}% smaller)`))}else{out.add(f,f.name);out.el.append(h('div',{class:'out'},'gzip would not make this file smaller (it is already compressed). Original returned.'))}}});
LK.file('Files','GZIP Decompress','Unpack a .gz file in your browser.',{kinds:['ext:gz'],accept:'.gz',kw:'gzip gz decompress unzip extract',btn:'Decompress',
 run:async(fs,o,out)=>{const f=fs[0];let b;try{b=await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).blob()}catch(e){throw Error('This is not a valid gzip file.')}out.clear();out.add(b,f.name.replace(/\.gz$/i,'')||'unpacked')}});
window.LKCompress={compressAny};
})();
