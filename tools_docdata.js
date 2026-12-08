// ===== DOCX tools + CSV/Excel tools (all in the browser) =====
(function(){
const base=n=>n.replace(/\.[^.]+$/,'');
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const xl=()=>loadScript('lib/xlsx.full.min.js');
const dp=s=>new DOMParser().parseFromString(s,'application/xml');
const ser=d=>new XMLSerializer().serializeToString(d);
const wq=(n,t)=>n.getElementsByTagNameNS(W,t);
async function openDocx(f){await ensureCore();if(!/\.docx$/i.test(f.name))throw Error('Choose a .docx file (old .doc files must be saved as .docx first).');
 const z=await JSZip.loadAsync(await f.arrayBuffer());const e=z.file('word/document.xml');if(!e)throw Error('This is not a valid .docx file.');
 const doc=dp(await e.async('string'));return{z,doc,body:wq(doc,'body')[0]}}
const paraText=p=>[...p.getElementsByTagNameNS(W,'*')].map(n=>n.localName=='t'?n.textContent:n.localName=='tab'?'\t':n.localName=='br'||n.localName=='cr'?'\n':'').join('');
const pStyle=p=>{const s=wq(p,'pStyle')[0];return s?s.getAttributeNS(W,'val'):''};
function blocks(body){return[...body.children].filter(c=>c.localName!='sectPr')}
function docText(body){const out=[];for(const c of blocks(body)){if(c.localName=='p')out.push(paraText(c));else if(c.localName=='tbl'){for(const r of wq(c,'tr'))out.push([...r.children].filter(x=>x.localName=='tc').map(tc=>[...wq(tc,'p')].map(paraText).join(' ')).join('\t'))}}return out.join('\n')}
const save=async(z,doc,name,out)=>{z.file('word/document.xml',ser(doc));const b=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});out.add(b,name)};
const note=(out,t)=>out.el.append(h('div',{class:'out',style:'margin-top:6px'},t));
const prev=(out,t)=>{const ta=h('textarea',{readonly:'',style:'min-height:140px'});ta.value=t;out.el.append(ta)};
const D=(n,d,o)=>LK.file('Files',n,d,{kinds:['office','ext:docx'],accept:'.docx',also:['Business'],...o});

D('DOCX to Text','Extract the plain text of a .docx (paragraphs and table rows). Runs fully in your browser.',{kw:'docx word to txt text extract plain',
 run:async(fs,o,out)=>{const{body}=await openDocx(fs[0]);const t=docText(body);out.clear();out.add(new Blob([t],{type:'text/plain'}),base(fs[0].name)+'.txt');prev(out,t.slice(0,20000)+(t.length>20000?'\n... (shortened here, the download has everything)':''))}});
D('DOCX to HTML','Convert a .docx to a clean HTML file. Runs fully in your browser.',{kw:'docx word to html web page',
 run:async(fs,o,out)=>{await loadScript('lib/office/docx.js');out.clear();out.progress(.3,'Converting');const html=await LKDocx.docxToHtml(fs[0]);out.progressDone();out.add(new Blob([html],{type:'text/html'}),base(fs[0].name)+'.html')}});
D('DOCX to Markdown','Convert a .docx to Markdown (headings, bold/italic, lists, links, tables). Runs fully in your browser.',{kw:'docx word to markdown md',
 run:async(fs,o,out)=>{await loadScript('lib/office/docx.js');await loadScript('lib/turndown.js');const html=await LKDocx.docxToHtml(fs[0]);
  const td=new TurndownService({headingStyle:'atx',bulletListMarker:'-'});const body=new DOMParser().parseFromString(html,'text/html');body.querySelectorAll('style,script').forEach(x=>x.remove());
  let ic=0;body.querySelectorAll('img').forEach(im=>{im.setAttribute('src','image-'+(++ic)+'.png');im.setAttribute('alt','image '+ic)});let md=td.turndown(body.body.innerHTML).replace(/\n{3,}/g,'\n\n');out.clear();out.add(new Blob([md],{type:'text/markdown'}),base(fs[0].name)+'.md');prev(out,md.slice(0,20000));if(ic)note(out,ic+' picture(s) are referenced as image-1.png ... but not embedded. Use DOCX Extract Images to get the files.')}});
D('DOCX Word Count','Count words, characters, sentences, paragraphs, tables and images in a .docx, with reading time.',{kw:'docx word count characters statistics reading time',
 run:async(fs,o,out)=>{const{z,body}=await openDocx(fs[0]);const t=docText(body),w=(t.match(/\S+/g)||[]).length;const imgs=Object.keys(z.files).filter(n=>n.startsWith('word/media/')).length;
  out.text([`Words: ${w}`,`Characters (with spaces): ${t.replace(/\n/g,'').length}`,`Characters (no spaces): ${t.replace(/\s/g,'').length}`,`Sentences: ${(t.match(/[.!?]+(\s|$)/g)||[]).length}`,`Paragraphs: ${[...wq(body,'p')].filter(p=>paraText(p).trim()).length}`,`Tables: ${wq(body,'tbl').length}`,`Images: ${imgs}`,`Reading time: about ${Math.max(1,Math.round(w/230))} min`].join('\n'))}});
