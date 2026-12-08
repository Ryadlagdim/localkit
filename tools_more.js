// ===== LocalKit: more tools (qpdf-wasm, pdf.js extras, opentype, ssh, playground, references) =====
// ---- qpdf-wasm lazy loader (PDF encryption, 1.4 MB, loaded on first use)
let QP=null;
async function qpdf(){if(QP)return QP;await loadScript('lib/qpdf/qpdf.js');
 QP=await QpdfModule({locateFile:f=>f.endsWith('.wasm')?new URL('lib/qpdf/qpdf.wasm',location.href).href:f});return QP}
async function runQpdf(file,args){const q=await qpdf();
 try{q.FS.unlink('/in.pdf')}catch(e){}try{q.FS.unlink('/out.pdf')}catch(e){}
 q.FS.writeFile('/in.pdf',await u8(file));
 const code=q.callMain([...args,'/in.pdf','/out.pdf']);
 if(code!==0){throw Error('qpdf failed (code '+code+'). Wrong password or unsupported file?')}
 const b=q.FS.readFile('/out.pdf');
 try{q.FS.unlink('/in.pdf');q.FS.unlink('/out.pdf')}catch(e){}
 return b}
const qpdfOut=(out,b,name)=>{out.clear();out.add(new Blob([b],{type:'application/pdf'}),name)};
PDFT('PDF','PDF Protect','Encrypt a PDF with a password (AES-256, qpdf engine)',[{k:'u',l:'Open password',t:'pw',v:''},{k:'o2',l:'Owner password (optional)',t:'pw',v:''}],async(fs,o,out)=>{if(!o.u)throw Error('Set an open password first');qpdfOut(out,await runQpdf(fs[0],['--encrypt',o.u,o.o2||o.u,'256','--']),NEW(fs[0].name)+'-protected.pdf')});
PDFT('PDF','PDF Unlock','Remove a PDF password (you must know it)',[{k:'p',l:'Current password',t:'pw',v:''}],async(fs,o,out)=>{qpdfOut(out,await runQpdf(fs[0],['--password='+o.p,'--decrypt']),NEW(fs[0].name)+'-unlocked.pdf')});
PDFT('PDF','PDF Change Password','Set a new password on an encrypted PDF',[{k:'old',l:'Current password',t:'pw',v:''},{k:'nu',l:'New open password',t:'pw',v:''}],async(fs,o,out)=>{if(!o.nu)throw Error('Set the new password');qpdfOut(out,await runQpdf(fs[0],['--password='+o.old,'--encrypt',o.nu,o.nu,'256','--']),NEW(fs[0].name)+'-repassworded.pdf')});
PDFT('PDF','PDF Restrict','Encrypt with permissions (no printing, no copying...)',[{k:'u',l:'Open password (blank = none)',t:'pw',v:''},{k:'o2',l:'Owner password',t:'pw',v:'owner'},{k:'pr',l:'Allow printing',t:'chk',v:false},{k:'ex',l:'Allow text/image copying',t:'chk',v:false},{k:'mo',l:'Allow modification',t:'chk',v:false}],async(fs,o,out)=>{qpdfOut(out,await runQpdf(fs[0],['--encrypt',o.u,o.o2,'256','--print='+(o.pr?'full':'none'),'--extract='+(o.ex?'y':'n'),'--modify='+(o.mo?'all':'none'),'--']),NEW(fs[0].name)+'-restricted.pdf')});
// ---- pdf-lib attachments
LK.file('PDF','PDF Add Attachments','Embed files inside a PDF',{...PDFK,multi:true,run:async(fs,o,out)=>{
 const pdf=fs.find(f=>/\.pdf$/i.test(f.name));if(!pdf)throw Error('One of the files must be a PDF');
 const others=fs.filter(f=>f!==pdf);if(!others.length)throw Error('Also choose the file(s) to embed');
 const d=await PD(pdf);for(const f of others)await d.attach(await u8(f),f.name,{mimeType:f.type||'application/octet-stream',description:'Embedded with LocalKit'});
 await savePdf(out,d,NEW(pdf.name)+'-with-attachments.pdf')}});
