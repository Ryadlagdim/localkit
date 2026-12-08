// ===== Excel to PDF and PowerPoint to PDF (own renderers, in the browser) =====
(function(){
const base=n=>n.replace(/\.[^.]+$/,'');
const note=(out,...c)=>out.el.append(h('div',{class:'out',style:'margin-top:6px;font-size:.86rem;line-height:1.5'},...c));
const A='http://schemas.openxmlformats.org/drawingml/2006/main',PN='http://schemas.openxmlformats.org/presentationml/2006/main',RN='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const clean=s=>String(s??'').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u2026/g,'...').replace(/\u00a0/g,' ').replace(/[^\x20-\x7e\xa1-\xff\u20ac]/g,'?');
let lost=0;const san=s=>{const c=clean(s);for(const ch of c)if(ch=='?')lost++;return c};
// ---------- Excel to PDF ----------
LK.file('PDF','Excel to PDF','Turn each sheet of an .xlsx/.xls/.csv into PDF pages with grid lines and a repeating header row. Runs fully in your browser. Limits: values are printed as shown, but cell colours, charts, images and formulas-as-text are not reproduced; non-Latin letters become "?".',{kinds:['ext:xlsx','ext:xls','ext:csv'],accept:'.xlsx,.xls,.xlsm,.ods,.csv,.tsv',kw:'excel xlsx xls csv spreadsheet to pdf convert print sheet',also:['Data','Files','Business'],
 opts:[{k:'o',l:'Page',t:'sel',o:[['auto','Auto (landscape if wide)'],['p','Portrait'],['l','Landscape']],v:'auto'},{k:'fs',l:'Font size',t:'num',v:9,w:'60px'},{k:'hdr',l:'First row is a header (repeat and bold)',t:'chk',v:true}],
 run:async(fs,o,out)=>{await ensureCore();await loadScript('lib/xlsx.full.min.js');lost=0;const wb=XLSX.read(await fs[0].arrayBuffer(),{type:'array'}),d=await PDFLib.PDFDocument.create(),f=await d.embedFont(PDFLib.StandardFonts.Helvetica),fbld=await d.embedFont(PDFLib.StandardFonts.HelveticaBold);let pages=0,rowsT=0;
  for(let si=0;si<wb.SheetNames.length;si++){const name=wb.SheetNames[si];out.progress(si/wb.SheetNames.length,'Sheet '+name);const rows=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,raw:false,defval:'',blankrows:false});if(!rows.length)continue;
   const nc=Math.max(...rows.map(r=>r.length));let size=Math.max(5,o.fs||9);const M=36;
   const measure=sz=>Array.from({length:nc},(_,c)=>Math.min(260,Math.max(18,...rows.slice(0,400).map((r,i)=>(i==0&&o.hdr?fbld:f).widthOfTextAtSize(clean(r[c]),sz)+8))));
   let cw=measure(size),tot=cw.reduce((a,b)=>a+b,0);const land=o.o=='l'||(o.o=='auto'&&tot>540);const PW=land?842:595,PH=land?595:842,avail=PW-2*M;
   while(tot>avail&&size>5){size-=.5;cw=measure(size);tot=cw.reduce((a,b)=>a+b,0)}
   let scale=tot>avail?avail/tot:1;cw=cw.map(w=>w*scale);const rh=size+7;const perPage=Math.floor((PH-2*M-16)/rh);let page,y,rowOnPage;
   const newPage=()=>{page=d.addPage([PW,PH]);pages++;page.drawText(san(name),{x:M,y:PH-M+8,size:7,font:f,color:PDFLib.rgb(.4,.4,.4)});y=PH-M-rh;rowOnPage=0};
   const drawRow=(r,bold,shade)=>{let x=M;if(shade)page.drawRectangle({x:M,y:y,width:cw.reduce((a,b)=>a+b,0),height:rh,color:PDFLib.rgb(.92,.93,.96)});
    for(let c=0;c<nc;c++){let t=san(r[c]),fo=bold?fbld:f,w=cw[c]-6;while(t.length>1&&fo.widthOfTextAtSize(t,size)>w)t=t.slice(0,-1);if(t!==san(r[c])&&t.length>1)t=t.slice(0,-1)+'...';
     const num=/^-?[\d.,]+%?$/.test(String(r[c]).trim())&&String(r[c]).trim()!=='';const tw=fo.widthOfTextAtSize(t,size);page.drawText(t,{x:num?x+cw[c]-3-tw:x+3,y:y+3.5,size,font:fo,color:PDFLib.rgb(0,0,0)});
     page.drawRectangle({x,y,width:cw[c],height:rh,borderColor:PDFLib.rgb(.75,.75,.75),borderWidth:.4});x+=cw[c]}y-=rh;rowOnPage++};
   newPage();rows.forEach((r,i)=>{if(rowOnPage>=perPage){newPage();if(o.hdr&&i>0)drawRow(rows[0],true,true)}drawRow(r,o.hdr&&i==0,o.hdr&&i==0);rowsT++})}
  if(!pages)throw Error('The workbook has no data.');out.progressDone();out.clear();out.add(new Blob([await d.save()],{type:'application/pdf'}),base(fs[0].name)+'.pdf');
  note(out,`${pages} page${pages>1?'s':''}, ${rowsT} rows, ${wb.SheetNames.length} sheet${wb.SheetNames.length>1?'s':''}.`+(lost?` ${lost} character(s) outside the PDF standard fonts became "?".`:'')+' Long cell text is cut to fit its column (use a smaller font or landscape to see more).')}});
