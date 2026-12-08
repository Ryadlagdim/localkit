// LocalKit: PDF -> Word (.docx) rebuilt from pdf.js text positions (paragraphs, headings, lists, tables, images, optional OCR).
(function(){
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const cleanTxt=s=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff\u00ad]/g,'').replace(/[\uf0b7\uf0a7\uf0d8\uf076\uf0fc]/g,'\u2022').replace(/\u00a0/g,' ');
const median=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)]};
const FONTS={arial:'Arial',arialmt:'Arial',helvetica:'Arial',calibri:'Calibri',cambria:'Cambria',timesnewroman:'Times New Roman',timesnewromanps:'Times New Roman',times:'Times New Roman',courier:'Courier New',couriernew:'Courier New',georgia:'Georgia',verdana:'Verdana',tahoma:'Tahoma',trebuchetms:'Trebuchet MS',segoeui:'Segoe UI',garamond:'Garamond',palatino:'Palatino Linotype',palatinolinotype:'Palatino Linotype',bookantiqua:'Book Antiqua',centurygothic:'Century Gothic',consolas:'Consolas',comicsansms:'Comic Sans MS',liberationsans:'Arial',liberationserif:'Times New Roman',dejavusans:'Verdana',carlito:'Calibri',caladea:'Cambria',opensans:'Arial',roboto:'Arial'};
function mapFont(name){if(!name)return null;let n=name.replace(/^[A-Z]{6}\+/,'');n=n.split(/[-,]/)[0].replace(/(MT|PS|Std|Pro|Regular|Bold|Italic)$/i,'').toLowerCase().replace(/[^a-z]/g,'');return FONTS[n]||null}
const TERM=/[.!?:;"”')\]]$/;
const BUL=/^[\uf0b7\uf0a7\uf0d8\uf076\uf0fc\u2022\u25cf\u25aa\u25e6\u2023\u25a0\u25cb\u2043\u2219\u00b7*\-\u2013\u2014o]$/;
const NUMM=/^(\(?\d{1,3}[.)]|\(?[a-zA-Z][.)]|\(?[ivxIVX]{1,5}[.)])$/;

async function convert(file,opt={},progress=()=>{}){
 opt={ocr:'auto',lang:'eng',keepBreaks:false,stripHF:true,...opt};
 await loadPdfjs();
 const data=new Uint8Array(await file.arrayBuffer());
 let doc;try{doc=await pdfjsLib.getDocument({data}).promise}catch(e){if(/password/i.test(e.message||e.name))throw Error('This PDF is password protected. Unlock it first with the Unlock PDF tool.');throw Error('Cannot read this PDF: '+(e.message||e))}
 const N=doc.numPages,OPS=pdfjsLib.OPS;
 const stats={pages:N,paragraphs:0,headings:0,listItems:0,tables:0,images:0,ocrPages:0,columnPages:0,textPages:0,skippedPages:[]};
 const pagesData=[];let pageSize=null;
 let ocrWorker=null;
 const ocrPage=async(page,vp0)=>{
  if(!ocrWorker){progress(0,'Loading OCR engine');await loadScript('lib/ocr/tesseract.min.js');const abs=p=>new URL(p,location.href).href.replace(/\/$/,'');ocrWorker=await Tesseract.createWorker(opt.lang,1,{workerPath:abs('lib/ocr/worker.min.js'),corePath:abs('lib/ocr'),langPath:abs('lib/ocr'),gzip:true,workerBlobURL:false})}
  const scale=2.6,vp=page.getViewport({scale}),c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await page.render({canvasContext:x,viewport:vp}).promise;
  const r=await ocrWorker.recognize(c);const d=r.data;const lines=[];
  const src=d.lines&&d.lines.length?d.lines:[];
  for(const l of src){const t=(l.text||'').replace(/\s+/g,' ').trim();const alnum=(t.match(/[\p{L}\p{N}]/gu)||[]).length;if(!t||alnum<2||alnum/t.length<.55||(l.confidence!==undefined&&l.confidence<45))continue;const bb=l.bbox,hpx=bb.y1-bb.y0;const size=Math.max(6,hpx/scale*.78);
   lines.push({y:bb.y1/scale-hpx/scale*.2,x0:bb.x0/scale,x1:bb.x1/scale,size,segs:[{x0:bb.x0/scale,x1:bb.x1/scale,runs:[{text:t,b:false,i:false,size,font:null}]}],ocr:true})}
  return lines};
 for(let pn=1;pn<=N;pn++){
  progress(.05+.55*(pn-1)/N,'Reading page '+pn+' of '+N);
  const page=await doc.getPage(pn),view=page.view,PW=view[2]-view[0],PH=view[3]-view[1];if(!pageSize)pageSize={w:PW,h:PH};
  const [tc,ops]=await Promise.all([page.getTextContent(),page.getOperatorList().catch(()=>null)]);
  // fonts
  const fontNames={};
  for(const fn in tc.styles){try{if(page.commonObjs.has(fn))fontNames[fn]=page.commonObjs.get(fn).name}catch(e){}}
  const items=[];let chars=0;
  for(const it of tc.items){if(typeof it.str!=='string')continue;const tr=it.transform;const size=Math.hypot(tr[0],tr[1])||it.height||10;if(Math.abs(tr[1])>.3*Math.abs(tr[0])+.01&&Math.abs(tr[2])>0.01&&false)continue;
   const fnm=fontNames[it.fontName]||'';const fam=tc.styles[it.fontName]&&tc.styles[it.fontName].fontFamily;
   items.push({s:it.str,x:tr[4]-view[0],y:PH-(tr[5]-view[1]),size,w:it.width,b:/bold|black|heavy|semibold|demi/i.test(fnm),i:/italic|oblique/i.test(fnm),font:mapFont(fnm),gen:fam,eol:it.hasEOL,rot:Math.abs(tr[1])>Math.abs(tr[0])*.5});
   if(it.str.trim())chars+=it.str.trim().length}
  // images
  const imgs=[];
  if(ops){let ctm=[1,0,0,1,0,0];const stack=[];const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
   for(let k=0;k<ops.fnArray.length;k++){const fn=ops.fnArray[k],a=ops.argsArray[k];
    if(fn===OPS.save)stack.push(ctm.slice());else if(fn===OPS.restore){if(stack.length)ctm=stack.pop()}
    else if(fn===OPS.transform)ctm=mul(ctm,a);
    else if(fn===OPS.paintFormXObjectBegin){stack.push(ctm.slice());if(a&&a[0])ctm=mul(ctm,a[0])}
    else if(fn===OPS.paintFormXObjectEnd){if(stack.length)ctm=stack.pop()}
    else if(fn===OPS.paintImageXObject||fn===OPS.paintInlineImageXObject||fn===OPS.paintImageXObjectRepeat){
     const w=Math.hypot(ctm[0],ctm[1]),hh=Math.hypot(ctm[2],ctm[3]);if(w<14||hh<14)continue;
     const x=Math.min(ctm[4],ctm[4]+ctm[0]+ctm[2])-view[0],yb=Math.min(ctm[5],ctm[5]+ctm[1]+ctm[3])-view[1];
     imgs.push({name:fn===OPS.paintInlineImageXObject?null:a[0],inline:fn===OPS.paintInlineImageXObject?a[0]:null,x,top:PH-(yb+hh),w,h:hh})}}}
  const bigImg=imgs.some(m=>m.w*m.h>.55*PW*PH);
  let lines=null,ocrUsed=false;
  const hasText=!(chars<8||(bigImg&&chars<30));
  const pathOps=ops?ops.fnArray.filter(f=>f===OPS.constructPath).length:0;const blank=chars===0&&!imgs.length&&pathOps<20;
  if(blank)stats.blankPages=(stats.blankPages||0)+1;
  const needOcr=!blank&&(opt.ocr==='always'||(opt.ocr==='auto'&&!hasText));
  if(needOcr){try{lines=await ocrPage(page);ocrUsed=true;stats.ocrPages++;(stats.ocrList=stats.ocrList||[]).push({pn,chars,bigImg})}catch(e){stats.skippedPages.push(pn+' (OCR failed: '+(e.message||e)+')');lines=[]}}
  else if(blank){lines=[]}
  else if(!hasText&&opt.ocr==='never'){stats.skippedPages.push(pn+' (no text layer; OCR off)');lines=[]}
  else{lines=buildLines(items.filter(i=>!i.rot||true),PW);stats.textPages++}
  // pull image data (skip full-page backgrounds when text exists)
  const keep=[];
  if(!ocrUsed){for(const m of imgs){if(m.w*m.h>.55*PW*PH&&hasText)continue;try{
     let im=m.inline;if(!im)im=await new Promise((res,rej)=>{let done=false;const t=setTimeout(()=>{if(!done)rej(Error('timeout'))},2500);try{page.objs.get(m.name,v=>{done=true;clearTimeout(t);res(v)})}catch(e){clearTimeout(t);rej(e)}});
     const png=await imgToPng(im);if(png)keep.push({...m,png})}catch(e){}}}
  pagesData.push({pn,PW,PH,lines,imgs:keep,ocr:ocrUsed,items});
  page.cleanup&&page.cleanup()}
 if(ocrWorker)await ocrWorker.terminate();
 progress(.62,'Rebuilding paragraphs');
 // ---- header/footer removal
 if(opt.stripHF&&N>=2){const cnt={};const norm=t=>t.toLowerCase().replace(/\d+/g,'#').replace(/\s+/g,' ').trim();
  for(const p of pagesData){if(p.ocr)continue;p._hf=new Set();p.lines.forEach((l,i)=>{const t=lineText(l);if(!t)return;const band=l.y<p.PH*.085||l.y>p.PH*.915;if(!band)return;const k=norm(t);if(/^(page\s*)?#(\s*(of|\/|de)\s*#)?$/.test(k)||/^-?\s*#\s*-?$/.test(k)){p._hf.add(i);return}(cnt[k]=cnt[k]||new Set()).add(p.pn)})}
  for(const p of pagesData){if(p.ocr)continue;p.lines.forEach((l,i)=>{const t=lineText(l);if(!t)return;const k=norm(t);if(cnt[k]&&cnt[k].size>=Math.max(2,Math.ceil(N*.5))&&(l.y<p.PH*.085||l.y>p.PH*.915))p._hf.add(i)});p.lines=p.lines.filter((l,i)=>!p._hf.has(i))}
  // repeated images in band (logos)
  const ic={};for(const p of pagesData)for(const m of p.imgs){const k=Math.round(m.x/8)+'_'+Math.round(m.top/8)+'_'+Math.round(m.w/8);(ic[k]=ic[k]||new Set()).add(p.pn)}
  for(const p of pagesData)p.imgs=p.imgs.filter(m=>{const k=Math.round(m.x/8)+'_'+Math.round(m.top/8)+'_'+Math.round(m.w/8);return !(ic[k].size>=Math.max(2,Math.ceil(N*.5))&&(m.top<p.PH*.12||m.top>p.PH*.88))})}
 // ---- body metrics
 const sizeChars={};let allX0=[],allX1=[];
 for(const p of pagesData)for(const l of p.lines)for(const s of l.segs)for(const r of s.runs){const k=Math.round(r.size*2)/2;sizeChars[k]=(sizeChars[k]||0)+r.text.length}
 let body=11;{let best=0;for(const k in sizeChars)if(sizeChars[k]>best){best=sizeChars[k];body=+k}}
 const textPagesData=pagesData.filter(p=>p.lines.length);
 for(const p of textPagesData){const xs=p.lines.filter(l=>lineText(l).length>25).map(l=>l.x0);const xe=p.lines.filter(l=>lineText(l).length>25).map(l=>l.x1);allX0.push(...xs);allX1.push(...xe)}
 const sorted=a=>[...a].sort((x,y)=>x-y);
 const marginL=allX0.length?Math.min(Math.max(sorted(allX0)[Math.floor(allX0.length*.05)],28),110):72;
 const marginR=allX1.length?Math.min(Math.max(pageSize.w-sorted(allX1)[Math.floor(allX1.length*.95)],28),110):72;
 const tops=[],bots=[];for(const p of textPagesData){if(p.lines.length){tops.push(Math.min(...p.lines.map(l=>l.y-l.size)));bots.push(Math.max(...p.lines.map(l=>l.y)))}}
 const marginT=Math.min(Math.max(median(tops)||54,36),100),marginB=Math.min(Math.max(pageSize.h-(median(bots)||pageSize.h-54),36),100);
 // heading sizes
 const hsz=Object.keys(sizeChars).map(Number).filter(k=>k>=body*1.14&&sizeChars[k]>0).sort((a,b)=>b-a);
 const headLevels=[];for(const k of hsz){if(!headLevels.length||headLevels[headLevels.length-1]-k>0.9)headLevels.push(k)}
 const levelOf=sz=>{if(sz<body*1.14)return 0;let best=0,bd=1e9;headLevels.forEach((k,i)=>{const d=Math.abs(k-sz);if(d<bd){bd=d;best=i}});return Math.min(3,best+1)};
 // dominant font
 const fontCount={};for(const p of pagesData)for(const it of p.items)if(it.font)fontCount[it.font]=(fontCount[it.font]||0)+it.s.length;
 let defFont=Object.keys(fontCount).sort((a,b)=>fontCount[b]-fontCount[a])[0];
 if(!defFont){const g=pagesData.flatMap(p=>p.items).map(i=>i.gen).filter(Boolean);defFont=g.length&&/serif$/.test(g[0])&&!/sans/.test(g[0])?'Times New Roman':'Calibri'}
 // ---- blocks
 const blocks=[];const media=[];
 const pitch=[];
 for(const p of pagesData){
  progress(.62+.28*(p.pn-1)/N,'Structuring page '+p.pn);
  const pb=pageBlocks(p,{body,marginL,marginR,levelOf,pitch,stats});
  // images by position
  const all=[...pb.map(b=>({y:b.y,b})),...p.imgs.map(m=>({y:m.top,b:{t:'img',png:m.png,w:m.w,h:m.h,x:m.x,y:m.top}}))].sort((a,b)=>a.y-b.y);
  // keep columns order: blocks already in reading order; images inserted by y relative to blocks' y only when not in columns
  const ordered=[];let ii=0;const imgs=p.imgs.length?all.filter(e=>e.b.t==='img'):[];
  if(!p.cols){ordered.push(...all.map(e=>e.b))}else{const text=pb;const im=imgs.map(e=>e.b);let ip=0;for(const b of text){while(ip<im.length&&im[ip].y<b.y&&b.col===undefined)ordered.push(im[ip++]);ordered.push(b)}while(ip<im.length)ordered.push(im[ip++])}
  if(opt.keepBreaks&&blocks.length&&ordered.length)ordered[0].pbb=true;
  else if(blocks.length&&ordered.length){ // merge paragraph continuing over a page break
   const last=blocks[blocks.length-1],first=ordered[0];
   if(last.t==='p'&&first.t==='p'&&!last.list&&!first.list&&!last.level&&!first.level&&!TERM.test(lastText(last))&&/^[a-z\u00e0-\u00ff]/.test(firstText(first))&&Math.abs(last.size-first.size)<1){first.merge=true}}
  blocks.push(...ordered);
  stats.images+=p.imgs.length}
 // merge across pages
 for(let i=blocks.length-1;i>0;i--){if(blocks[i].merge&&blocks[i-1].t==='p'){const a=blocks[i-1],b=blocks[i];const sp=/-$/.test(lastText(a))?'':' ';a.runs.push({text:sp,b:false,i:false,size:a.size},...b.runs);blocks.splice(i,1)}}
 const lineH=median(pitch);const ratio=lineH&&body?Math.min(1.9,Math.max(1,lineH/body)):1.2;
 progress(.92,'Writing the Word file');
 const out=await writeDocx(blocks,{body,defFont,pageSize,marginL,marginR,marginT,marginB,headLevels,ratio,stats,title:file.name.replace(/\.pdf$/i,'')});
 return{blob:out,stats,blocks:blocks.length}}

function lineText(l){return l.segs.map(s=>s.runs.map(r=>r.text).join('')).join(' ').replace(/\s+/g,' ').trim()}
const lastText=p=>p.runs.length?p.runs.map(r=>r.text).join('').trim():'';
const firstText=p=>p.runs.map(r=>r.text).join('').trim();

async function imgToPng(im){
 if(!im)return null;let w=im.width,h=im.height;if(!w||!h)return null;
 const c=document.createElement('canvas');const sc=Math.min(1,2000/Math.max(w,h));c.width=Math.max(1,Math.round(w*sc));c.height=Math.max(1,Math.round(h*sc));const x=c.getContext('2d');
 if(im.bitmap){x.drawImage(im.bitmap,0,0,c.width,c.height)}
 else if(im.data){const id=new ImageData(w,h),d=id.data,s=im.data;
  if(im.kind===3||s.length===w*h*4)d.set(s.subarray?s.subarray(0,w*h*4):s);
  else if(im.kind===2||s.length===w*h*3){for(let i=0,j=0;i<w*h;i++,j+=3){d[i*4]=s[j];d[i*4+1]=s[j+1];d[i*4+2]=s[j+2];d[i*4+3]=255}}
  else if(im.kind===1){const rb=(w+7)>>3;for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const bit=(s[yy*rb+(xx>>3)]>>(7-(xx&7)))&1;const v=bit?255:0,o=(yy*w+xx)*4;d[o]=d[o+1]=d[o+2]=v;d[o+3]=255}}
  else if(s.length===w*h){for(let i=0;i<w*h;i++){d[i*4]=d[i*4+1]=d[i*4+2]=s[i];d[i*4+3]=255}}
  else return null;
  if(sc<1){const t=document.createElement('canvas');t.width=w;t.height=h;t.getContext('2d').putImageData(id,0,0);x.drawImage(t,0,0,c.width,c.height)}else x.putImageData(id,0,0)}
 else return null;
 const bl=await new Promise(r=>c.toBlob(r,'image/png'));return{bytes:new Uint8Array(await bl.arrayBuffer()),w:c.width,h:c.height}}

// ---- text items -> lines
function buildLines(items,PW){
 const its=items.filter(i=>i.s.trim().length).sort((a,b)=>a.y-b.y||a.x-b.x);
 const rows=[];
 for(const it of its){let row=null;for(let k=rows.length-1;k>=Math.max(0,rows.length-6);k--){const r=rows[k];const tol=Math.max(1.5,.32*Math.max(it.size,r.size));const sup=it.size<r.size*.85||r.size<it.size*.85;if(Math.abs(it.y-r.y)<=(sup?Math.max(tol,.55*Math.max(it.size,r.size)):tol)){row=r;break}}
  if(!row){row={y:it.y,size:it.size,items:[]};rows.push(row)}
  row.items.push(it);if(it.s.trim()&&it.size>=row.size*.95){row.size=Math.max(row.size,it.size);}}
 const lines=[];
 for(const r of rows){const its2=r.items.sort((a,b)=>a.x-b.x);
  const segs=[];let seg=null,prevEnd=null,prevIt=null;
  for(const it of its2){const fs=Math.max(it.size,4);
   const gap=prevEnd===null?0:it.x-prevEnd;
   if(!seg||gap>Math.max(2.4*fs,20)&&it.s.trim()){if(seg&&!seg.runs.length)segs.pop();seg={x0:it.x,x1:it.x+it.w,runs:[]};segs.push(seg)}
   else if(gap>.14*fs&&seg.runs.length){const last=seg.runs[seg.runs.length-1];if(!/\s$/.test(last.text)&&!/^\s/.test(it.s))last.text+=' '}
   if(it.s.length){const rr=seg.runs[seg.runs.length-1];const t=it.s;
    if(rr&&rr.b===it.b&&rr.i===it.i&&Math.abs(rr.size-it.size)<.6&&rr.font===it.font)rr.text+=t;else seg.runs.push({text:t,b:it.b,i:it.i,size:it.size,font:it.font})}
   seg.x1=Math.max(seg.x1,it.x+it.w);prevEnd=Math.max(prevEnd??-1e9,it.x+it.w);prevIt=it}
  const segs2=segs.map(s=>{while(s.runs.length&&!s.runs[0].text.trim()&&s.runs.length>1)s.runs.shift();if(s.runs.length){s.runs[0].text=s.runs[0].text.replace(/^\s+/,'');const e=s.runs[s.runs.length-1];e.text=e.text.replace(/\s+$/,'')}s.runs=s.runs.filter(x=>x.text.length);return s}).filter(s=>s.runs.length&&s.runs.some(x=>x.text.trim()));
  if(!segs2.length)continue;
  // dominant size
  const cs={};let tot=0;for(const s of segs2)for(const x of s.runs){const k=Math.round(x.size*2)/2;cs[k]=(cs[k]||0)+x.text.length;tot+=x.text.length}
  let size=r.size;{let b=0;for(const k in cs)if(cs[k]>b){b=cs[k];size=+k}}
  lines.push({y:r.y,x0:segs2[0].x0,x1:Math.max(...segs2.map(s=>s.x1)),size,segs:segs2})}
 return lines.sort((a,b)=>a.y-b.y||a.x0-b.x0)}

// ---- one page: lines -> blocks
function pageBlocks(p,ctx){
 const {body,marginL,marginR,levelOf,pitch,stats}=ctx;const PW=p.PW,PH=p.PH;let lines=p.lines;const out=[];
 if(p.ocr){return ocrBlocks(p,ctx)}
 // column detection
 let gut=null;
 {const tl=lines.filter(l=>l.segs.length>=1);const cands={};let nTwo=0;
  for(const l of tl){if(l.segs.length<2)continue;for(let k=0;k<l.segs.length-1;k++){const a=l.segs[k],b=l.segs[k+1];const gs=a.x1,ge=b.x0;if(ge-gs>10&&gs>PW*.3&&ge<PW*.72&&a.x1-a.x0>PW*.22&&b.x1-b.x0>PW*.18){const mid=Math.round((gs+ge)/2/6)*6;cands[mid]=(cands[mid]||0)+1;nTwo++}}}
  let best=0,bm=null;for(const k in cands)if(cands[k]>best){best=cands[k];bm=+k}
  if(bm!==null&&best>=6&&best>=tl.length*.3){const xg=bm;
   // all gap-spanning check
   gut=xg}}
 if(gut!==null){p.cols=true;stats.columnPages++;
  const L=[],R=[],full=[];const seq=[];
  for(const l of lines){const left=l.segs.filter(s=>s.x1<=gut+4),right=l.segs.filter(s=>s.x0>=gut-4&&!(s.x1<=gut+4));const cross=l.segs.some(s=>s.x0<gut-8&&s.x1>gut+8);
   if(cross||(!left.length&&!right.length))seq.push({type:'full',l});else{if(left.length&&right.length){seq.push({type:'two',left:[mk(l,left)],right:[mk(l,right)]})}else if(left.length)seq.push({type:'two',left:[mk(l,left)],right:[]});else seq.push({type:'two',left:[],right:[mk(l,right)]})}}
  function mk(l,segs){return{y:l.y,x0:segs[0].x0,x1:Math.max(...segs.map(s=>s.x1)),size:l.size,segs}}
  // group consecutive 'two'
  let i=0;const res=[];
  while(i<seq.length){if(seq[i].type==='full'){res.push(...textBlocks([seq[i].l],ctx,{left:marginL,right:PW-marginR}));i++;continue}
   const Lc=[],Rc=[];while(i<seq.length&&seq[i].type==='two'){Lc.push(...seq[i].left);Rc.push(...seq[i].right);i++}
   const lb=textBlocks(Lc,ctx,{left:Math.min(...Lc.map(l=>l.x0),gut),right:gut-6}),rb=textBlocks(Rc,ctx,{left:Math.min(...Rc.map(l=>l.x0),PW),right:PW-marginR});
   lb.forEach(b=>b.col=0);rb.forEach(b=>b.col=1);res.push(...lb,...rb)}
  return res}
 p.cols=false;
 return textBlocks(lines,ctx,{left:marginL,right:PW-marginR},true)}

function ocrBlocks(p,ctx){
 const {body,marginL,levelOf,stats}=ctx;const lines=p.lines;const out=[];
 // group tesseract lines into paragraphs by vertical gap
 let cur=null;
 for(const l of lines.sort((a,b)=>a.y-b.y)){const t=l.segs[0].runs[0].text;
  const gap=cur?l.y-cur.lastY:0;
  if(cur&&gap<l.size*1.9&&Math.abs(l.size-cur.size)<l.size*.28&&Math.abs(l.x0-cur.x0)<l.size*2.5+10){cur.text+=(/-$/.test(cur.text)?'':' ')+t;cur.lastY=l.y;cur.x1=Math.max(cur.x1,l.x1);cur.lines++}
  else{if(cur)out.push(cur);cur={t:'p',y:l.y,size:l.size,x0:l.x0,x1:l.x1,lastY:l.y,text:t,lines:1,gapBefore:cur?gap:0}}}
 if(cur)out.push(cur);
 return out.map((c,i)=>{const lv=c.lines<=2?levelOf(c.size*1.12):0;const centered=Math.abs((c.x0+c.x1)/2-p.PW/2)<p.PW*.03&&c.x0>marginL+15;
  stats.paragraphs++;if(lv)stats.headings++;
  const bm=c.text.match(/^[\u2022*\-\u2013\u00b7o]\s+(.+)/);if(bm)stats.listItems++;return{t:'p',y:c.y-c.size,size:c.size,runs:[{text:bm?bm[1]:c.text,b:false,i:false,size:c.size,font:null}],list:bm?{kind:'bul',start:1,fmt:'decimal'}:undefined,hang:bm?18:undefined,align:centered?'center':null,left:Math.max(0,c.x0-marginL)+(bm?18:0),level:bm?0:lv,spaceBefore:Math.min(30,Math.max(0,(c.gapBefore||0)-c.size*1.3))}})}

function listMarker(l){
 const s0=l.segs[0];const t0=s0.runs.map(r=>r.text).join('').trim();
 // marker as own segment
 if(l.segs.length>=2&&t0.length<=4&&(BUL.test(t0)||NUMM.test(t0)))return{marker:t0,rest:l.segs.slice(1),textX:l.segs[1].x0,markX:s0.x0};
 // marker glued to the text
 const m=t0.match(/^([\uf0b7\uf0a7\uf0d8\uf076\uf0fc\u2022\u25cf\u25aa\u25e6\u2023\u25a0\u25cb\u2219\u00b7])\s+(.+)/)||t0.match(/^((?:\d{1,3}|[a-zA-Z])[.)])\s+(.+)/)||t0.match(/^([\-\u2013])\s+(\S.+)/);
 if(m&&s0.runs.length){const first=s0.runs[0];const mk=m[1];const rest=first.text.replace(/^\s*\S+\s+/,'');
  const w=(s0.x1-s0.x0)/Math.max(1,t0.length);const textX=s0.x0+(mk.length+1)*w;
  if(/^\d/.test(mk)&&parseInt(mk)>200)return null;
  const runs=[{...first,text:rest},...s0.runs.slice(1)];return{marker:mk,rest:[{...s0,x0:textX,runs},...l.segs.slice(1)],textX,markX:s0.x0}}
 return null}

function textBlocks(lines,ctx,area,allowTables){
 const {body,levelOf,pitch,stats}=ctx;const out=[];
 lines=lines.slice().sort((a,b)=>a.y-b.y||a.x0-b.x0);
 const width=area.right-area.left;
 // table detection over runs of multi-segment lines
 const isRow=l=>l.segs.length>=2&&!listMarker(l);
 const used=new Array(lines.length).fill(null);
 if(allowTables!==false){
  let i=0;while(i<lines.length){if(!isRow(lines[i])){i++;continue}
   let j=i;const rows=[lines[i]];
   while(j+1<lines.length){const nx=lines[j+1],pv=lines[j];const dy=nx.y-pv.y;
    if(isRow(nx)&&dy<Math.max(pv.size,nx.size)*2.4){rows.push(nx);j++;continue}
    // continuation line of a wrapped cell
    if(nx.segs.length===1&&j+2<lines.length&&isRow(lines[j+2])&&dy<Math.max(pv.size,nx.size)*1.8&&nx.x0>area.left+Math.max(pv.size*2,12)){rows.push({...nx,cont:true});j++;continue}
    break}
   if(rows.filter(r=>!r.cont).length>=2){const t=asTable(rows);if(t){const idx=[];for(let k=i;k<=j;k++)idx.push(k);idx.forEach(k=>used[k]='tbl');out.push({t:'tbl',y:lines[i].y-lines[i].size,..._tbl(t,rows),rows:t.rows,cols:t.cols});stats.tables++;i=j+1;continue}}
   i=j+1}}
 function _tbl(t,rows){return{}}
 function asTable(rows){
  const real=rows.filter(r=>!r.cont);
  const iv=[];for(const r of real)for(const s of r.segs)iv.push([s.x0,s.x1]);
  iv.sort((a,b)=>a[0]-b[0]);const bands=[];for(const v of iv){const b=bands[bands.length-1];if(b&&v[0]<=b[1]+5){b[1]=Math.max(b[1],v[1])}else bands.push([v[0],v[1]])}
  if(bands.length<2||bands.length>14)return null;
  // each band covered by >=2 rows
  const cov=bands.map(b=>real.filter(r=>r.segs.some(s=>s.x0>=b[0]-1&&s.x1<=b[1]+1)).length);
  if(cov.filter(c=>c>=2).length<2)return null;
  // reject: rows whose bands rarely line up (justified prose broken into pieces)
  const multi=real.filter(r=>{const used=new Set(r.segs.map(s=>bands.findIndex(b=>s.x0>=b[0]-1&&s.x1<=b[1]+1)));return used.size>=2}).length;
  if(multi<Math.ceil(real.length*.6))return null;
  const trows=[];let lastRow=null;
  for(const r of rows){const cells=bands.map(()=>[]);
   if(r.cont){const s=r.segs[0];const bi=bands.findIndex(b=>s.x0>=b[0]-3&&s.x0<=b[1]);if(bi<0||!lastRow)continue;lastRow.cells[bi].push(...[{text:' ',b:false,i:false,size:s.runs[0].size},...s.runs]);continue}
   for(const s of r.segs){const bi=bands.findIndex(b=>s.x0>=b[0]-1&&s.x0<=b[1]+1);if(bi<0)continue;if(cells[bi].length)cells[bi].push({text:' ',b:false,i:false,size:s.runs[0].size});cells[bi].push(...s.runs)}
   lastRow={cells,y:r.y,size:r.size};trows.push(lastRow)}
  // column widths
  const cols=bands.map((b,k)=>{const nextStart=k+1<bands.length?bands[k+1][0]:null;const ss=real.flatMap(r=>r.segs.filter(s=>s.x0>=b[0]-1&&s.x1<=b[1]+1));const sp=a=>a.length?Math.max(...a)-Math.min(...a):0;const right=ss.length>=2&&sp(ss.map(s=>s.x1))<2.5&&sp(ss.map(s=>s.x0))>5;return{x0:b[0],x1:b[1],right,w:(nextStart!==null?nextStart:b[1]+8)-b[0]}});
  return{rows:trows,cols}}
 // paragraphs
 let cur=null;let prev=null;let prevIdx=-1;const flush=()=>{if(cur){out.push(cur);cur=null}};
 let listCtx=null;
 for(let k=0;k<lines.length;k++){const l=lines[k];
  if(used[k]==='tbl'){flush();prev=null;listCtx=null;continue}
  const dy=prev?l.y-prev.y:0;
  let lm=listMarker(l);if(lm&&(levelOf(l.size)>0||(l.segs.every(s=>s.runs.every(r=>r.b))&&!BUL.test(lm.marker))))lm=null;
  const txtRuns=(segs)=>{const r=[];segs.forEach((s,i)=>{if(i>0)r.push({text:'\t',b:false,i:false,size:l.size,tab:true,x:s.x0});r.push(...s.runs.map(x=>({...x})))});return r};
  const bold=l.segs.every(s=>s.runs.every(r=>r.b||!r.text.trim()));
  const center=(l.x0+l.x1)/2;const isCentered=Math.abs(center-(area.left+area.right)/2)<width*.025&&l.x0>area.left+width*.08&&l.x1<area.right-width*.08;
  if(lm){flush();
   const runs=txtRuns(lm.rest);const numbered=!BUL.test(lm.marker);
   cur={allBold:bold,nLines:1,t:'p',y:l.y-l.size,size:l.size,x0:lm.textX,x1:l.x1,lastY:l.y,runs,left:Math.max(0,lm.textX-area.left),hang:Math.max(6,lm.textX-lm.markX),list:{kind:numbered?'num':'bul',start:numbered?parseInt(lm.marker.replace(/\D/g,''))||(/^[a-z]/i.test(lm.marker)?lm.marker.toLowerCase().charCodeAt(0)-96:1):1,fmt:/^\(?\d/.test(lm.marker)?'decimal':/^[ivx]+/i.test(lm.marker)&&lm.marker.length>1?'roman':'alpha',markX:lm.markX},lastLine:l,marker:lm.marker,spaceBefore:prev?Math.max(0,dy-l.size*1.35):0,tabs:[]};
   stats.listItems++;prev=l;listCtx=true;continue}
  if(l.segs.length>=2){flush();const runs=txtRuns(l.segs);cur={t:'p',y:l.y-l.size,size:l.size,x0:l.x0,x1:l.x1,lastY:l.y,runs,left:Math.max(0,l.x0-area.left),tabs:l.segs.slice(1).map(s=>({pos:Math.max(0,s.x0-area.left),right:Math.abs(s.x1-area.right)<8&&s.x0>area.left+width*.5,end:Math.max(0,s.x1-area.left)})),spaceBefore:prev?Math.max(0,dy-l.size*1.35):0,lastLine:l,single:true};prev=l;listCtx=null;flush();continue}
  // single-segment prose line
  const lvl=levelOf(l.size)||0;
  let join=false;
  if(cur&&!cur.single&&prev){
   const sameSize=Math.abs(l.size-cur.size)<=.8;
   const lineGap=dy>0.55*l.size&&dy<1.75*Math.max(l.size,cur.size);
   const sameBold=cur.allBold===bold;
   let alignOk;
   if(cur.list)alignOk=Math.abs(l.x0-cur.x0)<=6;
   else{const curLeft=cur.firstX!==undefined?cur.x0:cur.x0;alignOk=Math.abs(l.x0-cur.x0)<=5||(cur.nLines===1&&l.x0<cur.x0-3&&cur.x0-l.x0<60)||(cur.centered&&isCentered)}
   const prevShort=prev.x1<area.right-width*.2&&TERM.test(cur.lastText||'')&&!cur.centered;
   join=sameSize&&lineGap&&sameBold&&alignOk&&!prevShort&&!(cur.level&&!lvl)&&!(lvl&&!cur.level)}
  if(join){const last=cur.runs[cur.runs.length-1];const hy=/\w-$/.test(last.text)&&/^[a-z]/.test(l.segs[0].runs[0].text);if(!hy&&!/\s$/.test(last.text))cur.runs.push({text:' ',b:false,i:false,size:l.size});cur.runs.push(...l.segs[0].runs.map(x=>({...x})));cur.lastY=l.y;cur.x1=Math.max(cur.x1,l.x1);cur.nLines++;cur.lastText=lineText(l);cur.lastLine=l;prev=l;if(!cur.list)cur.x0=cur.x0}
  else{flush();
   const ind=l.x0-area.left;
   cur={t:'p',y:l.y-l.size,size:l.size,x0:l.x0,x1:l.x1,lastY:l.y,runs:l.segs[0].runs.map(x=>({...x})),left:Math.max(0,ind),nLines:1,centered:isCentered,allBold:bold,level:lvl||0,lastText:lineText(l),spaceBefore:prev?Math.max(0,dy-l.size*1.35):0,lastLine:l};
   if(!lvl&&bold&&l.segs[0].runs.map(r=>r.text).join('').length<90&&!TERM.test(lineText(l))){cur.boldHead=true}
   prev=l}
  if(prev&&k>0&&lines[k-1]!==l){}
 }
 flush();
 // pitch sampling
 for(let k=1;k<lines.length;k++){const dy=lines[k].y-lines[k-1].y;if(dy>0&&dy<lines[k].size*2.2&&Math.abs(lines[k].size-body)<.8&&Math.abs(lines[k-1].size-body)<.8&&used[k]!=='tbl')pitch.push(dy)}
 // finalize blocks: alignment / first-line indent
 for(const b of out){if(b.t!=='p')continue;
  if(b.centered&&!b.list)b.align='center';
  else if(!b.list&&b.nLines===1&&b.x1>area.right-4&&b.x0>area.left+width*.45)b.align='right';
  if(!b.list&&b.nLines>1&&b.left<=4){b.left=0}
  if(b.centered)b.left=0;
  stats.paragraphs++;if(b.level)stats.headings++;
  b.allBold=!!b.allBold}
 return out}

// ---------------------------------------------------------------- docx writer
async function writeDocx(blocks,m){
 const {body,defFont,pageSize,marginL,marginR,marginT,marginB,headLevels,ratio}=m;const tw=pt=>Math.round(pt*20);
 const bodyHalf=Math.round(body*2);
 const usable=pageSize.w-marginL-marginR;
 const media=[];let docPr=1;
 const numDefs=[];// numbered list instances
 const bulletKey={};
 const runXml=(r,ctx)=>{if(r.tab)return'<w:r><w:tab/></w:r>';const t=cleanTxt(r.text);if(!t)return'';
  let pr='';const f=r.font&&r.font!==defFont?r.font:null;if(f)pr+=`<w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:cs="${f}"/>`;
  if(r.b&&!ctx.noBold)pr+='<w:b/>';if(r.i)pr+='<w:i/>';
  if(!ctx.noSize&&Math.abs(r.size-body)>.6){pr+=`<w:sz w:val="${Math.round(r.size*2)}"/><w:szCs w:val="${Math.round(r.size*2)}"/>`}
  return`<w:r>${pr?'<w:rPr>'+pr+'</w:rPr>':''}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`};
 // numbering
 let numId=2;const numXmlNums=[];let curList=null;
 const para=(b,ctx={})=>{let ppr='';
  const lvl=b.level?Math.min(3,b.level):0;
  if(lvl)ppr+=`<w:pStyle w:val="Heading${lvl}"/>`;
  else if(b.list)ppr+='<w:pStyle w:val="ListParagraph"/>';
  if(b.pbb)ppr+='<w:pageBreakBefore/>';
  if(lvl)ppr+='<w:keepNext/>';
  if(b.list){let il=0;if(b.list.ilvl!==undefined)il=b.list.ilvl;ppr+=`<w:numPr><w:ilvl w:val="${il}"/><w:numId w:val="${b.list.numId}"/></w:numPr>`}
  if(b.tabs&&b.tabs.length)ppr+='<w:tabs>'+b.tabs.map(t=>`<w:tab w:val="${t.right?'right':'left'}" w:pos="${tw(t.right?t.end:t.pos)}"/>`).join('')+'</w:tabs>';
  const sb=Math.min(36,b.spaceBefore||0);if(ctx.cell){ppr+='<w:spacing w:before="0" w:after="0"/>'}else if(sb>2.5)ppr+=`<w:spacing w:before="${tw(sb)}"/>`;
  if(b.list){ppr+=`<w:ind w:left="${tw(b.left)}" w:hanging="${tw(b.hang||18)}"/>`}
  else if(!ctx.cell&&b.left>3&&!b.align)ppr+=`<w:ind w:left="${tw(b.left)}"/>`;
  if(b.align)ppr+=`<w:jc w:val="${b.align}"/>`;
  const rc={noBold:!!lvl,noSize:!!lvl};
  let runs=b.runs.map(r=>runXml(r,rc)).join('');
  if(!runs)runs='';
  return`<w:p>${ppr?'<w:pPr>'+ppr+'</w:pPr>':''}${runs}</w:p>`};
 const imgXml=(b)=>{const maxW=usable,sc=Math.min(1,maxW/b.w);const wpt=b.w*sc,hpt=b.h*sc;const id=media.length+1;media.push(b.png);const cx=Math.round(wpt*12700),cy=Math.round(hpt*12700);
  const algn=Math.abs(b.x+b.w/2-pageSize.w/2)<pageSize.w*.04?'<w:pPr><w:jc w:val="center"/></w:pPr>':'';
  return`<w:p>${algn}<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${docPr++}" name="Picture ${id}" descr="Image from the PDF"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="image${id}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImg${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`};
 const tblXml=(b)=>{const cols=b.cols;let total=0;const widths=cols.map(c=>{const w=Math.max(20,c.w);total+=w;return w});const sc=total>usable?usable/total:1;const gw=widths.map(w=>tw(w*sc));
  const firstBold=b.rows[0]&&b.rows[0].cells.every(c=>!c.length||c.every(r=>r.b||!r.text.trim()));
  const isNum=t=>/^[\s$€£¥(+-]*[\d][\d.,\s%)]*$/.test(t.trim());
  let x=`<w:tbl><w:tblPr><w:tblW w:w="${gw.reduce((a,c)=>a+c,0)}" w:type="dxa"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(s=>`<w:${s} w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="30" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="30" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${gw.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
  b.rows.forEach((r,ri)=>{x+='<w:tr>'+((ri===0&&firstBold&&b.rows.length>1)?'<w:trPr><w:tblHeader/></w:trPr>':'');
   r.cells.forEach((c,ci)=>{const txt=c.map(z=>z.text).join('');const right=!!cols[ci].right;const bold=ri===0&&firstBold;
    const pr={t:'p',runs:c.map(z=>bold?{...z,b:true}:z),align:right?'right':null,left:0,size:r.size};
    x+=`<w:tc><w:tcPr><w:tcW w:w="${gw[ci]}" w:type="dxa"/>${bold?'<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>':''}</w:tcPr>${para(pr,{cell:true})}</w:tc>`});
   x+='</w:tr>'});
  return x+'</w:tbl><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>'};
 // assign list numbering
 let lastList=null,lastY=null;
 for(let i=0;i<blocks.length;i++){const b=blocks[i];
  if(b.t==='p'&&b.list){const prevB=blocks[i-1];
   // nesting by indent
   const base=curList?curList.baseLeft:b.left;
   if(!curList||!(prevB&&prevB.list)||curList.kind!==b.list.kind&&Math.abs(b.left-curList.baseLeft)<8){curList={kind:b.list.kind,baseLeft:b.left,id:null,numId:null,levels:{}}}
   let il=b.left>curList.baseLeft+14?1:0;if(b.left>curList.baseLeft+40)il=2;
   b.list.ilvl=il;
   if(b.list.kind==='bul'){b.list.numId=1}
   else{if(!curList.numId){curList.numId=numId++;numXmlNums.push({id:curList.numId,start:b.list.start,fmt:b.list.fmt})}b.list.numId=curList.numId}}
  else if(b.t==='p'){curList=null}else curList=null}
 let bodyXml='';
 for(const b of blocks){if(b.t==='p')bodyXml+=para(b);else if(b.t==='tbl')bodyXml+=tblXml(b);else if(b.t==='img')bodyXml+=imgXml(b)}
 if(!bodyXml)bodyXml='<w:p/>';
 const sect=`<w:sectPr><w:pgSz w:w="${tw(pageSize.w)}" w:h="${tw(pageSize.h)}"/><w:pgMar w:top="${tw(marginT)}" w:right="${tw(marginR)}" w:bottom="${tw(marginB)}" w:left="${tw(marginL)}" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>`;
 const NSD='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
 const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NSD}><w:body>${bodyXml}${sect}</w:body></w:document>`;
 const lineRule=Math.round(Math.min(1.6,Math.max(1,ratio/1.17))*240);
 const hs=[0,...headLevels.slice(0,3)];while(hs.length<4)hs.push(Math.max(body*1.2,hs[hs.length-1]||body));
 const hStyle=i=>`<w:style w:type="paragraph" w:styleId="Heading${i}"><w:name w:val="heading ${i}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${i===1?280:200}" w:after="80"/><w:outlineLvl w:val="${i-1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${Math.round(hs[i]*2)}"/><w:szCs w:val="${Math.round(hs[i]*2)}"/></w:rPr></w:style>`;
 const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${defFont}" w:hAnsi="${defFont}" w:cs="${defFont}" w:eastAsia="${defFont}"/><w:sz w:val="${bodyHalf}"/><w:szCs w:val="${bodyHalf}"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="${tw(body*.45)}" w:line="${lineRule}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${hStyle(1)}${hStyle(2)}${hStyle(3)}<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="34"/><w:qFormat/><w:pPr><w:spacing w:after="${tw(body*.2)}"/></w:pPr></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
 const lvl=(i,fmt,text,left,font)=>`<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${left}" w:hanging="360"/></w:pPr>${font?`<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:hint="default"/></w:rPr>`:''}</w:lvl>`;
 const bulletAbs=`<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${lvl(0,'bullet','\u2022',720,'Arial')}${lvl(1,'bullet','\u2013',1440,'Arial')}${lvl(2,'bullet','\u2022',2160,'Arial')}</w:abstractNum>`;
 const numAbs=(id,fmt)=>`<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="hybridMultilevel"/>${lvl(0,fmt,'%1.',720)}${lvl(1,'lowerLetter','%2.',1440)}${lvl(2,'lowerRoman','%3.',2160)}</w:abstractNum>`;
 const fmtMap={decimal:'decimal',roman:'lowerRoman',alpha:'lowerLetter'};
 const nums=numXmlNums.map(n=>`<w:num w:numId="${n.id}"><w:abstractNumId w:val="${n.fmt==='roman'?3:n.fmt==='alpha'?2:1}"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="${n.start}"/></w:lvlOverride></w:num>`).join('');
 const numbering=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${bulletAbs}${numAbs(1,'decimal')}${numAbs(2,'lowerLetter')}${numAbs(3,'lowerRoman')}<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${nums}</w:numbering>`;
 const z=new JSZip();
 z.file('[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
 z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
 z.file('docProps/core.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(m.title||'Converted PDF')}</dc:title><dc:creator>LocalKit</dc:creator></cp:coreProperties>`);
 z.file('word/document.xml',doc);z.file('word/styles.xml',styles);z.file('word/numbering.xml',numbering);
 z.file('word/_rels/document.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdSt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdNum" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>${media.map((_,i)=>`<Relationship Id="rIdImg${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${i+1}.png"/>`).join('')}</Relationships>`);
 media.forEach((im,i)=>z.file(`word/media/image${i+1}.png`,im.bytes));
 return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'})}

window.LKPdf2Docx={convert,buildLines,lineText,imgToPng};
})();