D('DOCX Extract Images','Pull every picture out of a .docx into a ZIP.',{kw:'docx word extract images pictures media',
 run:async(fs,o,out)=>{const{z}=await openDocx(fs[0]);const ns=Object.keys(z.files).filter(n=>n.startsWith('word/media/')&&!z.files[n].dir);if(!ns.length)throw Error('No images found in this document.');
  const o2=new JSZip();let i=0;for(const n of ns){o2.file(n.split('/').pop(),await z.file(n).async('blob'));out.progress(++i/ns.length,i+' / '+ns.length)}
  out.clear();out.add(await o2.generateAsync({type:'blob'}),base(fs[0].name)+'-images.zip');note(out,ns.length+' image(s) extracted.')}});
D('DOCX Find and Replace','Replace text across a whole .docx (body, tables) and keep the formatting of the surrounding text. Optional case-sensitive and whole-word matching.',{kw:'docx word find replace search edit text',
 opts:[{k:'f',l:'Find',t:'text',w:'200px'},{k:'r',l:'Replace with',t:'text',w:'200px'},{k:'c',l:'Match case',t:'chk',v:false},{k:'w',l:'Whole words',t:'chk',v:false}],
 run:async(fs,o,out)=>{if(!o.f)throw Error('Type the text to find.');const{z,doc}=await openDocx(fs[0]);
  const esc=o.f.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const re=new RegExp((o.w?'\\b':'')+esc+(o.w?'\\b':''),o.c?'g':'gi');let n=0;
  const parts=['word/document.xml',...Object.keys(z.files).filter(x=>/^word\/(header|footer|footnotes|endnotes)\d*\.xml$/.test(x))];
  for(const part of parts){const d=part=='word/document.xml'?doc:dp(await z.file(part).async('string'));
   for(const p of wq(d,'p')){const ts=[...wq(p,'t')];if(!ts.length)continue;const full=ts.map(t=>t.textContent).join('');re.lastIndex=0;const ms=[...full.matchAll(re)];if(!ms.length)continue;
    const starts=[];let acc=0;ts.forEach(t=>{starts.push(acc);acc+=t.textContent.length});const txt=ts.map(t=>t.textContent);
    for(const m of ms.reverse()){const s=m.index,e=s+m[0].length;let first=true;for(let i=ts.length-1;i>=0;i--){const a=starts[i],b=a+txt[i].length;if(b<=s||a>=e)continue;const ls=Math.max(s,a)-a,le=Math.min(e,b)-a;
      txt[i]=txt[i].slice(0,ls)+txt[i].slice(le);}
     let k=ts.findIndex((t,i)=>starts[i]<=s&&s<=starts[i]+txt[i].length+(e-s)&&(starts[i]+(txt[i].length+(e-s))>s));if(k<0)k=0;
     // insert replacement into the run where the match began
     for(let i=ts.length-1;i>=0;i--){if(starts[i]<=s){k=i;break}}
     const off=s-starts[k];txt[k]=txt[k].slice(0,off)+o.r+txt[k].slice(off);n++}
    ts.forEach((t,i)=>{t.textContent=txt[i];t.setAttribute('xml:space','preserve')})}
   if(part!='word/document.xml')z.file(part,ser(d))}
  if(!n)throw Error('"'+o.f+'" was not found.');out.clear();await save(z,doc,base(fs[0].name)+'-edited.docx',out);out.el.append(h('div',{class:'out'},n+' replacement'+(n>1?'s':'')+' made.'))}});
D('DOCX Metadata','See, edit or strip the author, title and other properties stored in a .docx.',{kw:'docx word metadata properties author title remove edit',
 opts:[{k:'mode',l:'Action',t:'sel',o:[['view','Show only'],['set','Set fields below'],['strip','Remove all']],v:'view'},{k:'title',l:'Title',t:'text'},{k:'author',l:'Author',t:'text'},{k:'subject',l:'Subject',t:'text'}],
 run:async(fs,o,out)=>{const z=await JSZip.loadAsync(await fs[0].arrayBuffer());const cf=z.file('docProps/core.xml');const cx=cf?await cf.async('string'):'';
  const get=t=>(cx.match(new RegExp('<[a-z]+:'+t+'[^>]*>([^<]*)<'))||[])[1]||'';const rows=['title','creator','subject','lastModifiedBy','created','modified'].map(t=>t+': '+(get(t)||'(empty)'));
  const af=z.file('docProps/app.xml');if(af){const ax=await af.async('string');for(const t of ['Application','Pages','Words','Company'])rows.push(t+': '+((ax.match(new RegExp('<'+t+'>([^<]*)<'))||[])[1]||'(empty)'))}
  if(o.mode=='view'){out.text(rows.join('\n'));return}
  let nx=cx;const xe=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const set=(t,v)=>{const re=new RegExp('(<[a-z]+:'+t+'[^>]*>)[^<]*(</)');if(re.test(nx))nx=nx.replace(re,'$1'+xe(v)+'$2');else if(v)nx=nx.replace(/<\/cp:coreProperties>/,`<dc:${t}>${xe(v)}</dc:${t}></cp:coreProperties>`)};
  if(o.mode=='strip'){['title','creator','subject','lastModifiedBy','description','keywords'].forEach(t=>set(t,''));if(af)z.file('docProps/app.xml',(await af.async('string')).replace(/<(Company|Manager)>[^<]*</g,'<$1><'))}
  else{if(o.title)set('title',o.title);if(o.author)set('creator',o.author);if(o.subject)set('subject',o.subject)}
  if(cf)z.file('docProps/core.xml',nx);else throw Error('This file has no properties part to edit.');
  out.clear();out.add(await z.generateAsync({type:'blob',compression:'DEFLATE'}),base(fs[0].name)+'-meta.docx')}});
