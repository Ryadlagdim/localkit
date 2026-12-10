// ===== Open and edit: text/code, CSV/XLSX grid, ZIP/archive entries =====
(function(){
const base=n=>n.replace(/\.[^.]+$/,'');
const TEXT=/\.(txt|md|markdown|json|xml|yaml|yml|html?|css|js|ts|jsx|tsx|php|py|rb|java|c|h|cpp|cs|go|rs|sql|sh|ini|toml|env|log|svg|csv|tsv|vue|blade\.php)$/i;
const SHEET=/\.(csv|tsv|xlsx|xls|xlsm|ods)$/i, ZIP=/\.(zip|docx|xlsx|pptx|odt|ods|epub|jar|apk)$/i;
const dlb=(blob,name)=>{const a=h('a',{href:URL.createObjectURL(blob),download:name},'Download '+name);return a};
function textEditor(f,box){const ta=h('textarea',{spellcheck:'false',style:'width:100%;min-height:340px;font-family:ui-monospace,Consolas,monospace;font-size:.85rem;white-space:pre;tab-size:2'});const st=h('div',{class:'out'});
 const upd=()=>{const v=ta.value;st.textContent=`${v.split('\n').length} lines, ${v.length} characters`;if(/\.json$/i.test(f.name)){try{JSON.parse(v);st.textContent+=' | valid JSON'}catch(e){st.textContent+=' | invalid JSON: '+e.message}}};
 ta.oninput=upd;ta.onkeydown=e=>{if(e.key=='Tab'){e.preventDefault();const s=ta.selectionStart;ta.setRangeText('  ',s,ta.selectionEnd,'end');upd()}};
 f.text().then(t=>{ta.value=t;upd()});
 const fi=h('input',{placeholder:'find',style:'width:120px'}),re=h('input',{placeholder:'replace with',style:'width:120px'});
 const row=h('div',{class:'row'},fi,re,h('button',{class:'sec',onclick:()=>{if(!fi.value)return;const n=ta.value.split(fi.value).length-1;ta.value=ta.value.split(fi.value).join(re.value);st.textContent=n+' replaced';}},'Replace all'),
  /\.json$/i.test(f.name)?h('button',{class:'sec',onclick:()=>{try{ta.value=JSON.stringify(JSON.parse(ta.value),null,2);upd()}catch(e){st.textContent='Invalid JSON: '+e.message}}},'Format JSON'):'',
  h('button',{class:'sec',onclick:()=>{ta.value=ta.value.replace(/[ \t]+$/gm,'');upd()}},'Trim line ends'),
  h('button',{onclick:()=>{const a=dlb(new Blob([ta.value],{type:'text/plain'}),f.name);box.append(h('div',{},a));a.click()}},'Save edited file'));
 box.append(row,ta,st);return ()=>ta.value}
async function gridEditor(f,box){await loadScript('lib/xlsx.full.min.js');const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});let sheets={};wb.SheetNames.forEach(n=>sheets[n]=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:''}));
 let cur=wb.SheetNames[0];const tw=h('div',{style:'overflow:auto;max-height:420px;border:1px solid var(--line,#ccc)'}),info=h('div',{class:'out'});const sel=h('select',{},...wb.SheetNames.map(n=>h('option',{value:n},I18N.t(n))));
 const sync=()=>{const t=tw.querySelector('table');if(!t)return;sheets[cur]=[...t.rows].map(r=>[...r.cells].slice(1).map(c=>c.textContent))};
 const draw=()=>{const rows=sheets[cur];const w=Math.max(1,...rows.map(r=>r.length));const t=h('table',{style:'border-collapse:collapse;font-size:.82rem'});
  rows.slice(0,5000).forEach((r,i)=>{const tr=h('tr',{},h('td',{style:'background:#8882;padding:2px 6px;user-select:none'},String(i+1)));for(let c=0;c<w;c++)tr.append(h('td',{contenteditable:'true',style:'border:1px solid #8884;padding:2px 6px;min-width:60px'},String(r[c]??'')));t.append(tr)});
  tw.innerHTML='';tw.append(t);info.textContent=`${rows.length} rows x ${w} columns`+(rows.length>5000?' (only the first 5000 rows are shown and saved)':'')};
 sel.onchange=()=>{sync();cur=sel.value;draw()};
 const sel1=()=>{const s=getSelection().anchorNode;const td=s&&(s.nodeType==3?s.parentNode:s).closest('td');return td};
 const btn=(l,fn)=>h('button',{class:'sec',onclick:()=>{sync();fn();draw()}},l);
 const save=(type)=>{sync();const w=XLSX.utils.book_new();Object.keys(sheets).forEach(n=>XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(sheets[n].map(r=>r.map(v=>/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v)?Number(v):v))),n.slice(0,31)));
  let b,nm;if(type=='csv'){b=new Blob(['\ufeff'+XLSX.utils.sheet_to_csv(w.Sheets[w.SheetNames[Math.max(0,w.SheetNames.indexOf(cur))]])],{type:'text/csv'});nm=base(f.name)+'-edited.csv'}else{b=new Blob([XLSX.write(w,{bookType:'xlsx',type:'array'})]);nm=base(f.name)+'-edited.xlsx'}
  const a=dlb(b,nm);box.append(h('div',{},a));a.click()};
 box.append(h('div',{class:'row'},wb.SheetNames.length>1?sel:'',btn('Add row',()=>{const w=Math.max(1,...sheets[cur].map(r=>r.length));sheets[cur].push(Array(w).fill(''))}),btn('Add column',()=>{sheets[cur].forEach(r=>r.push(''))}),
  btn('Delete clicked row',()=>{const td=sel1();if(td){const i=td.parentNode.rowIndex;if(i>=0)sheets[cur].splice(i,1)}}),btn('Delete clicked column',()=>{const td=sel1();if(td){const c=td.cellIndex-1;sheets[cur].forEach(r=>r.splice(c,1))}}),
  btn('Sort by clicked column (A-Z)',()=>{const td=sel1();if(!td)return;const c=td.cellIndex-1,hd=sheets[cur].shift();sheets[cur].sort((a,b)=>String(a[c]??'').localeCompare(String(b[c]??''),undefined,{numeric:true}));sheets[cur].unshift(hd)})),
  tw,info,h('div',{class:'row'},h('button',{onclick:()=>save('xlsx')},'Save as .xlsx'),h('button',{class:'sec',onclick:()=>save('csv')},'Save sheet as .csv')));draw();return null}