// ---- pdf.js attachments, images, fonts
PDFT('PDF','PDF Extract Attachments','Download files embedded in a PDF',[],async(fs,o,out)=>{
 const doc=await openJs(fs[0]),att=await doc.getAttachments();
 if(!att||!Object.keys(att).length)throw Error('No embedded files found in this PDF');
 out.clear();for(const n of Object.keys(att))out.add(new Blob([att[n].content]),n)});
PDFT('PDF','PDF Extract Images','Pull embedded images out of a PDF (ZIP)',[{k:'p',l:'Pages (blank = all)',t:'text',v:''}],async(fs,o,out)=>{
 const doc=await openJs(fs[0]),idx=o.p.trim()?parseRanges(o.p,doc.numPages).map(i=>i+1):[...Array(doc.numPages).keys()].map(i=>i+1);
 const z=new JSZip();let count=0;const seen=new Set();
 for(const i of idx){const page=await doc.getPage(i),ops=await page.getOperatorList(),ids=[];
  for(let j=0;j<ops.fnArray.length;j++)if(ops.fnArray[j]===pdfjsLib.OPS.paintImageXObject||ops.fnArray[j]===pdfjsLib.OPS.paintJpegXObject)ids.push(ops.argsArray[j][0]);
  for(const id of new Set(ids)){if(seen.has(id))continue;seen.add(id);
   const img=await new Promise(r=>{let done=false;page.objs.get(id,v=>{if(!done){done=true;r(v)}});setTimeout(()=>{if(!done){done=true;r(page.objs.get(id)||null)}},2500)});
   if(!img||!img.width)continue;const w=img.width,hh=img.height;
   const [c,x]=cv(w,hh);
   if(img.bitmap)x.drawImage(img.bitmap,0,0);
   else{const src=img.data;if(!src)continue;const d2=x.createImageData(w,hh);
    if(src.length===w*hh*4)d2.data.set(src);
    else if(src.length===w*hh*3)for(let k=0,m=0;k<src.length;k+=3,m+=4){d2.data[m]=src[k];d2.data[m+1]=src[k+1];d2.data[m+2]=src[k+2];d2.data[m+3]=255}
    else if(src.length===w*hh)for(let k=0,m=0;k<src.length;k++,m+=4){d2.data[m]=d2.data[m+1]=d2.data[m+2]=src[k];d2.data[m+3]=255}
    else continue;
    x.putImageData(d2,0,0)}
   count++;z.file(`page${i}-img${count}.png`,await toBlob(c,'image/png'))}}
 if(!count)throw Error('No extractable images found (some encodings cannot be decoded)');
 out.clear();out.add(await z.generateAsync({type:'blob'}),NEW(fs[0].name)+'-images.zip')});
PDFT('PDF','PDF Fonts','List the fonts used in the document text',[],async(fs,o,out)=>{
 const doc=await openJs(fs[0]),m={};
 for(let i=1;i<=doc.numPages;i++){const tc=await (await doc.getPage(i)).getTextContent();
  for(const it of tc.items){const st=tc.styles[it.fontName]||{};const k=(st.fontFamily||'unknown')+' ('+it.fontName+')';m[k]=(m[k]||0)+1}}
 const rows=Object.entries(m).sort((a,b)=>b[1]-a[1]);
 out.text(rows.length?rows.map(([k,v])=>String(v).padStart(5)+' text items  -  '+k).join('\n'):'No text fonts found (scanned or image-only PDF)')});