D('Split DOCX','Split a .docx into several documents at every page break, every Heading 1, or every N paragraphs. Result is a ZIP.',{kw:'docx word split divide parts chapters',
 opts:[{k:'by',l:'Split at',t:'sel',o:[['pb','Page breaks'],['h1','Heading 1'],['n','Every N paragraphs']],v:'h1'},{k:'n',l:'N',t:'num',v:20}],
 run:async(fs,o,out)=>{const{z,doc,body}=await openDocx(fs[0]);const bl=blocks(body),sect=[...body.children].find(c=>c.localName=='sectPr');const groups=[[]];
  const hasPb=c=>[...wq(c,'br')].some(b=>b.getAttributeNS(W,'type')=='page')||wq(c,'lastRenderedPageBreak').length&&false;
  bl.forEach((c,i)=>{let cut=false;
   if(o.by=='h1'&&c.localName=='p'&&/^(Heading1|Titre1)$/i.test(pStyle(c))&&groups[groups.length-1].length)cut=true;
   if(o.by=='n'&&groups[groups.length-1].filter(x=>x.localName=='p').length>=Math.max(1,o.n))cut=true;
   if(cut)groups.push([]);groups[groups.length-1].push(c);
   if(o.by=='pb'&&c.localName=='p'&&hasPb(c))groups.push([])});
  const g=groups.filter(x=>x.length);if(g.length<2)throw Error('Nothing to split here: only one part was found. Try another split rule.');
  const o2=new JSZip(),orig=bl.slice();let i=0;
  for(const grp of g){const d2=doc.cloneNode(true),b2=wq(d2,'body')[0];[...b2.children].forEach(c=>{if(c.localName!='sectPr')b2.removeChild(c)});
   const idx=grp.map(c=>orig.indexOf(c));const clones=[...wq(dp(ser(doc)),'body')[0].children].filter(c=>c.localName!='sectPr');const s2=[...b2.children].find(c=>c.localName=='sectPr');
   idx.forEach(k=>b2.insertBefore(d2.importNode(clones[k],true),s2||null));
   const zz=new JSZip();for(const n of Object.keys(z.files))if(!z.files[n].dir)zz.file(n,await z.file(n).async('uint8array'));zz.file('word/document.xml',ser(d2));
   o2.file(`${base(fs[0].name)}-part${String(++i).padStart(2,'0')}.docx`,await zz.generateAsync({type:'uint8array',compression:'DEFLATE'}));out.progress(i/g.length,i+' / '+g.length)}
  out.clear();out.add(await o2.generateAsync({type:'blob'}),base(fs[0].name)+'-split.zip');note(out,g.length+' documents created. Limit: pictures are kept inside each part even if unused, so parts can be larger than needed.')}});
