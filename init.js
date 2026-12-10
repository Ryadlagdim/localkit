// Code-split boot: core libs and tool modules load after first paint, on demand.
window.ensureCore=(()=>{let p=null;return()=>p||(p=(async()=>{for(const s of ['lib/pdf-lib.min.js','lib/jszip.min.js','lib/qrcode.js','lib/jsQR.js'])await loadScript(s)})())})();
window.ensureTools=(()=>{let p=null;return()=>p||(p=(async()=>{for(const m of ['tools_text.js','tools_calc.js','tools_img.js','tools_pdf.js','tools_office.js','tools_pdf2.js','tools_office2.js','tools_pdfedit.js','tools_docdata.js','tools_edit.js','tools_compress.js','tools_batch.js','tools_media.js','tools_more.js','tools_online.js'])await loadScript(m)})())})();
I18N.init();
(async()=>{
 const g=document.querySelector('#grid');
 for(let i=0;i<12;i++)g.append(h('div',{class:'tool skel','aria-hidden':'true'}));
 const sp=document.querySelector('#splash');
 try{await ensureTools();LK.init();I18N.translate(document.body)}finally{if(sp){sp.classList.add('done');setTimeout(()=>sp.remove(),500)}}
})();