// ---- pdf-lib booklet
PDFT('PDF','PDF Booklet','Reorder pages for booklet printing (2 per sheet, fold in half)',[],async(fs,o,out)=>{
 const s=await PD(fs[0]),n=s.getPageCount(),N=n+((4-n%4)%4),d=await PDFLib.PDFDocument.create();
 const {width:pw,height:ph}=s.getPage(0).getSize();
 const emb=[];for(let i=0;i<n;i++)emb.push(await d.embedPage(s.getPage(i)));
 const pairs=[];for(let k=0;k<N/4;k++){pairs.push([N-1-2*k,2*k]);pairs.push([2*k+1,N-2-2*k])}
 for(const [L,R] of pairs){const p=d.addPage([pw*2,ph]);
  if(L<n)p.drawPage(emb[L],{x:0,y:0,width:pw,height:ph});
  if(R<n)p.drawPage(emb[R],{x:pw,y:0,width:pw,height:ph})}
 await savePdf(out,d,NEW(fs[0].name)+'-booklet.pdf')});
// ---- HTML print to PDF (browser print engine)
LK.file('PDF','HTML to PDF (Print)','Preview HTML in-page, then print to PDF with the browser',{kinds:['text','any'],accept:'.html,.htm',run:async(fs,o,out)=>{
 const html=await fs[0].text();out.clear();
 const fr=h('iframe',{style:'width:100%;height:420px;border:1px solid var(--line);border-radius:10px;background:#fff'});
 fr.srcdoc=html;const b=h('button',{onclick:()=>{fr.contentWindow.focus();fr.contentWindow.print()}},'Print / Save as PDF');
 out.el.append(h('p',{class:'mut'},'Preview below. The button opens your browser print dialog - choose "Save as PDF". This is the only way to render full HTML to PDF locally.'),fr,h('div',{class:'row'},b))}});
// ---- PDF presentation
LK.panel('PDF','PDF Presentation','Full-screen slideshow from a PDF',ctx=>{
 const i=h('input',{type:'file',accept:'.pdf'}),box=h('div');
 const start=async f=>{const doc=await openJs(f);let cur=1;
  const stage=h('div',{class:'stage',tabindex:'0'}),c=h('canvas'),pg=h('div',{class:'stagenum'});stage.append(c,pg);
  const show=async k=>{cur=Math.max(1,Math.min(doc.numPages,k));const p=await doc.getPage(cur),v1=p.getViewport({scale:1});
   const sc=Math.min(innerWidth/v1.width,innerHeight/v1.height)*.96,vp=p.getViewport({scale:sc});
   c.width=vp.width;c.height=vp.height;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);
   await p.render({canvasContext:x,viewport:vp}).promise;pg.textContent=cur+' / '+doc.numPages};
  stage.addEventListener('keydown',e=>{if(e.key=='ArrowRight'||e.key==' '||e.key=='PageDown'){e.preventDefault();show(cur+1)}if(e.key=='ArrowLeft'||e.key=='PageUp'){e.preventDefault();show(cur-1)}});
  stage.onclick=()=>show(cur+1);document.body.append(stage);await stage.requestFullscreen();stage.focus();show(1);
  const bye=()=>{if(!document.fullscreenElement){stage.remove();document.removeEventListener('fullscreenchange',bye)}};document.addEventListener('fullscreenchange',bye)};
 i.onchange=()=>i.files[0]&&start(i.files[0]);
 if(ctx.files&&ctx.files[0]){const b=h('button',{onclick:()=>start(ctx.files[0])},'Start presentation');box.append(b,h('span',{class:'mut'},' Click / arrow keys to move, Esc to exit'))}
 return h('div',{},ctx.files&&ctx.files[0]?'':i,box)},{fileTool:true,kinds:['pdf'],dropFiles:false});