// ---------- PowerPoint to PDF ----------
const dp=s=>new DOMParser().parseFromString(s,'application/xml');
const q=(n,ns,t)=>[...n.getElementsByTagNameNS(ns,t)];
const first=(n,ns,t)=>n.getElementsByTagNameNS(ns,t)[0];
const attr=(n,a)=>n?n.getAttribute(a):null;
const hex=c=>{const m=/^[0-9a-f]{6}$/i.test(c||'')?c:null;return m?[parseInt(c.slice(0,2),16)/255,parseInt(c.slice(2,4),16)/255,parseInt(c.slice(4,6),16)/255]:null};
function fillOf(sp){const spPr=[...sp.children].find(c=>c.localName=='spPr');if(!spPr)return null;const sf=[...spPr.children].find(c=>c.localName=='solidFill');if(!sf)return null;const c=first(sf,A,'srgbClr');return c?hex(attr(c,'val')):null}
function xfrmOf(sp){const x=first(sp,A,'xfrm')||first(sp,PN,'xfrm');if(!x)return null;const off=first(x,A,'off'),ext=first(x,A,'ext');if(!off||!ext)return null;return{x:+attr(off,'x'),y:+attr(off,'y'),w:+attr(ext,'cx'),h:+attr(ext,'cy')}}
function phOf(sp){const ph=first(sp,PN,'ph');return ph?{type:attr(ph,'type')||'body',idx:attr(ph,'idx')}:null}
LK.file('PDF','PowerPoint to PDF','Turn a .pptx into a PDF: one page per slide with text, pictures and simple shapes. Runs fully in your browser. Limits: standard PDF fonts only, no charts, SmartArt, animations, gradients, tables with styling or embedded video; slides may look simpler than in PowerPoint.',{kinds:['ext:pptx'],accept:'.pptx',kw:'pptx powerpoint slides presentation to pdf convert ppt',also:['Files','Business'],opts:[],
 run:async(fs,o,out)=>{await ensureCore();lost=0;if(!/\.pptx$/i.test(fs[0].name))throw Error('Choose a .pptx file. Old .ppt files: save as .pptx in PowerPoint or LibreOffice first.');
  const z=await JSZip.loadAsync(await fs[0].arrayBuffer());const pres=z.file('ppt/presentation.xml');if(!pres)throw Error('This is not a valid .pptx file.');const pd=dp(await pres.async('string'));
  const sz=first(pd,PN,'sldSz'),SW=+attr(sz,'cx'),SH=+attr(sz,'cy'),PWt=SW/12700,PHt=SH/12700,k=1/12700;
  const rels=async path=>{const f=z.file(path.replace(/[^/]+$/,'_rels/$&.rels'));const m={};if(f){for(const r of q(dp(await f.async('string')),'http://schemas.openxmlformats.org/package/2006/relationships','Relationship'))m[attr(r,'Id')]={t:attr(r,'Target'),ty:attr(r,'Type')}}return m};
  const resolve=(from,t)=>{if(t.startsWith('/'))return t.slice(1);const parts=from.split('/').slice(0,-1);for(const s of t.split('/')){if(s=='..')parts.pop();else if(s!='.')parts.push(s)}return parts.join('/')};
  const prel=await rels('ppt/presentation.xml');const ids=q(pd,PN,'sldId').map(s=>attr(s,'r:id')||s.getAttributeNS(RN,'id'));
  const d=await PDFLib.PDFDocument.create(),F={r:await d.embedFont(PDFLib.StandardFonts.Helvetica),b:await d.embedFont(PDFLib.StandardFonts.HelveticaBold),i:await d.embedFont(PDFLib.StandardFonts.HelveticaOblique),bi:await d.embedFont(PDFLib.StandardFonts.HelveticaBoldOblique)};
  let imgs=0,skippedImgs=0,shapes=0;const imgCache={};
  for(let si=0;si<ids.length;si++){out.progress(si/ids.length,`Slide ${si+1}/${ids.length}`);const sp=resolve('ppt/presentation.xml',prel[ids[si]].t),sdoc=dp(await z.file(sp).async('string')),srel=await rels(sp);
   const layoutPath=Object.values(srel).find(r=>/slideLayout$/.test(r.ty));let lay=null,mas=null;if(layoutPath){const lp=resolve(sp,layoutPath.t);lay=dp(await z.file(lp).async('string'));const lr=await rels(lp);const mp=Object.values(lr).find(r=>/slideMaster$/.test(r.ty));if(mp)mas=dp(await z.file(resolve(lp,mp.t)).async('string'))}
   const page=d.addPage([PWt,PHt]);
   const bg=first(sdoc,PN,'bg')||(lay&&first(lay,PN,'bg'))||(mas&&first(mas,PN,'bg'));if(bg){const c=first(bg,A,'srgbClr');const rgb=c&&hex(attr(c,'val'));if(rgb)page.drawRectangle({x:0,y:0,width:PWt,height:PHt,color:PDFLib.rgb(...rgb)})}
   const findPh=(doc,ph)=>{if(!doc||!ph)return null;for(const s of q(doc,PN,'sp')){const p=phOf(s);if(p&&((ph.idx&&p.idx==ph.idx)||(!ph.idx&&p.type==ph.type)||(ph.type=='title'&&p.type=='ctrTitle')||(ph.type=='ctrTitle'&&p.type=='title'))){const x=xfrmOf(s);if(x)return x}}return null};
   const tree=first(sdoc,PN,'spTree');
   const walk=async node=>{for(const c of [...node.children]){const ln=c.localName;
    if(ln=='grpSp'){await walk(c);continue}
    if(ln=='pic'){const bl=first(c,A,'blip'),id=bl&&(bl.getAttributeNS(RN,'embed')||attr(bl,'r:embed')),x=xfrmOf(c);if(!id||!x||!srel[id]){skippedImgs++;continue}const path=resolve(sp,srel[id].t),e=path.split('.').pop().toLowerCase();
     try{let im=imgCache[path];if(!im){const data=await z.file(path).async('uint8array');if(e=='png')im=await d.embedPng(data);else if(e=='jpg'||e=='jpeg')im=await d.embedJpg(data);else{const bm=await createImageBitmap(new Blob([data]));const cv=document.createElement('canvas');cv.width=bm.width;cv.height=bm.height;cv.getContext('2d').drawImage(bm,0,0);im=await d.embedPng(new Uint8Array(await (await new Promise(r=>cv.toBlob(r,'image/png'))).arrayBuffer()))}imgCache[path]=im}
      page.drawImage(im,{x:x.x*k,y:PHt-(x.y+x.h)*k,width:x.w*k,height:x.h*k});imgs++}catch(_){skippedImgs++}continue}
    if(ln=='sp'||ln=='cxnSp'){let x=xfrmOf(c);const ph=phOf(c);if(!x&&ph)x=findPh(lay,ph)||findPh(mas,ph);if(!x)continue;shapes++;
     const geom=first(c,A,'prstGeom'),g=geom?attr(geom,'prst'):'rect',fill=fillOf(c);const X=x.x*k,Y=PHt-(x.y+x.h)*k,Wd=x.w*k,Ht=x.h*k;
     if(fill){if(g=='ellipse')page.drawEllipse({x:X+Wd/2,y:Y+Ht/2,xScale:Wd/2,yScale:Ht/2,color:PDFLib.rgb(...fill)});else page.drawRectangle({x:X,y:Y,width:Wd,height:Ht,color:PDFLib.rgb(...fill)})}
     const lnEl=first(c,A,'ln');if(lnEl&&first(lnEl,A,'solidFill')){const lc=first(lnEl,A,'srgbClr'),rgb=lc&&hex(attr(lc,'val'));if(rgb){if(ln=='cxnSp'||g=='line')page.drawLine({start:{x:X,y:Y+Ht},end:{x:X+Wd,y:Y},thickness:Math.max(.5,(+attr(lnEl,'w')||12700)/12700),color:PDFLib.rgb(...rgb)});else if(g=='ellipse')page.drawEllipse({x:X+Wd/2,y:Y+Ht/2,xScale:Wd/2,yScale:Ht/2,borderColor:PDFLib.rgb(...rgb),borderWidth:1});else page.drawRectangle({x:X,y:Y,width:Wd,height:Ht,borderColor:PDFLib.rgb(...rgb),borderWidth:1})}}
     const tb=first(c,PN,'txBody');if(!tb)continue;const bp=first(tb,A,'bodyPr');const pad=[+(attr(bp,'lIns')??91440),+(attr(bp,'tIns')??45720),+(attr(bp,'rIns')??91440),+(attr(bp,'bIns')??45720)].map(v=>v*k);
     const anchor=attr(bp,'anchor')||(ph&&/title|ctrTitle/.test(ph.type)?'ctr':'t');const isTitle=ph&&/title|ctrTitle/.test(ph.type);
     const lines=[];const maxW=Wd-pad[0]-pad[2];
     for(const p of q(tb,A,'p')){const ppr=first(p,A,'pPr'),algn=attr(ppr,'algn')||(ph&&ph.type=='ctrTitle'?'ctr':'l'),bullet=ppr&&first(ppr,A,'buChar'),lvl=+(attr(ppr,'lvl')||0);const runs=[];
      for(const r of [...p.children]){if(r.localName=='r'||r.localName=='fld'){const rp=first(r,A,'rPr'),t=first(r,A,'t');if(!t)continue;const szv=rp&&attr(rp,'sz');const col=rp&&first(rp,A,'srgbClr');runs.push({t:san(t.textContent),size:szv?+szv/100:(isTitle?32:(ph&&ph.type=='body'||ph&&ph.idx?20:18)),b:rp&&attr(rp,'b')=='1'||(isTitle&&!(rp&&attr(rp,'b')=='0')),i:rp&&attr(rp,'i')=='1',c:col?hex(attr(col,'val')):null})}else if(r.localName=='br')runs.push({t:'\n',size:18})}
      if(!runs.length){lines.push({runs:[],h:(isTitle?32:18)*1.2,algn});continue}
      const ind=(bullet||(ph&&ph.type=='body'&&!ppr?.getAttribute('marL')==false))?0:0;const lead=bullet?(attr(bullet,'char')||'\u2022'):null;const left=(lvl*28)+(lead?16:0);
      const words=[];runs.forEach(r=>r.t.split(/(\s+)/).filter(x=>x!=='').forEach(w=>words.push({w,...r})));let cur=[],cw=0;const pushLine=()=>{const mh=Math.max(...cur.map(r=>r.size),12)*1.2;lines.push({runs:cur,h:mh,algn,left,lead:lines.length==0||lines[lines.length-1].end?lead:null});cur=[];cw=0};
      let firstLine=true;const startIdx=lines.length;
      for(const w of words){if(w.w=='\n'){pushLine();continue}const fo=F[(w.b?'b':'')+(w.i?'i':'')||'r'],ww=fo.widthOfTextAtSize(w.w,w.size);if(cw+ww>maxW-left&&cur.length&&w.w.trim()){pushLine();if(/^\s+$/.test(w.w))continue}cur.push(w);cw+=ww}
      if(cur.length)pushLine();if(lines[startIdx]){lines[startIdx].lead=lead}for(let i=startIdx+1;i<lines.length;i++)lines[i].lead=null;lines.push({runs:[],h:4,algn,spacer:true})}
     const th=lines.reduce((a,l)=>a+l.h,0);let yy=anchor=='ctr'?Y+Ht-(Ht-th)/2:anchor=='b'?Y+th+pad[3]:Y+Ht-pad[1];
     for(const l of lines){yy-=l.h;if(!l.runs.length)continue;const wtot=l.runs.reduce((a,r)=>a+F[(r.b?'b':'')+(r.i?'i':'')||'r'].widthOfTextAtSize(r.w,r.size),0);const left=l.left||0;let xx=X+pad[0]+left;if(l.algn=='ctr')xx=X+(Wd-wtot)/2;else if(l.algn=='r')xx=X+Wd-pad[2]-wtot;
      if(l.lead){page.drawText(clean(l.lead),{x:xx-14,y:yy+l.h*.22,size:l.runs[0].size,font:F.r,color:PDFLib.rgb(0,0,0)})}
      for(const r of l.runs){const fo=F[(r.b?'b':'')+(r.i?'i':'')||'r'];page.drawText(r.w,{x:xx,y:yy+l.h*.22,size:r.size,font:fo,color:r.c?PDFLib.rgb(...r.c):PDFLib.rgb(0,0,0)});xx+=fo.widthOfTextAtSize(r.w,r.size)}}
     continue}
    if(ln=='graphicFrame'){skippedImgs+=0;(window.__pptSkipped=(window.__pptSkipped||0)+1)}}};
   await walk(tree)}
  out.progressDone();out.clear();out.add(new Blob([await d.save()],{type:'application/pdf'}),base(fs[0].name)+'.pdf');
  note(out,`${ids.length} slide${ids.length>1?'s':''}, ${shapes} shapes, ${imgs} picture${imgs==1?'':'s'}.`+(skippedImgs?` ${skippedImgs} picture(s) could not be drawn.`:'')+(window.__pptSkipped?` ${window.__pptSkipped} chart/table/SmartArt object(s) are not drawn.`:'')+(lost?` ${lost} character(s) outside the PDF standard fonts became "?".`:'')+' Fonts are replaced by Helvetica and layouts can differ from PowerPoint.');window.__pptSkipped=0}});
})();
