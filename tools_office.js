// ===== Office conversions (DOCX/PDF) - run fully in the browser =====
(function(){
const nameBase=n=>n.replace(/\.[^.]+$/,'');
const note=(...c)=>{const d=h('div',{class:'out',style:'font-size:.86rem;line-height:1.5'});c.forEach(x=>d.append(x));return d};
const li=(t)=>h('li',{},t);
LK.file('PDF','PDF to Word','Turn a PDF into an editable .docx with headings, lists, tables and images. Scanned pages are read with OCR. Runs fully in your browser.',{
 kinds:['pdf'],accept:'.pdf,application/pdf',kw:'pdf to docx word convert doc editable ocr scanned',also:['Files'],
 opts:[{k:'ocr',l:'Scanned pages (no text layer)',t:'sel',o:[['auto','Read with OCR automatically'],['always','OCR every page'],['never','Skip them']],v:'auto'},{k:'lang',l:'OCR language',t:'sel',o:[['eng','English'],['fra','French']],v:'eng'},{k:'hf',l:'Remove repeated headers, footers and page numbers',t:'chk',v:true},{k:'pb',l:'Keep original page breaks',t:'chk',v:false}],
 help:'Rebuilds the document from the text positions in the PDF: paragraphs, headings, bullet and numbered lists, simple tables and pictures. It is not a pixel copy, so expect to tidy complex layouts.',
 run:async(fs,o,out)=>{await ensureCore();await loadScript('lib/office/pdf2docx.js');
  out.clear();out.progress(0,'Starting');
  const r=await LKPdf2Docx.convert(fs[0],{ocr:o.ocr,lang:o.lang,stripHF:o.hf,keepBreaks:o.pb},(p,l)=>out.progress(p,l));
  out.progressDone();out.clear();out.add(r.blob,nameBase(fs[0].name)+'.docx');
  const s=r.stats;
  const ul=h('ul',{style:'margin:6px 0 0 18px'});
  ul.append(li(`${s.pages} page${s.pages>1?'s':''} read: ${s.paragraphs} paragraphs, ${s.headings} headings, ${s.listItems} list items, ${s.tables} table${s.tables==1?'':'s'}, ${s.images} image${s.images==1?'':'s'}.`));
  if(s.ocrPages)ul.append(li(`${s.ocrPages} scanned page${s.ocrPages>1?'s':''} read with OCR (text only: tables and pictures inside a scan are not rebuilt, and accuracy depends on the scan, so check names and numbers).`));
  if(s.columnPages)ul.append(li(`${s.columnPages} page${s.columnPages>1?'s have':' has'} two columns; text was read column by column.`));
  if(s.blankPages)ul.append(li(`${s.blankPages} blank page${s.blankPages>1?'s':''} skipped.`));
  if(s.skippedPages.length)ul.append(li('Skipped: '+s.skippedPages.join(', ')));
  out.el.append(note(h('b',{},'What was rebuilt'),ul,h('div',{style:'margin-top:8px'},h('b',{},'Limits: '),'text colours, underlines, shapes, charts and drawings are not carried over; text boxes and side-by-side image layouts become normal paragraphs; fonts are matched to common Word fonts; table borders are drawn as thin grey lines. Your file was not uploaded anywhere.')))}});

LK.file('PDF','Word to PDF','Convert a .docx to PDF with headings, lists, tables, images and links. Runs fully in your browser (standard fonts, Latin alphabets).',{
 kinds:['office','ext:docx'],accept:'.docx',kw:'docx to pdf word document convert doc',also:['Files'],
 opts:[],
 help:'Draws the Word document page by page in your browser. Layout is close but not identical to Word: it uses the built-in PDF fonts (Helvetica, Times, Courier). Accented Latin letters work; other alphabets are replaced by "?" (a print-ready version is offered for those).',
 run:async(fs,o,out)=>{await ensureCore();await loadScript('lib/office/docx.js');
  if(!/\.docx$/i.test(fs[0].name))throw Error('Choose a .docx file. Old .doc files: open them in Word or LibreOffice and save as .docx first.');
  out.clear();out.progress(0,'Starting');
  const r=await LKDocx.docxToPdf(fs[0],{},(p,l)=>out.progress(p,l));
  out.progressDone();out.clear();out.add(r.blob,nameBase(fs[0].name)+'.pdf');
  const s=r.stats,ul=h('ul',{style:'margin:6px 0 0 18px'});
  ul.append(li(`${r.pages} page${r.pages>1?'s':''}: ${s.paras} paragraphs, ${s.tables} table${s.tables==1?'':'s'}, ${s.images} image${s.images==1?'':'s'}${s.imagesSkipped?` (${s.imagesSkipped} unsupported image${s.imagesSkipped>1?'s':''} left out)`:''}.`));
  const extra=[];
  if(r.lost){ul.append(li(`${r.lost} character${r.lost>1?'s':''} outside the PDF standard fonts (${r.lostChars.join(' ')}) became "?".`));
   extra.push(h('button',{class:'sec',onclick:async()=>{const html=await LKDocx.docxToHtml(fs[0]);const u=URL.createObjectURL(new Blob([html],{type:'text/html'}));window.open(u,'_blank')}},'Open print-ready version (all alphabets)'),h('span',{style:'font-size:.8rem;color:var(--mut);margin-left:8px'},'then press Print and choose "Save as PDF"'))}
  out.el.append(note(h('b',{},'What was drawn'),ul,h('div',{style:'margin-top:8px'},h('b',{},'Limits: '),'headers, footers, footnotes, text boxes, floating images, columns and equations are not reproduced exactly; fonts are replaced by Helvetica, Times or Courier; fields (page numbers, table of contents) show their last saved text. Your file was not uploaded anywhere.'),...extra))}});
})();