// ---- PDF annotate
LK.panel('PDF','PDF Annotate','Draw, highlight, box and write on pages, then save',ctx=>{
 const i=h('input',{type:'file',accept:'.pdf'}),wrap=h('div');
 const boot=async f=>{const doc=await openJs(f);let cur=1;const marks={};const SCALE=2;
  const col=h('input',{type:'color',value:'#e03131'}),sz=h('input',{type:'range',min:2,max:30,value:5,style:'width:90px'});
  const mode=h('select',{},...[['pen','Pen'],['hi','Highlighter'],['rect','Rectangle'],['text','Text']].map(x=>h('option',{value:x[0]},x[1])));
  const txt=h('input',{placeholder:'text to place',style:'width:140px'});
  const prev=h('button',{class:'sec'},'< Prev'),next=h('button',{class:'sec'},'Next >'),clr=h('button',{class:'sec'},'Clear page'),pg=h('span',{class:'mut'});
  const holder=h('div',{class:'annwrap'}),base=h('canvas'),over=h('canvas',{class:'annover'});holder.append(base,over);
  const show=async k=>{cur=Math.max(1,Math.min(doc.numPages,k));const p=await doc.getPage(cur),vp=p.getViewport({scale:SCALE});
   base.width=over.width=vp.width;base.height=over.height=vp.height;
   base.style.width=over.style.width=vp.width/SCALE+'px';base.style.height=over.style.height=vp.height/SCALE+'px';
   const x=base.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,base.width,base.height);
   await p.render({canvasContext:x,viewport:vp}).promise;
   over.getContext('2d').clearRect(0,0,over.width,over.height);
   if(marks[cur])over.getContext('2d').drawImage(marks[cur],0,0);
   pg.textContent=' Page '+cur+'/'+doc.numPages+' '};
  const ox=()=>over.getContext('2d');
  let dr=false,sx=0,sy=0,snap=null;
  const pos=e=>{const r=over.getBoundingClientRect();return[(e.clientX-r.left)*over.width/r.width,(e.clientY-r.top)*over.height/r.height]};
  over.style.touchAction='none';
  over.onpointerdown=e=>{over.setPointerCapture(e.pointerId);[sx,sy]=pos(e);const x=ox();
   if(mode.value=='text'){x.font='bold '+(sz.value*4+10)+'px sans-serif';x.fillStyle=col.value;x.fillText(txt.value||'text',sx,sy);marks[cur]=cloneCv(over);return}
   dr=true;if(mode.value=='rect'){snap=x.getImageData(0,0,over.width,over.height)}else{x.beginPath();x.moveTo(sx,sy)}};
  over.onpointermove=e=>{if(!dr)return;const[mx,my]=pos(e),x=ox();
   if(mode.value=='rect'){x.putImageData(snap,0,0);x.strokeStyle=col.value;x.lineWidth=sz.value;x.strokeRect(sx,sy,mx-sx,my-sy)}
   else{x.strokeStyle=col.value;x.lineWidth=mode.value=='hi'?sz.value*3:sz.value;x.globalAlpha=mode.value=='hi'?.35:1;x.lineCap='round';x.lineTo(mx,my);x.stroke();x.globalAlpha=1}};
  over.onpointerup=()=>{if(dr){dr=false;marks[cur]=cloneCv(over)}};
  prev.onclick=()=>show(cur-1);next.onclick=()=>show(cur+1);clr.onclick=()=>{delete marks[cur];show(cur)};
  const save=h('button',{},'Save annotated PDF');
  save.onclick=async()=>{save.disabled=true;try{const d=await PD(f);
   for(const k of Object.keys(marks)){const p=d.getPage(+k-1),{width:W,height:H}=p.getSize();
    const png=await d.embedPng(new Uint8Array(await (await toBlob(marks[k],'image/png')).arrayBuffer()));
    p.drawImage(png,{x:0,y:0,width:W,height:H})}
   const b=new Blob([await d.save()],{type:'application/pdf'});const bb=h('div');bb.append(dl(b,NEW(f.name)+'-annotated.pdf'));wrap.append(bb)}catch(e){alert(e.message)}save.disabled=false};
  wrap.innerHTML='';wrap.append(h('div',{class:'row'},mode,col,sz,txt),h('div',{class:'row'},prev,next,clr,pg,save),holder);show(1)};
 i.onchange=()=>i.files[0]&&boot(i.files[0]);
 if(ctx.files&&ctx.files[0])boot(ctx.files[0]);
 return h('div',{},ctx.files&&ctx.files[0]?'':i,wrap)},{fileTool:true,kinds:['pdf'],dropFiles:false});