D('Merge DOCX','Join several .docx files into one (in the order chosen), with a page break between them. Pictures are carried over.',{multi:true,kw:'docx word merge combine join',
 opts:[{k:'pb',l:'Page break between files',t:'chk',v:true}],
 run:async(fs,o,out)=>{if(fs.length<2)throw Error('Choose two or more .docx files.');const A=await openDocx(fs[0]);const sect=[...A.body.children].find(c=>c.localName=='sectPr');
  let rels=await A.z.file('word/_rels/document.xml.rels').async('string');let ct=await A.z.file('[Content_Types].xml').async('string');let rid=1000;
  for(let i=1;i<fs.length;i++){out.progress(i/fs.length,'Adding '+fs[i].name);const B=await openDocx(fs[i]);const brl=await B.z.file('word/_rels/document.xml.rels').async('string');
   const map={};
   for(const m of brl.matchAll(/<Relationship [^>]*>/g)){const t=m[0];const id=(t.match(/Id="([^"]+)"/)||[])[1],tg=(t.match(/Target="([^"]+)"/)||[])[1],ty=(t.match(/Type="([^"]+)"/)||[])[1];
    if(/\/image$/.test(ty)&&!/^http/.test(tg)){const nn=`media/m${i}_${tg.split('/').pop()}`;const data=await B.z.file('word/'+tg.replace(/^\//,'').replace(/^word\//,'')).async('uint8array');A.z.file('word/'+nn,data);const nid='rIdM'+(++rid);map[id]=nid;rels=rels.replace('</Relationships>',`<Relationship Id="${nid}" Type="${ty}" Target="${nn}"/></Relationships>`);
     const ext=nn.split('.').pop().toLowerCase();if(!new RegExp('Extension="'+ext+'"','i').test(ct))ct=ct.replace('</Types>',`<Default Extension="${ext}" ContentType="${({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',bmp:'image/bmp',emf:'image/x-emf'})[ext]||'application/octet-stream'}"/></Types>`)}}
   if(o.pb){const p=A.doc.createElementNS(W,'w:p'),r=A.doc.createElementNS(W,'w:r'),br=A.doc.createElementNS(W,'w:br');br.setAttributeNS(W,'w:type','page');r.append(br);p.append(r);A.body.insertBefore(p,sect||null)}
   for(const c of blocks(B.body)){const n=A.doc.importNode(c,true);
    for(const e of [n,...n.getElementsByTagName('*')])for(const a of [...e.attributes])if(map[a.value]&&/embed|link|id$/i.test(a.name))a.value=map[a.value];
    A.body.insertBefore(n,sect||null)}}
  A.z.file('word/_rels/document.xml.rels',rels);A.z.file('[Content_Types].xml',ct);out.clear();await save(A.z,A.doc,'merged.docx',out);
  note(out,'Merged '+fs.length+' files. Styles and list numbering come from the first file, so list numbering or custom styles of later files can look different.')}});

// ---------- CSV / Excel ----------
const S=(n,d,o,run)=>LK.file('Data',n,d,{kinds:['ext:csv','ext:xlsx','ext:xls','ext:tsv'],accept:'.csv,.tsv,.txt,.xlsx,.xls,.xlsm,.ods',also:['Files'],...o,run});
async function readTable(f,sheet){await xl();const wb=XLSX.read(await f.arrayBuffer(),{type:'array',raw:false,cellDates:false});const nm=sheet&&wb.SheetNames.includes(sheet)?sheet:wb.SheetNames[0];
 const rows=XLSX.utils.sheet_to_json(wb.Sheets[nm],{header:1,raw:false,defval:'',blankrows:false});return{rows,wb,sheet:nm}}
const toCsv=rows=>rows.map(r=>r.map(v=>{v=v==null?'':String(v);return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\r\n');
const blobCsv=rows=>new Blob(['\ufeff'+toCsv(rows)],{type:'text/csv'});
const num=v=>{if(v===''||v==null)return NaN;const s=String(v).trim().replace(/[\s,$€£%]/g,m=>m==','?'':'');return s===''?NaN:Number(s)};
const colIdx=(hdr,spec)=>{spec=String(spec).trim();let i=hdr.findIndex(h=>String(h).trim().toLowerCase()==spec.toLowerCase());if(i<0&&/^\d+$/.test(spec))i=+spec-1;if(i<0||i>=hdr.length)throw Error('Column "'+spec+'" not found. Columns: '+hdr.join(', '));return i};
const SH={k:'sheet',l:'Sheet name (blank = first)',t:'text',w:'140px'};
S('XLSX to CSV','Convert every sheet of an Excel workbook (.xlsx/.xls/.ods) to CSV (UTF-8). One sheet gives a .csv, several give a ZIP.',{kw:'excel xlsx xls ods to csv convert export sheets',opts:[{k:'d',l:'Delimiter',t:'sel',o:[[',','Comma'],[';','Semicolon'],['\t','Tab']],v:','}]},
 async(fs,o,out)=>{await xl();const wb=XLSX.read(await fs[0].arrayBuffer(),{type:'array'});out.clear();const mk=ws=>XLSX.utils.sheet_to_csv(ws,{FS:o.d,blankrows:false});
  if(wb.SheetNames.length==1){out.add(new Blob(['\ufeff'+mk(wb.Sheets[wb.SheetNames[0]])],{type:'text/csv'}),base(fs[0].name)+'.csv');return}
  const z=new JSZip();wb.SheetNames.forEach((n,i)=>{z.file(base(fs[0].name)+'-'+n.replace(/[\\/:*?"<>|]/g,'_')+'.csv','\ufeff'+mk(wb.Sheets[n]));out.progress((i+1)/wb.SheetNames.length,n)});
  out.progressDone();out.add(await z.generateAsync({type:'blob'}),base(fs[0].name)+'-csv.zip')});
S('XLSX Split Sheets','Save each sheet of a workbook as its own .xlsx (ZIP).',{kw:'excel xlsx split sheets separate workbook'},
 async(fs,o,out)=>{await xl();const wb=XLSX.read(await fs[0].arrayBuffer(),{type:'array'});if(wb.SheetNames.length<2)throw Error('This workbook has only one sheet.');const z=new JSZip();
  wb.SheetNames.forEach((n,i)=>{const w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,wb.Sheets[n],n.slice(0,31));z.file(n.replace(/[\\/:*?"<>|]/g,'_')+'.xlsx',XLSX.write(w,{bookType:'xlsx',type:'array'}));out.progress((i+1)/wb.SheetNames.length,n)});
  out.clear();out.add(await z.generateAsync({type:'blob'}),base(fs[0].name)+'-sheets.zip');note(out,'Limit: values and formulas are kept; cell styling, charts and images are not.')});
S('XLSX / CSV Merge to Workbook','Combine several spreadsheets or CSV files into one workbook (each file or sheet becomes a sheet), or stack them into a single sheet.',{multi:true,kw:'excel xlsx merge combine workbook sheets csv stack',opts:[{k:'m',l:'Mode',t:'sel',o:[['sheets','One sheet per file/sheet'],['stack','Stack rows into one sheet']],v:'sheets'}]},
 async(fs,o,out)=>{if(fs.length<2)throw Error('Choose two or more files.');await xl();const w=XLSX.utils.book_new(),used=new Set();let all=[],hdr=null;
  for(let i=0;i<fs.length;i++){out.progress(i/fs.length,fs[i].name);const wb=XLSX.read(await fs[i].arrayBuffer(),{type:'array'});
   for(const n of wb.SheetNames){if(o.m=='sheets'){let nm=(wb.SheetNames.length>1?base(fs[i].name)+'-'+n:base(fs[i].name)).slice(0,31).replace(/[\\/?*[\]:]/g,'_'),k=2,b=nm;while(used.has(nm.toLowerCase()))nm=b.slice(0,28)+'-'+k++;used.add(nm.toLowerCase());XLSX.utils.book_append_sheet(w,wb.Sheets[n],nm)}
    else{const r=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:'',blankrows:false});if(!r.length)continue;if(!hdr){hdr=r[0];all.push(hdr)}all.push(...r.slice(1))}}}
  if(o.m=='stack')XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(all),'Merged');
  out.clear();out.add(new Blob([XLSX.write(w,{bookType:'xlsx',type:'array'})]),'merged.xlsx');if(o.m=='stack')note(out,(all.length-1)+' rows stacked (first file header used; columns are matched by position).')});
S('Spreadsheet to JSON','Convert a CSV or Excel sheet to JSON (array of objects using the header row).',{kw:'xlsx excel csv to json convert',opts:[SH]},
 async(fs,o,out)=>{const{rows}=await readTable(fs[0],o.sheet);if(rows.length<2)throw Error('Need a header row and at least one data row.');const hdr=rows[0].map((h,i)=>String(h||'col'+(i+1)));
  const js=JSON.stringify(rows.slice(1).map(r=>Object.fromEntries(hdr.map((h,i)=>[h,r[i]===undefined?'':r[i]]))),null,2);out.clear();out.add(new Blob([js],{type:'application/json'}),base(fs[0].name)+'.json');prev(out,js.slice(0,8000))});
S('Spreadsheet to SQL','Turn a CSV or Excel sheet into CREATE TABLE and INSERT statements (column types guessed from the data).',{kw:'xlsx excel csv to sql insert create table',opts:[SH,{k:'t',l:'Table name',t:'text',v:'my_table',w:'130px'},{k:'d',l:'Dialect',t:'sel',o:[['mysql','MySQL'],['pg','PostgreSQL'],['sqlite','SQLite']],v:'mysql'}]},
 async(fs,o,out)=>{const{rows}=await readTable(fs[0],o.sheet);if(rows.length<2)throw Error('Need a header row and data.');const q=o.d=='mysql'?'`':'"';const hdr=rows[0].map((h,i)=>String(h||'col'+(i+1)).trim().replace(/\W+/g,'_'));const data=rows.slice(1);
  const type=i=>{const v=data.map(r=>r[i]).filter(x=>x!=='');if(!v.length)return 'TEXT';if(v.every(x=>/^-?\d+$/.test(x)))return o.d=='sqlite'?'INTEGER':'BIGINT';if(v.every(x=>!isNaN(num(x))&&/^-?[\d.]+$/.test(x)))return o.d=='mysql'?'DOUBLE':o.d=='pg'?'DOUBLE PRECISION':'REAL';return o.d=='mysql'?'VARCHAR(255)':'TEXT'};
  const e=v=>v===''||v==null?'NULL':/^-?\d+(\.\d+)?$/.test(v)&&!/^0\d/.test(v)?v:"'"+String(v).replace(/'/g,"''")+"'";
  let s=`CREATE TABLE ${q}${o.t}${q} (\n`+hdr.map((h,i)=>`  ${q}${h}${q} ${type(i)}`).join(',\n')+'\n);\n\n';
  for(let i=0;i<data.length;i+=500){s+=`INSERT INTO ${q}${o.t}${q} (${hdr.map(h=>q+h+q).join(', ')}) VALUES\n`+data.slice(i,i+500).map(r=>'  ('+hdr.map((_,k)=>e(r[k])).join(', ')+')').join(',\n')+';\n';out.progress(Math.min(1,(i+500)/data.length),'Writing')}
  out.clear();out.add(new Blob([s],{type:'text/plain'}),base(fs[0].name)+'.sql');prev(out,s.slice(0,6000))});
S('CSV Merge Files','Stack several CSV/Excel files into one CSV. Columns are matched by header name; missing columns stay empty.',{multi:true,kw:'csv merge combine concatenate append files stack'},
 async(fs,o,out)=>{if(fs.length<2)throw Error('Choose two or more files.');const hdr=[],tabs=[];for(let i=0;i<fs.length;i++){out.progress(i/fs.length,fs[i].name);const{rows}=await readTable(fs[i]);if(!rows.length)continue;const h=rows[0].map(String);h.forEach(x=>{if(!hdr.includes(x))hdr.push(x)});tabs.push({h,r:rows.slice(1)})}
  const all=[hdr];tabs.forEach(t=>t.r.forEach(r=>all.push(hdr.map(c=>{const k=t.h.indexOf(c);return k<0?'':r[k]}))));out.clear();out.add(blobCsv(all),'merged.csv');note(out,`${all.length-1} rows, ${hdr.length} columns from ${tabs.length} files.`)});
S('CSV Split','Split a CSV/Excel sheet into several CSV files: every N rows, or one file per value of a column. Result is a ZIP with the header repeated in each file.',{kw:'csv split divide rows chunks column value',opts:[{k:'m',l:'Split by',t:'sel',o:[['n','Rows per file'],['c','Column value']],v:'n'},{k:'n',l:'Rows per file',t:'num',v:1000},{k:'col',l:'Column (name or number)',t:'text',w:'140px'}]},
 async(fs,o,out)=>{const{rows}=await readTable(fs[0]);if(rows.length<2)throw Error('No data rows.');const h=rows[0],d=rows.slice(1),z=new JSZip();let parts=[];
  if(o.m=='n'){const n=Math.max(1,o.n|0);for(let i=0;i<d.length;i+=n)parts.push([String(parts.length+1).padStart(3,'0'),d.slice(i,i+n)])}
  else{const k=colIdx(h,o.col||1),m=new Map();d.forEach(r=>{const v=r[k]===''?'(empty)':r[k];(m.get(v)||m.set(v,[]).get(v)).push(r)});parts=[...m].map(([v,r])=>[String(v).replace(/[\\/:*?"<>|]/g,'_').slice(0,60),r])}
  if(parts.length>2000)throw Error('That would make '+parts.length+' files. Pick a bigger chunk size or another column.');
  parts.forEach(([n,r],i)=>{z.file(base(fs[0].name)+'-'+n+'.csv',new Uint8Array([...new TextEncoder().encode('\ufeff'+toCsv([h,...r]))]));if(i%20==0)out.progress((i+1)/parts.length,(i+1)+' / '+parts.length)});
  out.clear();out.add(await z.generateAsync({type:'blob'}),base(fs[0].name)+'-split.zip');note(out,parts.length+' files.')});
S('CSV Remove Duplicates','Remove duplicate rows from a CSV/Excel sheet, comparing all columns or chosen ones. Keeps the first (or last) copy.',{kw:'csv dedupe duplicates remove unique rows',opts:[SH,{k:'cols',l:'Compare columns (names/numbers, comma separated; blank = all)',t:'text',w:'200px'},{k:'ci',l:'Ignore case and spaces',t:'chk',v:true},{k:'keep',l:'Keep',t:'sel',o:[['first','First'],['last','Last']],v:'first'}]},
 async(fs,o,out)=>{const{rows}=await readTable(fs[0],o.sheet);if(rows.length<2)throw Error('No data rows.');const h=rows[0],cols=o.cols.trim()?o.cols.split(',').map(c=>colIdx(h,c)):h.map((_,i)=>i);
  const norm=v=>o.ci?String(v).trim().replace(/\s+/g,' ').toLowerCase():String(v);const seen=new Map();rows.slice(1).forEach((r,i)=>{const k=JSON.stringify(cols.map(c=>norm(r[c]??'')));if(o.keep=='first'){if(!seen.has(k))seen.set(k,r)}else seen.set(k,r)});
  const res=[h,...seen.values()];out.clear();out.add(blobCsv(res),base(fs[0].name)+'-deduped.csv');note(out,`${rows.length-1-(res.length-1)} duplicate row(s) removed, ${res.length-1} kept.`)});
S('CSV Transpose','Swap rows and columns of a CSV/Excel sheet.',{kw:'csv transpose rotate swap rows columns',opts:[SH]},
 async(fs,o,out)=>{const{rows}=await readTable(fs[0],o.sheet);const w=Math.max(...rows.map(r=>r.length)),t=Array.from({length:w},(_,c)=>rows.map(r=>r[c]??''));out.clear();out.add(blobCsv(t),base(fs[0].name)+'-transposed.csv');note(out,`${rows.length}x${w} became ${w}x${rows.length}.`)});
S('CSV Filter Rows','Keep only the rows where a column matches a condition (contains, equals, greater than, empty...). Output is a CSV.',{kw:'csv filter rows condition where search keep',opts:[SH,{k:'col',l:'Column (name or number)',t:'text',w:'130px'},{k:'op',l:'Condition',t:'sel',o:[['contains','contains'],['eq','equals'],['ne','does not equal'],['gt','is greater than'],['lt','is less than'],['empty','is empty'],['full','is not empty'],['re','matches regex']],v:'contains'},{k:'val',l:'Value',t:'text',w:'140px'}]},
 async(fs,o,out)=>{const{rows}=await readTable(fs[0],o.sheet);const h=rows[0],k=colIdx(h,o.col||1),v=o.val;const re=o.op=='re'?new RegExp(v,'i'):null;
  const ok=x=>{x=String(x??'');switch(o.op){case'contains':return x.toLowerCase().includes(v.toLowerCase());case'eq':return x.toLowerCase()==v.toLowerCase();case'ne':return x.toLowerCase()!=v.toLowerCase();case'gt':return num(x)>num(v);case'lt':return num(x)<num(v);case'empty':return x.trim()==='';case'full':return x.trim()!=='';default:return re.test(x)}};
  const r=rows.slice(1).filter(r=>ok(r[k]));out.clear();out.add(blobCsv([h,...r]),base(fs[0].name)+'-filtered.csv');note(out,`${r.length} of ${rows.length-1} rows kept.`)});
S('CSV Sort','Sort a CSV/Excel sheet by one or two columns (text, numbers or dates).',{kw:'csv sort order rows ascending descending',opts:[SH,{k:'c1',l:'Sort by (name/number)',t:'text',w:'120px'},{k:'o1',l:'Order',t:'sel',o:[['a','A to Z / low to high'],['d','Z to A / high to low']],v:'a'},{k:'c2',l:'Then by',t:'text',w:'110px'},{k:'ty',l:'Compare as',t:'sel',o:[['auto','Auto'],['text','Text'],['num','Numbers'],['date','Dates']],v:'auto'}]},
 async(fs,o,out)=>{const{rows}=await readTable(fs[0],o.sheet);const h=rows[0],ks=[colIdx(h,o.c1||1)];if(o.c2.trim())ks.push(colIdx(h,o.c2));const d=rows.slice(1);
  const cmp=(a,b,k)=>{let x=a[k]??'',y=b[k]??'';if(x===''&&y==='')return 0;if(x==='')return 1e12;if(y==='')return -1e12;const ty=o.ty=='auto'?(d.every(r=>(r[k]??'')===''||!isNaN(num(r[k])))?'num':'text'):o.ty;if(ty=='num'){x=num(x);y=num(y);if(isNaN(x)&&isNaN(y))return 0;if(isNaN(x))return 1;if(isNaN(y))return -1;return x-y}if(ty=='date'){return (Date.parse(x)||0)-(Date.parse(y)||0)}return String(x).localeCompare(String(y),undefined,{numeric:true,sensitivity:'base'})};
  d.sort((a,b)=>{for(let i=0;i<ks.length;i++){const r=cmp(a,b,ks[i]);if(r)return Math.abs(r)>=1e12?r:(i==0&&o.o1=='d'?-r:r)}return 0});out.clear();out.add(blobCsv([h,...d]),base(fs[0].name)+'-sorted.csv')});
S('CSV Clean','Tidy a CSV/Excel sheet: trim spaces, collapse double spaces, drop empty rows and empty columns, and optionally fix case in the header.',{kw:'csv clean tidy trim spaces empty rows columns normalize',opts:[SH,{k:'er',l:'Remove empty rows',t:'chk',v:true},{k:'ec',l:'Remove empty columns',t:'chk',v:true},{k:'hd',l:'Header style',t:'sel',o:[['keep','Keep'],['lower','lower case'],['snake','snake_case'],['title','Title Case']],v:'keep'}]},
 async(fs,o,out)=>{let{rows}=await readTable(fs[0],o.sheet);const before=rows.length;rows=rows.map(r=>r.map(v=>String(v??'').replace(/\u00a0/g,' ').trim().replace(/ {2,}/g,' ')));if(o.er)rows=rows.filter(r=>r.some(v=>v!==''));
  if(o.ec&&rows.length){const w=Math.max(...rows.map(r=>r.length));const keep=[];for(let c=0;c<w;c++)if(rows.slice(1).some(r=>(r[c]??'')!==''))keep.push(c);rows=rows.map(r=>keep.map(c=>r[c]??''))}
  if(rows.length){const f={keep:x=>x,lower:x=>x.toLowerCase(),snake:x=>x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'_').replace(/^_|_$/g,''),title:x=>x.toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase())}[o.hd];rows[0]=rows[0].map(f)}
  out.clear();out.add(blobCsv(rows),base(fs[0].name)+'-clean.csv');note(out,`${before-rows.length} empty row(s) removed.`)});
S('CSV Column Stats','Per-column summary of a CSV/Excel sheet: count, empty, unique, and for number columns min, max, mean, median and total. Also saves a CSV.',{kw:'csv column statistics stats summary profile describe mean median',opts:[SH]},
 async(fs,o,out)=>{const{rows}=await readTable(fs[0],o.sheet);if(rows.length<2)throw Error('No data rows.');const h=rows[0],d=rows.slice(1),res=[['column','filled','empty','unique','type','min','max','mean','median','sum','top value']];
  h.forEach((n,i)=>{const v=d.map(r=>r[i]??''),f=v.filter(x=>x!==''),u=new Set(f),ns=f.map(num).filter(x=>!isNaN(x)),isN=f.length&&ns.length==f.length;const cnt={};f.forEach(x=>cnt[x]=(cnt[x]||0)+1);const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
   if(isN){const s=[...ns].sort((a,b)=>a-b),sum=ns.reduce((a,b)=>a+b,0),med=s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2;const r=x=>+x.toFixed(4);res.push([n,f.length,v.length-f.length,u.size,'number',s[0],s[s.length-1],r(sum/ns.length),r(med),r(sum),top?top[0]+' ('+top[1]+')':''])}
   else{const L=f.map(x=>String(x).length);res.push([n,f.length,v.length-f.length,u.size,'text',L.length?'len '+Math.min(...L):'',L.length?'len '+Math.max(...L):'','','','',top?top[0]+' ('+top[1]+')':''])}});
  out.clear();out.add(blobCsv(res),base(fs[0].name)+'-stats.csv');const t=h2=>res.map(r=>r.join(' | ')).join('\n');prev(out,`${d.length} rows, ${h.length} columns\n\n`+t());});
S('CSV Pivot Summary','Group rows by one column and total another: count, sum, average, min or max (like a simple pivot table).',{kw:'csv pivot table summary group by aggregate sum average count',opts:[SH,{k:'g',l:'Group by (name/number)',t:'text',w:'130px'},{k:'v',l:'Value column',t:'text',w:'130px'},{k:'a',l:'Calculate',t:'sel',o:[['sum','Sum'],['avg','Average'],['count','Count'],['min','Min'],['max','Max']],v:'sum'}]},
 async(fs,o,out)=>{const{rows}=await readTable(fs[0],o.sheet);const h=rows[0],g=colIdx(h,o.g||1);const vi=o.a=='count'&&!o.v.trim()?g:colIdx(h,o.v||2);const m=new Map();
  rows.slice(1).forEach(r=>{const k=r[g]===''?'(empty)':r[g];const e=m.get(k)||m.set(k,{n:0,v:[]}).get(k);e.n++;const x=num(r[vi]);if(!isNaN(x))e.v.push(x)});
  const f={sum:e=>e.v.reduce((a,b)=>a+b,0),avg:e=>e.v.length?e.v.reduce((a,b)=>a+b,0)/e.v.length:'',count:e=>e.n,min:e=>e.v.length?Math.min(...e.v):'',max:e=>e.v.length?Math.max(...e.v):''}[o.a];
  const res=[[h[g],o.a+' of '+h[vi]],...[...m].map(([k,e])=>{const x=f(e);return[k,typeof x=='number'?+x.toFixed(6):x]}).sort((a,b)=>(num(b[1])||0)-(num(a[1])||0))];
  out.clear();out.add(blobCsv(res),base(fs[0].name)+'-pivot.csv');prev(out,res.slice(0,60).map(r=>r.join(' | ')).join('\n'))});
S('CSV Join Files','Join two CSV/Excel files on a key column (like a database join). Choose the first file, then the second, in that order.',{multi:true,kw:'csv join merge lookup vlookup key two files inner left',opts:[{k:'k1',l:'Key column in file 1',t:'text',w:'120px'},{k:'k2',l:'Key column in file 2 (blank = same)',t:'text',w:'120px'},{k:'t',l:'Join type',t:'sel',o:[['left','Left (keep all of file 1)'],['inner','Inner (only matches)'],['full','Full (everything)']],v:'left'}]},
 async(fs,o,out)=>{if(fs.length!=2)throw Error('Choose exactly two files.');const A=(await readTable(fs[0])).rows,B=(await readTable(fs[1])).rows;if(!A.length||!B.length)throw Error('A file is empty.');
  const ka=colIdx(A[0],o.k1||1),kb=colIdx(B[0],(o.k2||o.k1||'1'));const norm=v=>String(v??'').trim().toLowerCase();const idx=new Map();B.slice(1).forEach(r=>{const k=norm(r[kb]);(idx.get(k)||idx.set(k,[]).get(k)).push(r)});
  const bh=B[0].filter((_,i)=>i!=kb).map(x=>A[0].includes(x)?x+'_2':x);const res=[[...A[0],...bh]],used=new Set();let miss=0;
  A.slice(1).forEach(r=>{const m=idx.get(norm(r[ka]));if(m){used.add(norm(r[ka]));m.forEach(b=>res.push([...r,...b.filter((_,i)=>i!=kb)]))}else if(o.t!='inner'){miss++;res.push([...r,...bh.map(()=>'')])}});
  if(o.t=='full')B.slice(1).forEach(b=>{if(!used.has(norm(b[kb]))){const r=A[0].map((_,i)=>i==ka?b[kb]:'');res.push([...r,...b.filter((_,i)=>i!=kb)])}});
  out.clear();out.add(blobCsv(res),'joined.csv');note(out,`${res.length-1} rows. ${miss} row(s) of file 1 had no match.`)});
})();