async function zipEditor(f,box){await ensureCore();const z=await JSZip.loadAsync(await f.arrayBuffer());const list=h('div',{style:'max-height:360px;overflow:auto'}),info=h('div',{class:'out'});
 const add=h('input',{type:'file',multiple:true});
 const draw=()=>{list.innerHTML='';const ns=Object.keys(z.files).filter(n=>!z.files[n].dir).sort();info.textContent=ns.length+' file(s)';
  ns.forEach(n=>{const e=z.files[n];list.append(h('div',{class:'row',style:'padding:2px 0'},h('span',{style:'flex:1;word-break:break-all'},n+' ('+((e._data&&e._data.uncompressedSize)||0)+' B)'),
   h('button',{class:'sec',onclick:async()=>{const nn=prompt('New path for this entry',n);if(nn&&nn!==n&&!z.files[nn]){z.file(nn,await z.file(n).async('uint8array'));z.remove(n);draw()}}},'Rename'),
   h('button',{class:'sec',onclick:()=>{z.remove(n);draw()}},'Remove'),
   h('button',{class:'sec',onclick:async()=>{const a=dlb(await z.file(n).async('blob'),n.split('/').pop());list.append(a);a.click();a.remove()}},'Extract')))})};
 add.onchange=async()=>{for(const x of add.files)z.file(x.name,await x.arrayBuffer());add.value='';draw()};
 box.append(info,list,h('div',{class:'row'},h('label',{},'Add files'),add,h('button',{onclick:async()=>{const b=await z.generateAsync({type:'blob',compression:'DEFLATE',mimeType:f.type||'application/zip'},m=>info.textContent='Packing '+Math.round(m.percent)+'%');const a=dlb(b,base(f.name)+'-edited'+(f.name.match(/\.[^.]+$/)||['.zip'])[0]);box.append(h('div',{},a));a.click();draw()}},'Save edited archive')));draw();return null}
LK.file('Files','Open and Edit','Open a file and edit its content right here: text and code (find/replace, JSON format), CSV and Excel (editable grid), ZIP and Office archives (browse, add, rename, remove entries). Other types are routed to the matching tool.',{kinds:['ext:txt','ext:json','ext:csv','ext:xlsx','ext:zip','ext:md','ext:xml','ext:yaml','ext:html','ext:css','ext:js'],accept:'*/*',btn:'Open',also:['Developer','Data','Utilities'],kw:'edit editor open modify text code json csv excel xlsx zip archive spreadsheet grid content',
 help:'Pick any file. Text/code, CSV/Excel and ZIP-based files open in an editor. PDFs, Word, images and audio/video have their own tools: use PDF Annotate, PDF Sign, PDF Organizer, DOCX Find and Replace, the image editors and the audio/video trimmers. Honest limit: this is a basic editor (no syntax colours, no Word-style rich text editing).',
 run:async(fs,o,out)=>{const f=fs[0];out.clear();const box=out.el;const n=f.name;
  if(SHEET.test(n))return gridEditor(f,box);
  if(TEXT.test(n)||(f.type||'').startsWith('text/'))return textEditor(f,box);
  if(ZIP.test(n))return zipEditor(f,box);
  const m=[[/\.pdf$/i,'PDF: use PDF Annotate, PDF Sign, PDF Organizer, PDF Redact, PDF Rotate.'],[/\.docx$/i,'Word: use DOCX Find and Replace, Split DOCX, Merge DOCX, DOCX Metadata (full rich-text editing is not available in the browser tools).'],[/\.(png|jpe?g|webp|gif|bmp|avif)$/i,'Image: use the Images tools (crop, rotate, filters, text, draw).'],[/\.(mp3|wav|ogg|m4a|flac|mp4|webm|mov|mkv)$/i,'Audio/video: use the Audio and Video trimmer, joiner and volume tools.']].find(x=>x[0].test(n));
  throw Error(m?m[1]:'No editor for this file type. Text, CSV/Excel and ZIP-based files can be edited.')}});
})();