const cloneCv=c=>{const[n,x]=cv(c.width,c.height);x.drawImage(c,0,0);return n};
// ---- signature extractor
LK.file('Images','Signature Extractor','Cut a signature out of a photo of paper (transparent PNG)',{kinds:['image'],accept:'image/*',opts:[{k:'t',l:'Paper whiteness threshold',t:'num',v:200},{k:'d',l:'Darken ink to black',t:'chk',v:true}],run:async(fs,o,out)=>{
 const im=await loadImg(fs[0]);
 const c=pix(im,(r,g,b)=>{if(Math.min(r,g,b)>o.t)return [r,g,b,0];if(o.d){const v=Math.round((r+g+b)/14);return [v,v,v+18,255]}return null});
 const x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height),a=d.data;
 let minx=c.width,miny=c.height,maxx=0,maxy=0;
 for(let yy=0;yy<c.height;yy+=1)for(let xx=0;xx<c.width;xx+=1)if(a[(yy*c.width+xx)*4+3]>10){if(xx<minx)minx=xx;if(xx>maxx)maxx=xx;if(yy<miny)miny=yy;if(yy>maxy)maxy=yy}
 if(maxx<=minx)throw Error('No ink found - lower the whiteness threshold');
 const pad=10;minx=Math.max(0,minx-pad);miny=Math.max(0,miny-pad);maxx=Math.min(c.width-1,maxx+pad);maxy=Math.min(c.height-1,maxy+pad);
 const[c2,x2]=cv(maxx-minx+1,maxy-miny+1);x2.drawImage(c,minx,miny,c2.width,c2.height,0,0,c2.width,c2.height);
 out.clear();out.add(await toBlob(c2,'image/png'),'signature.png')}});
// ---- SSH key generator
const b64=buf=>{let s='';const a=new Uint8Array(buf);for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode(...a.subarray(i,i+0x8000));return btoa(s)};
const unb64u=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const catB=(...as)=>{const n=as.reduce((s,a)=>s+a.length,0),o=new Uint8Array(n);let p=0;for(const a of as){o.set(a,p);p+=a.length}return o};
const sshStr=b=>{const a=typeof b=='string'?new TextEncoder().encode(b):new Uint8Array(b.buffer?b:b),o=new Uint8Array(4+a.length);new DataView(o.buffer).setUint32(0,a.length);o.set(a,4);return o};
const sshMp=x=>{let a=unb64u(x),s=0;while(s<a.length-1&&a[s]===0)s++;a=a.slice(s);if(a[0]&0x80)a=catB(new Uint8Array([0]),a);return sshStr(a)};
const sshPem=(label,buf)=>'-----BEGIN '+label+'-----\n'+b64(buf).replace(/.{64}/g,'$&\n')+'\n-----END '+label+'-----\n';
LK.panel('Security','SSH Key Generator','OpenSSH-format keys for GitHub and servers (generated locally)',()=>{
 const f=form([{k:'t',l:'Type',t:'sel',o:[['rsa','RSA 3072 (works everywhere)'],['ed25519','Ed25519 (modern browsers)']]},{k:'c',l:'Comment (e.g. email)',t:'text',v:''}]),out=outBox();
 const b=h('button',{},'Generate key pair');
 b.onclick=async()=>{out.msg('Generating...');try{const o=f.get();let pub,privPem,label;
  if(o.t=='rsa'){const k=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:3072,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
   const jwk=await crypto.subtle.exportKey('jwk',k.publicKey);
   pub='ssh-rsa '+b64(catB(sshStr('ssh-rsa'),sshMp(jwk.e),sshMp(jwk.n)));label='id_rsa';
   privPem=sshPem('PRIVATE KEY',await crypto.subtle.exportKey('pkcs8',k.privateKey))}
  else{let k;try{k=await crypto.subtle.generateKey({name:'Ed25519'},true,['sign','verify'])}catch(e){throw Error('This browser does not support Ed25519 yet - choose RSA')}
   pub='ssh-ed25519 '+b64(catB(sshStr('ssh-ed25519'),sshStr(new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey)))));label='id_ed25519';
   privPem=sshPem('PRIVATE KEY',await crypto.subtle.exportKey('pkcs8',k.privateKey))}
  if(o.c)pub+=' '+o.c;
  out.clear();out.el.append(h('b',{},'Public key - paste into GitHub / authorized_keys'),h('textarea',{readonly:''},pub),
   h('div',{class:'row'},h('button',{class:'sec',onclick:()=>navigator.clipboard&&navigator.clipboard.writeText(pub)},'Copy public key'),dl(new Blob([pub]),label+'.pub')),
   h('b',{style:'display:block;margin-top:10px'},'Private key - keep it secret'),
   h('div',{class:'row'},dl(new Blob([privPem]),label)),
   h('p',{class:'mut'},'Private key is PKCS#8 PEM, readable by OpenSSH. Generated in this page, never sent anywhere.'))}catch(e){out.msg('Error: '+e.message)}};
 return h('div',{},f.el,h('div',{class:'row'},b),out.el)});
