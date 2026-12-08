// LocalKit: DOCX reader + layout engine (DOCX -> PDF with pdf-lib, DOCX -> HTML). Runs fully in the browser.
(function(){
const NS={w:'http://schemas.openxmlformats.org/wordprocessingml/2006/main'};
const kids=(e,n)=>e?[...e.children].filter(c=>c.localName===n):[];
const kid=(e,n)=>e?[...e.children].find(c=>c.localName===n)||null:null;
const at=(e,n)=>e?(e.getAttribute('w:'+n)??e.getAttribute(n)):null;
const onOff=(e)=>{if(!e)return undefined;const v=at(e,'val');return !(v==='0'||v==='false'||v==='off'||v==='none')};
const tw=v=>v==null||v===''?null:parseFloat(v)/20;
const parseXml=s=>{const d=new DOMParser().parseFromString(s,'application/xml');if(d.getElementsByTagName('parsererror').length)throw Error('Damaged XML inside the file');return d};
const HL={yellow:'ffff00',green:'00ff00',cyan:'00ffff',magenta:'ff00ff',blue:'0000ff',red:'ff0000',darkBlue:'000080',darkCyan:'008080',darkGreen:'008000',darkMagenta:'800080',darkRed:'800000',darkYellow:'808000',darkGray:'808080',lightGray:'c0c0c0',black:'000000'};

function rprObj(r){const o={};if(!r)return o;
 let v;
 if((v=onOff(kid(r,'b')))!==undefined)o.b=v;
 if((v=onOff(kid(r,'i')))!==undefined)o.i=v;
 if((v=onOff(kid(r,'strike')))!==undefined)o.strike=v;
 if((v=onOff(kid(r,'caps')))!==undefined)o.caps=v;
 if((v=onOff(kid(r,'smallCaps')))!==undefined)o.sc=v;
 if((v=onOff(kid(r,'vanish')))!==undefined)o.hidden=v;
 const u=kid(r,'u');if(u){const uv=at(u,'val');o.u=uv&&uv!=='none'}
 const sz=kid(r,'sz');if(sz&&at(sz,'val'))o.sz=parseFloat(at(sz,'val'))/2;
 const c=kid(r,'color');if(c&&at(c,'val')&&at(c,'val')!=='auto')o.color=at(c,'val');
 const f=kid(r,'rFonts');if(f){const n=f.getAttribute('w:ascii')||f.getAttribute('w:hAnsi')||f.getAttribute('w:cs');if(n)o.font=n}
 const hl=kid(r,'highlight');if(hl&&at(hl,'val')&&at(hl,'val')!=='none')o.hl=HL[at(hl,'val')]||null;
 const sh=kid(r,'shd');if(sh&&at(sh,'fill')&&at(sh,'fill')!=='auto')o.shd=at(sh,'fill');
 const va=kid(r,'vertAlign');if(va)o.vert=at(va,'val');
 return o}
const merge=(...a)=>Object.assign({},...a.map(x=>{const y={};for(const k in x||{})if(x[k]!==undefined)y[k]=x[k];return y}));
function pprObj(p){const o={};if(!p)return o;
 const jc=kid(p,'jc');if(jc)o.jc=at(jc,'val');
 const ind=kid(p,'ind');if(ind){o.ind={};for(const [k,a] of [['left','left'],['left','start'],['right','right'],['right','end'],['first','firstLine'],['hang','hanging']]){const v=at(ind,a);if(v!=null&&v!=='')o.ind[k]=tw(v)}}
 const sp=kid(p,'spacing');if(sp){o.sp={};const b=at(sp,'before'),a=at(sp,'after'),l=at(sp,'line');if(b!=null)o.sp.before=tw(b);if(a!=null)o.sp.after=tw(a);if(l!=null){o.sp.line=parseFloat(l);o.sp.rule=at(sp,'lineRule')||'auto'}if(at(sp,'beforeAutospacing')==='1')o.sp.before=14;if(at(sp,'afterAutospacing')==='1')o.sp.after=14}
 const np=kid(p,'numPr');if(np){const n=kid(np,'numId'),l=kid(np,'ilvl');if(n)o.numId=at(n,'val');if(l)o.ilvl=parseInt(at(l,'val')||'0');else if(n)o.ilvl=0}
 if(onOff(kid(p,'pageBreakBefore')))o.pbb=true;
 if(onOff(kid(p,'contextualSpacing')))o.ctx=true;
 const kn=kid(p,'keepNext');if(kn)o.keepNext=onOff(kn);
 const sh=kid(p,'shd');if(sh&&at(sh,'fill')&&at(sh,'fill')!=='auto')o.shd=at(sh,'fill');
 const tabs=kid(p,'tabs');if(tabs)o.tabs=kids(tabs,'tab').map(t=>({pos:tw(at(t,'pos')),type:at(t,'val')||'left'})).filter(t=>t.type!=='clear');
 const pb=kid(p,'pBdr');if(pb){o.bdr={};for(const s of ['top','bottom','left','right']){const b=kid(pb,s);if(b&&at(b,'val')&&at(b,'val')!=='nil'&&at(b,'val')!=='none')o.bdr[s]={w:(parseFloat(at(b,'sz')||'4'))/8,color:at(b,'color')}}}
 return o}
const mergeP=(a,b)=>{const r={...a};for(const k in b){if(b[k]===undefined)continue;if(k==='ind'||k==='sp')r[k]={...(a[k]||{}),...b[k]};else r[k]=b[k]}return r};

function borderObj(e){if(!e)return null;const v=at(e,'val');if(!v||v==='nil'||v==='none')return null;return{w:Math.max(.25,parseFloat(at(e,'sz')||'4')/8),color:(at(e,'color')&&at(e,'color')!=='auto')?at(e,'color'):'000000'}}
function bordersOf(el){if(!el)return null;const o={};for(const s of ['top','left','bottom','right','insideH','insideV']){const b=kid(el,s)||(s==='left'?kid(el,'start'):s==='right'?kid(el,'end'):null);o[s]=b?borderObj(b):undefined;if(b&&!o[s])o[s]=null}return o}

async function parseDocx(file){
 const JS=window.JSZip;const z=await JS.loadAsync(file);
 const rd=async p=>{const f=z.file(p);return f?await f.async('string'):null};
 const docS=await rd('word/document.xml');
 if(!docS)throw Error('This is not a Word .docx file (word/document.xml is missing). Old .doc files must be saved as .docx first.');
 const doc=parseXml(docS),body=doc.getElementsByTagNameNS('*','body')[0];
 if(!body)throw Error('The document has no body');
 const stS=await rd('word/styles.xml'),styles={},def={p:{},r:{}};
 if(stS){const sx=parseXml(stS);const dd=sx.getElementsByTagNameNS('*','docDefaults')[0];
  if(dd){def.r=rprObj(kid(kid(dd,'rPrDefault'),'rPr'));def.p=pprObj(kid(kid(dd,'pPrDefault'),'pPr'))}
  for(const s of sx.getElementsByTagNameNS('*','style')){const id=at(s,'styleId');styles[id]={id,type:at(s,'type'),base:at(kid(s,'basedOn'),'val'),name:at(kid(s,'name'),'val'),p:pprObj(kid(s,'pPr')),r:rprObj(kid(s,'rPr')),def:at(s,'default')==='1',tbl:bordersOf(kid(kid(s,'tblPr'),'tblBorders'))}}}
 const chain=id=>{const out=[];let g=0;while(id&&styles[id]&&g++<20){out.unshift(styles[id]);id=styles[id].base}return out};
 const defPara=Object.values(styles).find(s=>s.type==='paragraph'&&s.def);
 const paraStyle=id=>{const c=chain(id||(defPara&&defPara.id));return{p:c.reduce((a,s)=>mergeP(a,s.p),def.p),r:merge(def.r,...c.map(s=>s.r))}};
 const charStyle=id=>chain(id).reduce((a,s)=>merge(a,s.r),{});
 // numbering
 const nuS=await rd('word/numbering.xml'),abs={},nums={};
 if(nuS){const nx=parseXml(nuS);
  for(const a of nx.getElementsByTagNameNS('*','abstractNum')){const lv={};for(const l of kids(a,'lvl')){const i=parseInt(at(l,'ilvl'));const p=pprObj(kid(l,'pPr'));lv[i]={fmt:at(kid(l,'numFmt'),'val')||'decimal',text:at(kid(l,'lvlText'),'val')||'',start:parseInt(at(kid(l,'start'),'val')||'1'),left:p.ind&&p.ind.left,hang:p.ind&&p.ind.hang,first:p.ind&&p.ind.first,rpr:rprObj(kid(l,'rPr'))}}abs[at(a,'abstractNumId')]=lv}
  for(const n of nx.getElementsByTagNameNS('*','num')){const o={abs:at(kid(n,'abstractNumId'),'val'),over:{}};for(const lo of kids(n,'lvlOverride')){const s=kid(lo,'startOverride');if(s)o.over[at(lo,'ilvl')]=parseInt(at(s,'val'))}nums[at(n,'numId')]=o}}
 // rels
 const rels={};const rs=await rd('word/_rels/document.xml.rels');
 if(rs){for(const r of parseXml(rs).getElementsByTagName('Relationship'))rels[r.getAttribute('Id')]={target:r.getAttribute('Target'),ext:r.getAttribute('TargetMode')==='External',type:r.getAttribute('Type')}}
 const warn=new Set(),stats={paras:0,tables:0,images:0,imagesSkipped:0,lists:0};
 const imgCache={};
 const getImage=async rid=>{if(imgCache[rid]!==undefined)return imgCache[rid];const r=rels[rid];let res=null;
  if(r&&!r.ext){let p=r.target.startsWith('/')?r.target.slice(1):'word/'+r.target;p=p.replace(/\/\.\//g,'/');const parts=[];for(const s of p.split('/')){if(s==='..')parts.pop();else parts.push(s)}p=parts.join('/');const f=z.file(p);if(f){const ext=p.split('.').pop().toLowerCase();res={bytes:await f.async('uint8array'),ext}}}
  return imgCache[rid]=res};
 // ---- block parsing
 const pending=[];
 function parseRuns(el,fmtBase,link,runs){
  for(const c of el.children){const n=c.localName;
   if(n==='r'){parseRun(c,fmtBase,link,runs)}
   else if(n==='hyperlink'){const rid=c.getAttribute('r:id');const url=rid&&rels[rid]&&rels[rid].ext?rels[rid].target:null;parseRuns(c,fmtBase,url||link,runs)}
   else if(n==='ins'||n==='smartTag'||n==='sdt'||n==='sdtContent'||n==='fldSimple'||n==='customXml'||n==='moveTo'||n==='dir'||n==='bdo'){parseRuns(n==='sdt'?(kid(c,'sdtContent')||c):c,fmtBase,link,runs)}
   else if(n==='AlternateContent'){const ch=kid(c,'Choice');if(ch)parseRuns(ch,fmtBase,link,runs)}
  }}
 function parseRun(r,fmtBase,link,runs){
  const rs=kid(r,'rPr');let fmt=merge(fmtBase,rs?charStyle(at(kid(rs,'rStyle'),'val')):{},rprObj(rs));if(fmt.hidden)return;
  if(link){fmt=merge(fmt,{color:fmt.color||'0563C1',u:true})}
  const push=(o)=>runs.push({...o,fmt,link});
  for(const c of r.children){const n=c.localName;
   if(n==='t')push({type:'t',text:c.textContent});
   else if(n==='tab')push({type:'tab'});
   else if(n==='br'||n==='cr'){const t=at(c,'type');push({type:t==='page'||t==='column'?'pb':'br'})}
   else if(n==='noBreakHyphen')push({type:'t',text:'-'});
   else if(n==='sym'){const ch=parseInt(at(c,'char')||'0',16);push({type:'t',text:ch>=0xf000?'\u2022':String.fromCharCode(ch)})}
   else if(n==='drawing'||n==='pict'||n==='object'||n==='AlternateContent'){
    const root=n==='AlternateContent'?(kid(c,'Choice')||c):c;
    const blips=[...root.getElementsByTagNameNS('*','blip')];const vml=[...root.getElementsByTagNameNS('*','imagedata')];
    const ext=root.getElementsByTagNameNS('*','extent')[0];let wpt=ext?parseFloat(ext.getAttribute('cx'))/12700:0,hpt=ext?parseFloat(ext.getAttribute('cy'))/12700:0;
    for(const b of blips){const rid=b.getAttribute('r:embed');if(rid)pending.push(getImage(rid).then(im=>{push({type:'img',img:im,w:wpt,h:hpt})}))}
    for(const v of vml){const rid=v.getAttribute('r:id');if(rid)pending.push(getImage(rid).then(im=>{push({type:'img',img:im,w:0,h:0})}))}
    // text boxes: pull their paragraphs as text
    if(!blips.length){for(const tb of root.getElementsByTagNameNS('*','txbxContent')){for(const tp of kids(tb,'p')){const t=[...tp.getElementsByTagNameNS('*','t')].map(x=>x.textContent).join('');if(t){push({type:'t',text:t});push({type:'br'})}}}}
   }}
 }
 // placeholder ordering: images resolve async but push into runs order; we keep order by reserving index
 function parseParaEl(p){
  const pPr=kid(p,'pPr'),sid=at(kid(pPr,'pStyle'),'val'),ps=paraStyle(sid);
  const direct=pprObj(pPr);let pp=mergeP(ps.p,direct);
  const runs=[];
  // reserve async images in order
  const tmp=[];parseRunsOrdered(p,ps.r,tmp);
  return{type:'p',pp,runs:tmp,base:ps.r,styleName:sid&&styles[sid]?styles[sid].name:'',styleId:sid}}
 // ordered version: images become placeholders filled later
 function parseRunsOrdered(el,fmtBase,out){
  const sub=[];parseRuns2(el,fmtBase,null,sub);for(const s of sub)out.push(s)}
 function parseRuns2(el,fmtBase,link,out){
  // same as parseRuns but images create placeholder objects resolved later
  for(const c of el.children){const n=c.localName;
   if(n==='r'){const tmp=[];parseRunPlace(c,fmtBase,link,out)}
   else if(n==='hyperlink'){const rid=c.getAttribute('r:id');const url=rid&&rels[rid]&&rels[rid].ext?rels[rid].target:null;parseRuns2(c,fmtBase,url||link,out)}
   else if(['ins','smartTag','sdtContent','fldSimple','customXml','moveTo','dir','bdo'].includes(n))parseRuns2(c,fmtBase,link,out);
   else if(n==='sdt')parseRuns2(kid(c,'sdtContent')||c,fmtBase,link,out);
   else if(n==='AlternateContent'){const ch=kid(c,'Choice');if(ch)parseRuns2(ch,fmtBase,link,out)}}}
 function parseRunPlace(r,fmtBase,link,out){
  const rs=kid(r,'rPr');let fmt=merge(fmtBase,rs?charStyle(at(kid(rs,'rStyle'),'val')):{},rprObj(rs));if(fmt.hidden)return;
  if(link)fmt=merge(fmt,{color:fmt.color||'0563C1',u:true});
  const push=o=>{const x={...o,fmt,link};out.push(x);return x};
  for(const c of r.children){const n=c.localName;
   if(n==='t')push({type:'t',text:c.textContent});
   else if(n==='tab')push({type:'tab'});
   else if(n==='br'||n==='cr'){const t=at(c,'type');push({type:t==='page'||t==='column'?'pb':'br'})}
   else if(n==='noBreakHyphen')push({type:'t',text:'-'});
   else if(n==='sym'){const ch=parseInt(at(c,'char')||'0',16);push({type:'t',text:ch>=0xf000?'\u2022':String.fromCharCode(ch)})}
   else if(n==='drawing'||n==='pict'||n==='object'||n==='AlternateContent'){
    const root=n==='AlternateContent'?(kid(c,'Choice')||c):c;
    const blips=[...root.getElementsByTagNameNS('*','blip')];const vml=[...root.getElementsByTagNameNS('*','imagedata')];
    const ext=root.getElementsByTagNameNS('*','extent')[0];const wpt=ext?parseFloat(ext.getAttribute('cx'))/12700:0,hpt=ext?parseFloat(ext.getAttribute('cy'))/12700:0;
    for(const b of blips){const rid=b.getAttribute('r:embed');if(rid){const x=push({type:'img',img:null,w:wpt,h:hpt});pending.push(getImage(rid).then(im=>{x.img=im}))}}
    for(const v of vml){const rid=v.getAttribute('r:id');if(rid){const x=push({type:'img',img:null,w:0,h:0});pending.push(getImage(rid).then(im=>{x.img=im}))}}
    if(!blips.length&&!vml.length){for(const tb of root.getElementsByTagNameNS('*','txbxContent')){for(const tp of kids(tb,'p')){const t=[...tp.getElementsByTagNameNS('*','t')].map(x=>x.textContent).join('');if(t){push({type:'t',text:t});push({type:'br'})}}}}
   }}}
 function parseTable(t){
  const tp=kid(t,'tblPr');const sid=at(kid(tp,'tblStyle'),'val');
  const grid=kids(kid(t,'tblGrid'),'gridCol').map(g=>tw(at(g,'w')));
  let borders=bordersOf(kid(tp,'tblBorders'));
  const st=sid&&chain(sid);const sb=st&&st.map(s=>s.tbl).filter(Boolean).pop();
  if(!borders&&sb)borders=sb;
  const cm=kid(tp,'tblCellMar');const mar={l:5.4,r:5.4,t:0,b:0};if(cm){for(const [k,n] of [['l','left'],['r','right'],['t','top'],['b','bottom']]){const e=kid(cm,n)||(k==='l'?kid(cm,'start'):k==='r'?kid(cm,'end'):null);if(e)mar[k]=tw(at(e,'w'))}}
  const tblW=kid(tp,'tblW'),twv=tblW&&at(tblW,'type')==='dxa'?tw(at(tblW,'w')):null;
  const pr=st?st.reduce((a,s)=>merge(a,s.r),{}):{};
  const prp=st?st.reduce((a,s)=>mergeP(a,s.p),{}):{};
  const rows=[];
  for(const tr of kids(t,'tr')){const trp=kid(tr,'trPr');const row={cells:[],h:null,header:!!kid(trp,'tblHeader')};const th=kid(trp,'trHeight');if(th)row.h=tw(at(th,'val'));
   let gi=0;
   for(const tc of kids(tr,'tc')){const cp=kid(tc,'tcPr');const span=parseInt(at(kid(cp,'gridSpan'),'val')||'1');const vm=kid(cp,'vMerge');
    const wv=tw(at(kid(cp,'tcW'),'w'));const cw=grid.slice(gi,gi+span).reduce((a,b)=>a+(b||0),0)||wv||60;
    const sh=kid(cp,'shd');const fill=sh&&at(sh,'fill')&&at(sh,'fill')!=='auto'?at(sh,'fill'):null;
    const cell={col:gi,span,w:cw,fill,vmerge:vm?(at(vm,'val')==='restart'?'restart':'cont'):null,borders:bordersOf(kid(cp,'tcBorders')),va:at(kid(cp,'vAlign'),'val'),blocks:blocksOf(tc,pr,prp)};
    row.cells.push(cell);gi+=span}
   rows.push(row)}
  stats.tables++;
  return{type:'tbl',grid,rows,borders,mar,width:twv,jc:at(kid(tp,'jc'),'val')}}
 function blocksOf(el,tblR,tblP){const out=[];
  for(const c of el.children){const n=c.localName;
   if(n==='p'){const p=parseParaEl(c);if(tblR&&Object.keys(tblR).length)p.base=merge(tblR,p.base);if(tblP&&Object.keys(tblP).length&&!p.styleId)p.pp=mergeP(p.pp,mergeP(tblP,pprObj(kid(kid(c,'pPr')&&c,'pPr'))));out.push(p);stats.paras++}
   else if(n==='tbl')out.push(parseTable(c));
   else if(n==='sdt'){const sc=kid(c,'sdtContent');if(sc)out.push(...blocksOf(sc,tblR,tblP))}
   else if(n==='AlternateContent'){const ch=kid(c,'Choice');if(ch)out.push(...blocksOf(ch,tblR,tblP))}}
  return out}
 const blocks=blocksOf(body);
 await Promise.all(pending);
 // section properties (last sectPr in body)
 let sect={w:612,h:792,l:72,r:72,t:72,b:72};
 const sp=kid(body,'sectPr');if(sp){const pg=kid(sp,'pgSz'),pm=kid(sp,'pgMar');if(pg){sect.w=tw(at(pg,'w'))||612;sect.h=tw(at(pg,'h'))||792;if(at(pg,'orient')==='landscape'&&sect.w<sect.h){const t=sect.w;sect.w=sect.h;sect.h=t}}
  if(pm){sect.l=tw(at(pm,'left'))??72;sect.r=tw(at(pm,'right'))??72;sect.t=tw(at(pm,'top'))??72;sect.b=tw(at(pm,'bottom'))??72}}
 // document title
 let title='';const cp=await rd('docProps/core.xml');if(cp){const m=cp.match(/<dc:title>([^<]*)<\/dc:title>/);if(m)title=m[1]}
 return{blocks,sect,abs,nums,stats,title,defR:def.r,warn}}

// ------------------------------------------------------------------ numbering labels
function roman(n,up){const m=[[1000,'m'],[900,'cm'],[500,'d'],[400,'cd'],[100,'c'],[90,'xc'],[50,'l'],[40,'xl'],[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']];let s='';for(const [v,r] of m)while(n>=v){s+=r;n-=v}return up?s.toUpperCase():s}
const alpha=(n,up)=>{let s='';while(n>0){n--;s=String.fromCharCode(97+n%26)+s;n=Math.floor(n/26)}return up?s.toUpperCase():s};
function fmtNum(n,f){switch(f){case'lowerLetter':return alpha(n);case'upperLetter':return alpha(n,true);case'lowerRoman':return roman(n);case'upperRoman':return roman(n,true);case'decimalZero':return String(n).padStart(2,'0');default:return String(n)}}
function makeNumberer(model){const counters={};
 return pp=>{if(pp.numId==null||pp.numId==='0')return null;const num=model.nums[pp.numId];if(!num)return null;const lv=model.abs[num.abs];if(!lv)return null;const il=pp.ilvl||0,L=lv[il];if(!L)return null;
  const c=counters[pp.numId]=counters[pp.numId]||[];
  for(let i=0;i<=il;i++){if(c[i]===undefined){c[i]=((num.over[i]!==undefined?num.over[i]:(lv[i]?lv[i].start:1)))-(i===il?1:0);if(i<il)c[i]=Math.max(c[i],0)}}
  if(L.fmt==='bullet'){return{label:'\u2022',bullet:true,left:L.left,hang:L.hang,fmt:L.rpr}}
  c[il]=(c[il]||0)+1;for(let i=il+1;i<c.length;i++)c[i]=undefined;
  const t=L.text.replace(/%(\d)/g,(m,d)=>{const k=+d-1;const LL=lv[k]||L;const v=k===il?c[il]:(c[k]===undefined?(LL.start||1):c[k]);return fmtNum(v,LL.fmt)});
  return{label:t||'',left:L.left,hang:L.hang,fmt:L.rpr}}}

// ------------------------------------------------------------------ PDF layout
const fam=n=>{n=(n||'').toLowerCase();if(/courier|consolas|mono|lucida console|menlo/.test(n))return'c';if(/times|georgia|garamond|cambria|palatino|book|serif(?!.*sans)|minion|baskerville/.test(n)&&!/sans/.test(n))return't';return'h'};
async function docxToPdf(file,opt={},progress=()=>{}){
 const PL=window.PDFLib;progress(.05,'Reading the document');
 const model=await parseDocx(file);const S=model.sect;
 const pdf=await PL.PDFDocument.create();
 const SF=PL.StandardFonts,F={};
 const FN={h:[SF.Helvetica,SF.HelveticaBold,SF.HelveticaOblique,SF.HelveticaBoldOblique],t:[SF.TimesRoman,SF.TimesRomanBold,SF.TimesRomanItalic,SF.TimesRomanBoldItalic],c:[SF.Courier,SF.CourierBold,SF.CourierOblique,SF.CourierBoldOblique]};
 for(const k in FN){F[k]=[];for(const n of FN[k])F[k].push(await pdf.embedFont(n))}
 const okSet=new Set(F.h[0].getCharacterSet());
 const repl={'\u2010':'-','\u2011':'-','\u2012':'-','\u2015':'\u2014','\u2212':'-','\u2192':'->','\u2190':'<-','\u2264':'<=','\u2265':'>=','\u00a0':' ','\u2002':' ','\u2003':' ','\u2009':' ','\u200b':'','\u200c':'','\u200d':'','\ufeff':'','\u2192':'->','\u25cf':'\u2022','\u25aa':'\u2022','\u25cb':'o','\u25a0':'\u2022','\u2713':'v','\u2714':'v','\u00ad':''};
 let lost=0;const lostChars=new Set();
 const clean=s=>{let o='';for(const ch of s){if(repl[ch]!==undefined){o+=repl[ch];continue}const cp=ch.codePointAt(0);if(cp>=0xf000&&cp<=0xf0ff){o+='\u2022';continue}if(cp<32||okSet.has(cp))o+=ch;else{o+='?';lost++;if(lostChars.size<8)lostChars.add(ch)}}return o};
 const col=hex=>{if(!hex||!/^[0-9a-fA-F]{6}$/.test(hex))return PL.rgb(0,0,0);return PL.rgb(parseInt(hex.slice(0,2),16)/255,parseInt(hex.slice(2,4),16)/255,parseInt(hex.slice(4,6),16)/255)};
 const numberer=makeNumberer(model);
 const fontFor=(f)=>{const fm=fam(f.font||model.defR.font);return F[fm][(f.b?1:0)+(f.i?2:0)]};
 const imgCache=new Map();
 async function embedImg(im){if(!im)return null;if(imgCache.has(im))return imgCache.get(im);let e=null;
  try{if(im.ext==='png')e=await pdf.embedPng(im.bytes);else if(im.ext==='jpg'||im.ext==='jpeg')e=await pdf.embedJpg(im.bytes);
   else if(['gif','bmp','webp','tif','tiff','svg'].includes(im.ext)){const mt={gif:'image/gif',bmp:'image/bmp',webp:'image/webp',svg:'image/svg+xml',tif:'image/tiff',tiff:'image/tiff'}[im.ext];const bl=new Blob([im.bytes],{type:mt});const bm=await createImageBitmap(bl).catch(()=>null);if(bm){const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0);const pb=await new Promise(r=>c.toBlob(r,'image/png'));e=await pdf.embedPng(new Uint8Array(await pb.arrayBuffer()))}}
  }catch(err){e=null}
  imgCache.set(im,e);if(!e)model.stats.imagesSkipped++;else model.stats.images++;return e}
 // ---- paragraph layout (returns lines)
 async function layoutPara(P,W){
  const pp=P.pp,base=P.base;const num=numberer(pp);
  let left=(pp.ind&&pp.ind.left)||0,right=(pp.ind&&pp.ind.right)||0,first=(pp.ind&&pp.ind.first)||0,hang=(pp.ind&&pp.ind.hang)||0;
  let label=null;
  if(num){if(!(pp.ind&&pp.ind.left!=null)&&num.left!=null)left=num.left;if(!(pp.ind&&(pp.ind.hang!=null||pp.ind.first!=null))&&num.hang!=null)hang=num.hang;label=num}
  const firstOff=first-hang;
  const bsz=base.sz||model.defR.sz||11;
  // tokens
  const toks=[];
  for(const r of P.runs){
   if(r.type==='t'){const f=r.fmt;let sz=f.sz||bsz;let txt=clean(f.caps?r.text.toUpperCase():r.text);let fs=sz;if(f.vert==='superscript'||f.vert==='subscript')fs=sz*.65;
    const font=fontFor(f);
    const parts=txt.match(/\s+|[^\s]+/g)||[];
    for(const w of parts){if(/^\s+$/.test(w)){toks.push({sp:true,font,size:fs,f,link:r.link,w:font.widthOfTextAtSize(' ',fs)*w.length})}
     else{
      // break very long words
      let rest=w;while(rest.length){let piece=rest;const maxW=Math.max(40,W-left-right);if(font.widthOfTextAtSize(piece,fs)>maxW){let n=piece.length;while(n>1&&font.widthOfTextAtSize(piece.slice(0,n),fs)>maxW)n--;piece=piece.slice(0,n)}
       toks.push({t:piece,font,size:fs,f,link:r.link,w:font.widthOfTextAtSize(piece,fs),sup:f.vert==='superscript'?1:f.vert==='subscript'?-1:0,fsz:sz});rest=rest.slice(piece.length)}}}}
   else if(r.type==='tab')toks.push({tab:true,size:bsz,f:r.fmt,font:fontFor(r.fmt)});
   else if(r.type==='br')toks.push({br:true,size:r.fmt.sz||bsz});
   else if(r.type==='pb')toks.push({pb:true,size:r.fmt.sz||bsz});
   else if(r.type==='img'&&r.img){const e=await embedImg(r.img);if(e){let w=r.w,h=r.h;if(!w||!h){w=e.width*.75;h=e.height*.75}toks.push({img:e,w,h,size:h,f:r.fmt})}}
  }
  // lines
  const lines=[];let cur=null;const avail0=()=>W-left-right-(lines.length===0?firstOff:0);
  const newLine=()=>{cur={items:[],x:0,maxSize:0,h:0,pb:false,first:lines.length===0};lines.push(cur)};
  newLine();cur.x=(firstOff);if(cur.x<0)cur.x=0;let lineStart=cur.x;
  const tabStops=(pp.tabs||[]).filter(t=>t.pos!=null).sort((a,b)=>a.pos-b.pos);
  let lastSp=null;
  const fits=(w)=>cur.x+w<=(W-right)-left+0.01;   // x is relative to left indent
  const startX=()=>cur.first?Math.max(0,firstOff):0;
  cur.x=startX();
  for(const t of toks){
   if(t.pb){cur.pb=true;cur.items.push({size:t.size});newLine();cur.x=startX();continue}
   if(t.br){cur.items.push({size:t.size});newLine();cur.x=startX();cur.first=false;continue}
   if(t.tab){const absX=left+cur.x;let target=null;for(const s of tabStops)if(s.pos>absX+.5){target=s;break}if(!target){const step=36;target={pos:(Math.floor(absX/step)+1)*step,type:'left'}}
    cur.items.push({tab:true,x:cur.x,w:target.pos-left-cur.x,size:t.size});cur.x=target.pos-left;continue}
   if(t.sp){if(cur.items.length&&!cur.items[cur.items.length-1].sp){cur.items.push({sp:true,w:t.w,size:t.size,x:cur.x,font:t.font});cur.x+=t.w}else if(cur.items.length){/*collapse*/}continue}
   const w=t.w;
   if(!fits(w)&&cur.items.some(i=>!i.sp)){// wrap
    while(cur.items.length&&cur.items[cur.items.length-1].sp){const s=cur.items.pop();cur.x-=s.w}
    newLine();cur.x=0;}
   t.x=cur.x;cur.items.push(t);cur.x+=w;
  }
  while(cur.items.length&&cur.items[cur.items.length-1].sp){const s=cur.items.pop();cur.x-=s.w}
  // metrics
  const sp=pp.sp||{};const mult=sp.rule==='auto'||!sp.rule?(sp.line?sp.line/240:1):1;
  for(const L of lines){let ms=0,mi=0;for(const it of L.items){if(it.img){mi=Math.max(mi,it.h)}else ms=Math.max(ms,it.size||0)}if(!ms&&!mi)ms=bsz;ms=ms||bsz*.0;if(!ms&&mi)ms=bsz;
   L.size=ms;let lh=ms*1.17*(sp.rule==='auto'||!sp.rule?mult:1);if(sp.rule==='exact')lh=sp.line/20;else if(sp.rule==='atLeast')lh=Math.max(lh,sp.line/20);if(mi)lh=Math.max(lh,mi+ms*.2);L.h=lh;L.imgH=mi;
   const w=L.items.length?(L.items[L.items.length-1].x+(L.items[L.items.length-1].w||0)):0;L.width=w}
  if(!P.runs.length||!lines.some(l=>l.items.length)){lines.forEach(l=>{l.size=bsz;l.h=bsz*1.17*(sp.rule==='auto'||!sp.rule?mult:1)})}
  return{lines,left,right,firstOff,hang,pp,label,before:(sp.before||0),after:(sp.after!=null?sp.after:(model.defP&&0)||0),jc:pp.jc,base:bsz}}
 // ---- drawing state
 let page=null,y=0;const L0=S.l,R0=S.r,T0=S.t,B0=S.b,cw=S.w-L0-R0;
 const newPage=()=>{page=pdf.addPage([S.w,S.h]);y=S.h-T0};
 const hexLum=h=>h;
 const drawFill=(pg,x,top,w,h,hex)=>pg.drawRectangle({x,y:top-h,width:w,height:h,color:col(hex)});
 const addLink=(pg,x,yb,w,h,url)=>{try{const ctx=pdf.context;const a=ctx.obj({Type:'Annot',Subtype:'Link',Rect:[x,yb,x+w,yb+h],Border:[0,0,0],A:{Type:'Action',S:'URI',URI:PL.PDFString.of(url)}});pg.node.addAnnot(ctx.register(a))}catch(e){}};
 function drawLine(pg,para,L,x0,topY,W,isLast){
  // x0 = container left (absolute), topY = top of line
  const left=para.left,right=para.right;let ox=x0+left;const avail=W-left-right-(L.first?Math.max(0,para.firstOff):0);
  const lineLeft=x0+left+(L.first?Math.max(0,para.firstOff):0);
  const hasSpaces=L.items.filter(i=>i.sp).length;let extra=0,shift=0;
  const jc=para.jc;
  if(jc==='center'||jc==='right'||jc==='end'){const free=avail-L.width+(L.first?Math.max(0,para.firstOff):0)-(L.first?Math.max(0,para.firstOff):0);const fr=(W-left-right)-(L.width- (L.first?0:0));shift=jc==='center'?(W-left-right-L.width-(L.first?0:0))/2:(W-left-right-L.width)}
  else if((jc==='both'||jc==='distribute')&&!isLast&&hasSpaces&&!L.pb){const free=(W-left-right)-L.width;if(free>0&&free<(W-left-right)*.35)extra=free/hasSpaces}
  let dx=0;const base=topY-L.h+L.size*.24+(L.imgH?0:0);
  // paragraph shading
  if(para.pp.shd)drawFill(page,x0+left,topY,W-left-right,L.h,para.pp.shd);
  for(const it of L.items){
   if(it.sp){dx+=extra;continue}
   const px=ox+it.x+shift+dx;
   if(it.img){const bl=topY-L.h+(L.h-it.h)/2;page.drawImage(it.img,{x:px,y:bl,width:it.w,height:it.h});continue}
   if(it.t){const f=it.f;const yy=base+(it.sup>0?it.fsz*.33:it.sup<0?-it.fsz*.12:0);
    const c=col(f.color);if(f.hl||f.shd)drawFill(page,px,yy+it.size*.95,it.w+(0),it.size*1.15,f.hl||f.shd);
    // keep following space inside drawn string for clean text extraction
    page.drawText(it.t,{x:px,y:yy,size:it.size,font:it.font,color:c});
    if(f.u)page.drawLine({start:{x:px,y:yy-it.size*.12},end:{x:px+it.w,y:yy-it.size*.12},thickness:Math.max(.4,it.size/22),color:c});
    if(f.strike)page.drawLine({start:{x:px,y:yy+it.size*.3},end:{x:px+it.w,y:yy+it.size*.3},thickness:Math.max(.4,it.size/22),color:c});
    if(it.link&&/^https?:|^mailto:/i.test(it.link))addLink(page,px,yy-it.size*.2,it.w,it.size*1.1,it.link)}
  }
  // underline/strike across spaces between linked words is skipped (cosmetic)
  if(L.first&&para.label){const lb=para.label;const lf=merge(para.base?{}:{},{});const rp=lb.fmt||{};const f0=P_firstFmt(para);const font=fontFor(merge(f0,{b:rp.b!==undefined?rp.b:f0.b,i:rp.i}));const sz=f0.sz||para.base;const txt=clean(lb.label);const lx=x0+Math.max(0,left-(para.hang||0))+(para.firstOff<0?0:0);
   page.drawText(txt,{x:Math.max(x0,lx),y:base,size:sz,font,color:col(f0.color)})}
 }
 const P_firstFmt=para=>{const r=para._firstRun;return r&&r.fmt?{sz:r.fmt.sz||para.base,b:r.fmt.b,i:r.fmt.i,color:r.fmt.color,font:r.fmt.font}:{sz:para.base,font:model.defR.font}};
 // ---- block flow
 progress(.15,'Laying out pages');
 const total=model.blocks.length;let done=0;
 newPage();let atTop=true;
 let lastAfter=0,lastStyle=null,lastCtx=false;
 async function flowBlocks(blocks,x0,W,pageAware){
  for(let bi=0;bi<blocks.length;bi++){const b=blocks[bi];
   if(b.type==='p'){const para=await layoutPara(b,W);para._firstRun=b.runs.find(r=>r.type==='t');
    if(b.pp.keepNext&&!atTop&&blocks[bi+1]&&blocks[bi+1].type==='p'){const nx=await layoutPara(blocks[bi+1],W);const need=para.before+para.lines[0].h+para.after+(nx.lines[0]?nx.lines[0].h:0);if(y-need<S.b){newPage();atTop=true}}
    if(b.pp.pbb&&!atTop){newPage();atTop=true}
    let before=atTop?0:para.before;if(para.pp.ctx&&lastStyle===b.styleId&&lastCtx){before=0;y+=lastAfter}y-=before;
    for(let i=0;i<para.lines.length;i++){const L=para.lines[i];
     if(y-L.h<S.b-0&&!atTop){newPage();atTop=true}
     drawLine(page,para,L,x0,y,W,i===para.lines.length-1);y-=L.h;atTop=false;
     if(L.pb){newPage();atTop=true}}
    y-=para.after;lastAfter=para.after;lastStyle=b.styleId;lastCtx=!!para.pp.ctx;
   }else if(b.type==='tbl'){await flowTable(b,x0,W)}
   if(pageAware){done++;if(done%20===0)progress(.15+.75*done/total,'Laying out page '+pdf.getPageCount())}
  }}
 // table
 async function measureCell(cell,w,mar){const inner=Math.max(10,w-mar.l-mar.r);const items=[];let h=mar.t+mar.b;
  for(const b of cell.blocks){if(b.type==='p'){const para=await layoutPara(b,inner);para._firstRun=b.runs.find(r=>r.type==='t');const ph=para.lines.reduce((a,l)=>a+l.h,0)+para.before+para.after;items.push({para,ph,kind:'p'});h+=ph}
   else if(b.type==='tbl'){const t=await measureTable(b,inner);items.push({t,kind:'t',ph:t.h});h+=t.h}}
  return{items,h}}
 async function measureTable(t,W){
  let grid=t.grid.slice();if(!grid.length){const n=Math.max(...t.rows.map(r=>r.cells.reduce((a,c)=>a+c.span,0)),1);grid=Array(n).fill(W/n)}
  let sum=grid.reduce((a,b)=>a+(b||0),0);if(sum>W+1||t.rows.some(r=>false)){grid=grid.map(g=>g*W/sum);sum=W}
  const colX=[0];grid.forEach(g=>colX.push(colX[colX.length-1]+g));
  const rows=[];
  for(const r of t.rows){const cells=[];let rh=r.h||0;
   for(const c of r.cells){const x=colX[Math.min(c.col,grid.length)]||0,w=(colX[Math.min(c.col+c.span,grid.length)]||sum)-x;
    const m=await measureCell(c,w,t.mar);cells.push({c,x,w,m});if(c.vmerge!=='cont'||true)rh=Math.max(rh,c.vmerge==='cont'?0:m.h)}
   rows.push({cells,h:rh+0.5,r})}
  const off=t.jc==='center'?(W-sum)/2:t.jc==='right'?(W-sum):0;
  return{rows,h:rows.reduce((a,r)=>a+r.h,0),grid,colX,sum,off,t}}
 function drawBorderLine(pg,x1,y1,x2,y2,b){if(!b)return;pg.drawLine({start:{x:x1,y:y1},end:{x:x2,y:y2},thickness:b.w,color:col(b.color)})}
 async function drawCellContent(cm,x,top,w,mar,cell){let yy=top-mar.t;
  let totalH=cm.h-mar.t-mar.b;
  if(cell.va==='center')yy-=Math.max(0,(cell._rowH-cm.h)/2);else if(cell.va==='bottom')yy-=Math.max(0,cell._rowH-cm.h);
  for(const it of cm.items){if(it.kind==='p'){const p=it.para;yy-=p.before;for(let i=0;i<p.lines.length;i++){const L=p.lines[i];drawLine(page,p,L,x+mar.l,yy,w-mar.l-mar.r,i===p.lines.length-1);yy-=L.h}yy-=p.after}
   else{await drawTable(it.t,x+mar.l,yy,w-mar.l-mar.r);yy-=it.t.h}}}
 async function drawTable(mt,x0,topY,W){let yy=topY;const bd=mt.t.borders;
  for(const row of mt.rows){
   for(const cell of row.cells){const c=cell.c;cell.c._rowH=row.h;const x=x0+mt.off+cell.x;
    if(c.fill)drawFill(page,x,yy,cell.w,row.h,c.fill);
    await drawCellContent(cell.m,x,yy,cell.w,mt.t.mar,c);
    const first=cell.x<1,last=Math.abs(cell.x+cell.w-mt.sum)<1,isTop=row===mt.rows[0],isBot=row===mt.rows[mt.rows.length-1];
    const bc=(side,inside)=>{const own=c.borders&&c.borders[side];if(own!==undefined)return own;if(!bd)return null;const v=bd[inside]!==undefined&&inside?bd[inside]:undefined;const edge=bd[side];return edge===undefined&&v===undefined?null:(edge!==undefined?edge:v)};
    const T=c.borders&&c.borders.top!==undefined?c.borders.top:(bd?(isTop?bd.top:bd.insideH):null),B=c.borders&&c.borders.bottom!==undefined?c.borders.bottom:(bd?(isBot?bd.bottom:bd.insideH):null),Lb=c.borders&&c.borders.left!==undefined?c.borders.left:(bd?(first?bd.left:bd.insideV):null),Rb=c.borders&&c.borders.right!==undefined?c.borders.right:(bd?(last?bd.right:bd.insideV):null);
    if(c.vmerge!=='cont')drawBorderLine(page,x,yy,x+cell.w,yy,T);
    drawBorderLine(page,x,yy-row.h,x+cell.w,yy-row.h,B);drawBorderLine(page,x,yy,x,yy-row.h,Lb);drawBorderLine(page,x+cell.w,yy,x+cell.w,yy-row.h,Rb)}
   yy-=row.h}}
 async function flowTable(t,x0,W){const mt=await measureTable(t,W);
  // draw row by row so tables can break across pages
  const pageRowsDraw=async(rows,startY)=>{const sub={...mt,rows};await drawTable(sub,x0,startY,W)};
  let batch=[],bh=0;
  const flush=async()=>{if(!batch.length)return;await pageRowsDraw(batch,y);y-=bh;batch=[];bh=0;atTop=false};
  for(const r of mt.rows){if(y-bh-r.h<S.b&&(batch.length||!atTop)){await flush();newPage();atTop=true;
    if(r.r.header){}}
   batch.push(r);bh+=r.h}
  await flush();y-=2}
 await flowBlocks(model.blocks,L0,cw,true);
 // drop an empty trailing page
 progress(.95,'Saving');
 pdf.setProducer('LocalKit (in-browser DOCX to PDF)');pdf.setCreator('LocalKit');if(model.title)pdf.setTitle(model.title);
 const bytes=await pdf.save();
 return{blob:new Blob([bytes],{type:'application/pdf'}),pages:pdf.getPageCount(),lost,lostChars:[...lostChars],stats:model.stats}}

// ------------------------------------------------------------------ HTML (any language, for Print > Save as PDF)
async function docxToHtml(file){
 const model=await parseDocx(file),numberer=makeNumberer(model);const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]);
 const urls=[];const imgUrl=im=>{if(!im)return'';const mt={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',webp:'image/webp',bmp:'image/bmp'}[im.ext]||'image/png';let s='';const b=im.bytes;for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return'data:'+mt+';base64,'+btoa(s)};
 const para=b=>{const pp=b.pp,num=numberer(pp);let st='';if(pp.jc)st+='text-align:'+({both:'justify',end:'right',start:'left'}[pp.jc]||pp.jc)+';';const left=((pp.ind&&pp.ind.left)||(num&&num.left)||0),hang=(pp.ind&&pp.ind.hang)||(num&&num.hang)||0;if(left)st+='margin-left:'+(left-hang)+'pt;';if(pp.sp){if(pp.sp.before!=null)st+='margin-top:'+pp.sp.before+'pt;';if(pp.sp.after!=null)st+='margin-bottom:'+pp.sp.after+'pt;'}
  const bsz=b.base.sz||11;st+='font-size:'+bsz+'pt;margin:'+(pp.sp&&pp.sp.before!=null?pp.sp.before:0)+'pt 0 '+(pp.sp&&pp.sp.after!=null?pp.sp.after:0)+'pt '+(left?(left-hang):0)+'pt;';
  let inner=num?'<span style="display:inline-block;min-width:'+Math.max(hang,14)+'pt">'+esc(num.label)+'</span>':'';
  for(const r of b.runs){if(r.type==='t'){const f=r.fmt;let s='';if(f.b)s+='font-weight:700;';if(f.i)s+='font-style:italic;';if(f.u)s+='text-decoration:underline;';if(f.strike)s+='text-decoration:line-through;';if(f.color)s+='color:#'+f.color+';';if(f.sz&&f.sz!==bsz)s+='font-size:'+f.sz+'pt;';if(f.font)s+='font-family:"'+f.font.replace(/"/g,'')+'",sans-serif;';if(f.hl)s+='background:#'+f.hl+';';let t=esc(f.caps?r.text.toUpperCase():r.text);if(f.vert==='superscript')t='<sup>'+t+'</sup>';if(f.vert==='subscript')t='<sub>'+t+'</sub>';t='<span style="'+s+'">'+t+'</span>';inner+=r.link?'<a href="'+esc(r.link)+'">'+t+'</a>':t}
   else if(r.type==='br')inner+='<br>';else if(r.type==='tab')inner+='<span style="display:inline-block;width:36pt"></span>';else if(r.type==='pb')inner+='<div style="break-after:page"></div>';
   else if(r.type==='img'&&r.img){const w=r.w||0;inner+='<img src="'+imgUrl(r.img)+'" style="max-width:100%;'+(w?'width:'+w+'pt;':'')+'">'}}
  return'<p style="'+st+'">'+(inner||'&nbsp;')+'</p>'};
 const tbl=t=>{let s='<table style="border-collapse:collapse;width:100%;margin:6pt 0">';const bd=t.borders;const bs=b=>b?b.w+'pt solid #'+b.color:'none';for(const r of t.rows){s+='<tr>';for(const c of r.cells){if(c.vmerge==='cont')continue;const bb=c.borders||bd||{};s+='<td colspan="'+c.span+'" style="vertical-align:top;padding:2pt 5pt;'+(c.fill?'background:#'+c.fill+';':'')+'border:'+bs(bb.top||(bd&&bd.insideH)||(bd&&bd.top))+'">'+blocks(c.blocks)+'</td>'}s+='</tr>'}return s+'</table>'};
 const blocks=bs=>bs.map(b=>b.type==='p'?para(b):tbl(b)).join('');
 const S=model.sect;
 return'<!doctype html><meta charset="utf-8"><title>'+esc(model.title||'Document')+'</title><style>@page{size:'+S.w+'pt '+S.h+'pt;margin:'+S.t+'pt '+S.r+'pt '+S.b+'pt '+S.l+'pt}body{font-family:Calibri,Arial,Helvetica,sans-serif;font-size:11pt;line-height:1.17;margin:20px auto;max-width:'+(S.w-S.l-S.r)+'pt}td,th{font-size:inherit}@media print{body{margin:0;max-width:none}}</style><body>'+blocks(model.blocks)}
window.LKDocx={parseDocx,docxToPdf,docxToHtml,makeNumberer};
})();