// ---- code playground
LK.panel('Developer','Code Playground','Write HTML, CSS and JS, run instantly in a sandboxed frame',()=>{
 const ta=h('textarea',{placeholder:'<h1>Hello</h1>'});ta.value='<h1>Hello LocalKit</h1>\n<button id="b">Click me</button>';
 const tc=h('textarea',{placeholder:'h1{color:tomato}'});tc.value='body{font-family:system-ui;padding:12px}';
 const tj=h('textarea',{placeholder:'JS here'});tj.value="document.getElementById('b').onclick=()=>document.body.style.background='#ffe'";
 const fr=h('iframe',{sandbox:'allow-scripts',style:'width:100%;height:340px;border:1px solid var(--line);border-radius:10px;background:#fff'});
 const go=()=>{fr.srcdoc='<!doctype html><style>'+tc.value+'</style>'+ta.value+'<scr'+'ipt>try{'+tj.value.replace(/<\/script/gi,'<\\/script')+'}catch(e){document.body.innerHTML+="<pre style=color:red>"+e+"</pre>"}</scr'+'ipt>'};
 const b=h('button',{onclick:go},'Run');go();
 return h('div',{},h('div',{class:'row'},h('label',{},'HTML'),h('label',{},'CSS'),h('label',{},'JavaScript'),b),
  h('div',{class:'pgrid'},ta,tc,tj),h('p',{class:'mut'},'Runs in a sandboxed iframe, fully offline.'),fr)});
// ---- references
const refTool=(cat,n,d,rows)=>LK.panel(cat,n,d,()=>{
 const s=h('input',{type:'search',placeholder:'Filter...',style:'width:100%'}),box=h('div',{class:'ref'});
 const draw=()=>{box.innerHTML='';const q=s.value.toLowerCase();
  const m=rows.filter(r=>!q||r[0].toLowerCase().includes(q)||r[1].toLowerCase().includes(q));
  if(!m.length)box.append(h('div',{class:'empty'},'Nothing matches'));
  m.forEach(r=>box.append(h('div',{class:'refrow'},h('code',{},r[0]),h('span',{},r[1]))))};
 s.oninput=draw;draw();return h('div',{},s,box)});
refTool('Developer','Git Commands','Searchable git cheat-sheet',[['git init','Create a new repository in this folder'],['git clone <url>','Download a remote repository'],['git status','Show changed and staged files'],['git add <file>','Stage a file for commit'],['git add .','Stage everything'],['git commit -m "msg"','Commit staged changes'],['git log --oneline','Compact commit history'],['git diff','Show unstaged changes'],['git diff --staged','Show staged changes'],['git branch','List branches'],['git switch -c <name>','Create and switch to a branch'],['git switch <name>','Switch branch'],['git merge <name>','Merge a branch into the current one'],['git pull','Fetch and merge remote changes'],['git push','Upload commits to the remote'],['git push -u origin <branch>','First push of a new branch'],['git remote -v','Show remotes'],['git remote add origin <url>','Connect to a remote'],['git restore <file>','Discard local changes to a file'],['git restore --staged <file>','Unstage a file'],['git reset --hard HEAD','Throw away all local changes'],['git revert <commit>','Undo a commit with a new commit'],['git stash','Put changes aside temporarily'],['git stash pop','Bring back stashed changes'],['git tag v1.0','Tag the current commit'],['git fetch','Download remote state without merging'],['git config --global user.name "X"','Set your author name'],['git config --global user.email "x@y.z"','Set your author email'],['git rm <file>','Delete a file and stage the deletion'],['git mv a b','Rename a tracked file'],['git show <commit>','Show a commit\'s changes'],['.gitignore','File listing paths git should ignore']]);
refTool('Developer','HTTP Headers Reference','Common request and response headers',[['Accept','Client: content types it understands'],['Accept-Encoding','Client: compression it supports (gzip, br)'],['Authorization','Client: credentials, e.g. Bearer <token>'],['Cache-Control','Both: caching rules (no-cache, max-age=...)'],['Content-Type','Both: media type of the body'],['Content-Length','Both: body size in bytes'],['Cookie','Client: stored cookies sent to the server'],['Set-Cookie','Server: store a cookie on the client'],['User-Agent','Client: app/browser identity'],['Host','Client: target host (required in HTTP/1.1)'],['Referer','Client: page that linked here'],['Origin','Client: origin of a cross-site request'],['Access-Control-Allow-Origin','Server: who may read the response (CORS)'],['Access-Control-Allow-Headers','Server: allowed custom headers (CORS)'],['Location','Server: redirect target (with 3xx)'],['ETag','Server: version tag for caching'],['If-None-Match','Client: send ETag, get 304 if unchanged'],['Last-Modified','Server: when the resource changed'],['Expires','Server: cache expiry date'],['Server','Server: software name'],['WWW-Authenticate','Server: auth challenge (with 401)'],['Retry-After','Server: when to retry (with 429/503)'],['X-Requested-With','Client: marks AJAX requests'],['Content-Disposition','Server: download filename (attachment)'],['Content-Encoding','Server: body compression used'],['Transfer-Encoding','Server: chunked streaming'],['Vary','Server: which headers change the response'],['Strict-Transport-Security','Server: force HTTPS (HSTS)'],['X-Content-Type-Options','Server: nosniff blocks MIME sniffing'],['X-Frame-Options','Server: DENY/SAMEORIGIN frames'],['Content-Security-Policy','Server: allowed content sources'],['DNT','Client: do-not-track request (mostly ignored)'],['Upgrade-Insecure-Requests','Client: prefers HTTPS versions']]);
// ---- font pairing (curated, offline preview with system fallbacks)
const PAIRS=[['Playfair Display','Source Sans 3','Georgia,serif','system-ui,sans-serif','Elegant editorial contrast'],['Inter','Inter','system-ui,sans-serif','system-ui,sans-serif','One family, two weights - safe and clean'],['Merriweather','Open Sans','Georgia,serif','system-ui,sans-serif','Readable long-form combo'],['Montserrat','Lora','Verdana,sans-serif','Georgia,serif','Modern geometric + warm serif'],['Oswald','Merriweather','Impact,sans-serif','Georgia,serif','Condensed headlines, classic body'],['Raleway','Roboto','system-ui,sans-serif','system-ui,sans-serif','Thin elegant + neutral workhorse'],['Space Grotesk','IBM Plex Sans','Verdana,sans-serif','system-ui,sans-serif','Techy and sharp'],['Libre Baskerville','Work Sans','Georgia,serif','system-ui,sans-serif','Bookish and friendly']];
LK.panel('Design','Font Pairing','Curated heading + body font pairs',()=>{
 const g=h('div',{class:'dgrid'});
 PAIRS.forEach(([a,b,fa,fb,note])=>g.append(h('div',{class:'card'},h('div',{style:'font:700 22px '+fa},a),h('div',{style:'font:15px '+fb+';color:var(--mut)'},b+' - body text looks like this. 123'),h('div',{class:'mut',style:'font-size:12px;margin-top:6px'},note))));
 return h('div',{},h('p',{class:'mut'},'Previews use similar system fonts when offline; on Google Fonts the names are exact.'),g)});
// ---- font inspector
LK.file('Design','Font Inspector','Open TTF/OTF/WOFF: names, metrics, tables, live sample',{kinds:['any'],accept:'.ttf,.otf,.woff',run:async(fs,o,out)=>{
 await loadScript('lib/opentype.min.js');const font=opentype.parse(await fs[0].arrayBuffer()),n=font.names||{};
 const g=k=>{const v=n[k];return v&&(v.en||Object.values(v)[0])||'-'};
 const rows=[['Family',g('fontFamily')],['Subfamily',g('fontSubfamily')],['Full name',g('fullName')],['Version',g('version')],['Designer',g('designer')],['Manufacturer',g('manufacturer')],['License',g('license')],['Glyphs',font.numGlyphs],['Units per em',font.unitsPerEm],['Ascender',font.ascender],['Descender',font.descender],['Tables',Object.keys(font.tables).join(', ')]];
 out.clear();const w=h('div');rows.forEach(r=>w.append(h('div',{class:'refrow'},h('b',{},r[0]),h('span',{},String(r[1])))));
 const c=h('canvas',{style:'max-width:100%;background:#fff;border:1px solid var(--line);border-radius:8px;margin-top:8px'});c.width=620;c.height=150;
 const x=c.getContext('2d');x.fillStyle='#151515';try{font.getPath('LocalKit AaBbGg 123',12,105,64).draw(x)}catch(e){}
 w.append(c);out.html(w)}});
// ---- cURL to fetch / axios / httpie
LK.text('Developer','cURL to Code','Convert a curl command to fetch, axios or httpie',(s,o)=>{
 const url=(s.match(/https?:\/\/[^\s'"]+/)||[])[0]||'URL';
 const m=(s.match(/-X\s*(\w+)/)||[])[1]||(/-d|--data/.test(s)?'POST':'GET');
 const hd=[...s.matchAll(/-H\s*['"]([^:]+):\s*([^'"]+)['"]/g)].map(x=>[x[1],x[2]]);
 const d=(s.match(/(?:-d|--data(?:-raw)?)\s*'([^']*)'/)||s.match(/(?:-d|--data(?:-raw)?)\s*"([^"]*)"/)||[])[1];
 if(o.fmt=='fetch')return `fetch('${url}', {\n  method: '${m}',\n  headers: {\n${hd.map(x=>`    '${x[0]}': '${x[1]}'`).join(',\n')}\n  }`+(d?`,\n  body: '${d}'`:'')+'\n}).then(r => r.json()).then(console.log);';
 if(o.fmt=='axios')return `const axios = require('axios');\n\naxios({\n  method: '${m.toLowerCase()}',\n  url: '${url}',\n  headers: {\n${hd.map(x=>`    '${x[0]}': '${x[1]}'`).join(',\n')}\n  }`+(d?`,\n  data: '${d}'`:'')+'\n}).then(r => console.log(r.data));';
 return `http ${m} ${url}${hd.map(x=>` '${x[0]}:${x[1]}'`).join('')}`+(d?` <<< '${d}'`:'');
},{opts:[{k:'fmt',l:'Output',t:'sel',o:['fetch','axios','httpie']}],sample:"curl -X POST https://api.x.io/v1 -H 'Content-Type: application/json' -d '{\"a\":1}'"});
