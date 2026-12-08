// ===== PDF Editor: annotate (text, highlight, whiteout, draw, rect, image, signature) + page ops =====
(function(){
const base=n=>n.replace(/\.[^.]+$/,'');
const HEX=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c||'')||[0,'000000'];const v=m[1];return PDFLib.rgb(parseInt(v.slice(0,2),16)/255,parseInt(v.slice(2,4),16)/255,parseInt(v.slice(4,6),16)/255)};
LK.add('PDF','PDF Editor','Add text, highlights, whiteout, freehand drawing, rectangles, images and a drawn signature onto any page; rotate, delete and reorder pages; then save a new PDF. Runs fully in your browser. Honest limit: existing PDF text cannot be edited in place; cover it with the whiteout and type over it.',
 (ctx)=>{const box=h('div',{});const fi=h('input',{type:'file',accept:'.pdf'});box.append(fi);
 const start=f=>{fi.remove();peBuild(f,box)};
 fi.onchange=()=>fi.files[0]&&start(fi.files[0]);
 if(ctx.files&&ctx.files[0])start(ctx.files[0]);
 return box},
 {kinds:['pdf'],fileTool:true,dropFiles:true,kw:'pdf editor edit annotate text highlight whiteout sign signature draw rectangle image pages rotate delete reorder redact',also:['Files','Design']});
async function peBuild(f,box){
 await ensureCore();await loadPdfjs();
 const doc=await openJs(f);
 const st={doc,cur:0,scale:1.35,tool:'select',color:'#e03131',size:22,lw:3,sel:null,sig:null,pages:[],busy:false};
 for(let i=0;i<doc.numPages;i++)st.pages.push({idx:i,rot:0,del:false,ops:[]});
 // ----- layout -----
 const bar=h('div',{class:'row petools'});
 const tools=[['select','Select'],['text','Text'],['hl','Highlight'],['white','Whiteout'],['draw','Draw'],['rect','Rectangle'],['img','Image'],['sign','Signature']];
 const tbtns={};
 tools.forEach(([k,l])=>{const b=h('button',{class:'sec peb'+(k=='select'?' on':''),onclick:()=>{st.tool=k;st.sel=null;Object.values(tbtns).forEach(x=>x.classList.remove('on'));b.classList.add('on');redraw();
  if(k=='img')pickImage();if(k=='sign'&&!st.sig)signPad()}});tbtns[k]=b;bar.append(b,l=='Signature'?'':'');b.textContent=l;bar.append(' ')});
 const col=h('input',{type:'color',value:'#e03131',title:'Color',oninput:()=>st.color=col.value});
 const siz=h('input',{type:'number',value:22,style:'width:64px',title:'Text size',oninput:()=>st.size=Math.max(6,+siz.value||22)});
 const lwi=h('input',{type:'number',value:3,style:'width:54px',title:'Line width',oninput:()=>st.lw=Math.max(1,+lwi.value||3)});
 const undo=h('button',{class:'ghost',onclick:()=>{pg().ops.pop();st.sel=null;redraw()}},'Undo');
 const delB=h('button',{class:'ghost',onclick:()=>{if(st.sel){pg().ops.splice(pg().ops.indexOf(st.sel),1);st.sel=null;redraw()}}},'Delete selected');
 bar.append(h('label',{},'Color'),col,h('label',{},'Text'),siz,h('label',{},'Line'),lwi,undo,delB);
 const side=h('div',{class:'peside'});
 const stage=h('div',{class:'pestage'});
 const pc=h('canvas',{class:'pecv'}),oc=h('canvas',{class:'peov'});
 const wrap=h('div',{class:'pewrap'},pc,oc);
 stage.append(wrap);
 const main=h('div',{class:'pemain'},bar,h('div',{class:'pebody'},side,stage));
 const out=outBox();
 const saveB=h('button',{onclick:save},'Save edited PDF');
 box.append(main,h('div',{class:'row'},saveB),out.el);
 const pg=()=>st.pages[st.cur];
 const ox=()=>oc.getContext('2d');
 // ----- sidebar -----
 function drawSide(){side.innerHTML='';st.pages.forEach((p,i)=>{if(p.del)return;const t=h('div',{class:'pethumb'+(i==st.cur?' on':''),onclick:()=>{st.cur=i;render()}});
  const c=h('canvas',{class:'petc'});t.append(c,h('div',{class:'penum'},'Page '+(i+1)));
  const ops=h('div',{class:'pethops'},
   h('span',{title:'Move up',onclick:e=>{e.stopPropagation();if(i>0){[st.pages[i-1],st.pages[i]]=[st.pages[i],st.pages[i-1]];st.cur=i-1;drawSide()}}},'↑'),
   h('span',{title:'Move down',onclick:e=>{e.stopPropagation();if(i<st.pages.length-1){[st.pages[i+1],st.pages[i]]=[st.pages[i],st.pages[i+1]];st.cur=i+1;drawSide()}}},'↓'),
   h('span',{title:'Rotate 90°',onclick:e=>{e.stopPropagation();p.rot=(p.rot+90)%360;if(i==st.cur)render();drawSide()}},'⟳'),
   h('span',{title:'Delete page',onclick:e=>{e.stopPropagation();p.del=true;const kept=st.pages.filter(x=>!x.del);if(!kept.length){p.del=false;return}st.cur=Math.min(st.cur,kept.length-1);drawSide();render()}},'✕'));
  t.append(ops);side.append(t);
  doc.getPage(p.idx+1).then(pp=>{const v0=pp.getViewport({scale:1,rotation:(pp.rotate+p.rot)%360});const sc=92/v0.width;const v=pp.getViewport({scale:sc,rotation:(pp.rotate+p.rot)%360});c.width=v.width;c.height=v.height;pp.render({canvasContext:c.getContext('2d'),viewport:v})})})}
 // ----- page render -----
 async function render(){const p=pg();const page=await st.doc.getPage(p.idx+1);const rot=(page.rotate+p.rot+360)%360;
  const vp=page.getViewport({scale:st.scale,rotation:rot});
  pc.width=vp.width;pc.height=vp.height;oc.width=vp.width;oc.height=vp.height;
  wrap.style.width=vp.width+'px';wrap.style.height=vp.height+'px';
  await page.render({canvasContext:pc.getContext('2d'),viewport:vp}).promise;p.view={w:vp.width,h:vp.height,rot,pw:page.view[2]-page.view[0],ph:page.view[3]-page.view[1],x0:page.view[0],y0:page.view[1]};
  redraw()}
 // ----- overlay -----
 function drawOp(x,op,ghost){x.save();
  if(op.type=='text'){x.font=op.size+'px system-ui,sans-serif';x.fillStyle=op.color;x.textBaseline='alphabetic';x.fillText(op.text,op.x,op.y)}
  else if(op.type=='hl'){x.globalAlpha=.35;x.fillStyle=op.color;x.fillRect(op.x,op.y,op.w,op.h)}
  else if(op.type=='white'){x.fillStyle='#fff';x.fillRect(op.x,op.y,op.w,op.h)}
  else if(op.type=='rect'){x.strokeStyle=op.color;x.lineWidth=op.lw;x.strokeRect(op.x,op.y,op.w,op.h)}
  else if(op.type=='draw'){x.strokeStyle=op.color;x.lineWidth=op.lw;x.lineCap='round';x.lineJoin='round';x.beginPath();op.pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()}
  else if(op.type=='img'&&op.img){x.drawImage(op.img,op.x,op.y,op.w,op.h)}
  x.restore();
  if(st.sel===op&&!ghost){x.save();x.setLineDash([4,3]);x.strokeStyle='#1971c2';x.lineWidth=1;const b=bbox(op);x.strokeRect(b[0]-3,b[1]-3,b[2]-b[0]+6,b[3]-b[1]+6);x.restore()}}
 function bbox(op){if(op.type=='text'){const x=ox();x.font=op.size+'px system-ui';const w=x.measureText(op.text).width;return[op.x,op.y-op.size,op.x+w,op.y+op.size*.3]}
  if(op.type=='draw'){const xs=op.pts.map(p=>p[0]),ys=op.pts.map(p=>p[1]);return[Math.min(...xs)-op.lw,Math.min(...ys)-op.lw,Math.max(...xs)+op.lw,Math.max(...ys)+op.lw]}
  return[Math.min(op.x,op.x+op.w),Math.min(op.y,op.y+op.h),Math.max(op.x,op.x+op.w),Math.max(op.y,op.y+op.h)]}
 function redraw(){const x=ox();x.clearRect(0,0,oc.width,oc.height);pg().ops.forEach(op=>drawOp(x,op))}
 // ----- pointer interactions -----
 const pos=e=>{const r=oc.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 let drag=null;
 oc.addEventListener('pointerdown',e=>{e.preventDefault();oc.setPointerCapture(e.pointerId);const[x,y]=pos(e);const p=pg();
  if(st.tool=='select'){const ops=[...p.ops].reverse();st.sel=ops.find(op=>{const b=bbox(op);return x>=b[0]-4&&x<=b[2]+4&&y>=b[1]-4&&y<=b[3]+4})||null;
   if(st.sel)drag={op:st.sel,dx:x,dy:y,moved:false};redraw();return}
  if(st.tool=='text'){textInput(x,y);return}
  if(st.tool=='img'){if(!st.img){pickImage();return}const im=st.img;const w0=Math.min(240,im.width),h0=w0*im.height/im.width;p.ops.push({type:'img',x:x-w0/2,y:y-h0/2,w:w0,h:h0,img:im,bytes:st.imgBytes,mime:st.imgMime});redraw();return}
  if(st.tool=='sign'){if(!st.sig){signPad();return}const w0=150,h0=w0*st.sig.height/st.sig.width;p.ops.push({type:'img',x:x-w0/2,y:y-h0/2,w:w0,h:h0,img:st.sig,bytes:st.sigBytes,mime:'image/png'});redraw();return}
  if(st.tool=='draw'){drag={type:'draw',op:{type:'draw',pts:[[x,y]],color:st.color,lw:st.lw}};p.ops.push(drag.op);return}
  drag={type:st.tool,x0:x,y0:y,op:null}});
 oc.addEventListener('pointermove',e=>{if(!drag)return;const[x,y]=pos(e);const p=pg();
  if(drag.op&&st.tool=='select'){const dx=x-drag.dx,dy=y-drag.dy;const op=drag.op;drag.moved=true;
   if(op.type=='draw')op.pts=op.pts.map(pt=>[pt[0]+dx,pt[1]+dy]);else{op.x+=dx;op.y+=dy}
   drag.dx=x;drag.dy=y;redraw();return}
  if(drag.type=='draw'){drag.op.pts.push([x,y]);redraw();return}
  if(drag.type){const op={type:drag.type=='hl'?'hl':drag.type=='white'?'white':'rect',x:Math.min(drag.x0,x),y:Math.min(drag.y0,y),w:Math.abs(x-drag.x0),h:Math.abs(y-drag.y0),color:st.color,lw:st.lw};
   if(drag.op){const i=p.ops.indexOf(drag.op);if(i>=0)p.ops.splice(i,1)}
   drag.op=op;p.ops.push(op);redraw()}});
 oc.addEventListener('pointerup',()=>{if(drag&&drag.type=='draw'&&drag.op.pts.length<3){const p=pg();const i=p.ops.indexOf(drag.op);if(i>=0)p.ops.splice(i,1)}
  drag=null;redraw()});
 function textInput(x,y){const inp=h('input',{class:'petext',style:`left:${x}px;top:${y}px;font-size:${st.size}px;color:${st.color}`});
  inp.placeholder='Type here, Enter to place';wrap.append(inp);inp.focus();
  let done=false;const commit=()=>{if(done)return;done=true;const t=inp.value.trim();inp.remove();if(t)pg().ops.push({type:'text',x,y,text:t,size:st.size,color:st.color});redraw()};
  inp.addEventListener('keydown',e=>{if(e.key=='Enter')commit();if(e.key=='Escape'){inp.remove()}});inp.addEventListener('blur',commit)}
 function pickImage(){const inp=h('input',{type:'file',accept:'image/*'});inp.onchange=async()=>{const f=inp.files[0];if(!f)return;st.imgBytes=new Uint8Array(await f.arrayBuffer());st.imgMime=f.type.includes('png')?'image/png':'image/jpeg';
  const im=new Image();im.onload=()=>{st.img=im};im.src=URL.createObjectURL(f)};inp.click()}
 function signPad(){const ov=h('div',{class:'pesignov'});const c=h('canvas',{width:360,height:150});const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,360,150);x.strokeStyle='#1b1f33';x.lineWidth=2.5;x.lineCap='round';
  let d=false;x.beginPath();
  const P=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*360/r.width,(e.clientY-r.top)*150/r.height]};
  c.addEventListener('pointerdown',e=>{d=true;c.setPointerCapture(e.pointerId);const[a,b]=P(e);x.beginPath();x.moveTo(a,b)});
  c.addEventListener('pointermove',e=>{if(!d)return;const[a,b]=P(e);x.lineTo(a,b);x.stroke()});
  c.addEventListener('pointerup',()=>d=false);
  ov.append(h('b',{},'Draw your signature'),c,h('div',{class:'row'},
   h('button',{class:'sec',onclick:()=>{x.fillStyle='#fff';x.fillRect(0,0,360,150)}},'Clear'),
   h('button',{onclick:()=>{c.toBlob(bl=>{bl.arrayBuffer().then(ab=>{st.sigBytes=new Uint8Array(ab);const im=new Image();im.onload=()=>{st.sig=im};im.src=URL.createObjectURL(bl);ov.remove()})},'image/png')}},'Use this signature'),
   h('button',{class:'ghost',onclick:()=>ov.remove()},'Cancel')));
  box.append(ov)}
 // ----- save: transform view coords to unrotated PDF user space -----
 function xform(v,px,py){const s=st.scale,vx=px/s,vy=py/s,w0=v.pw,h0=v.ph;let X,Y;
  if(v.rot==0){X=vx;Y=h0-vy}else if(v.rot==90){X=vy;Y=h0-vx}else if(v.rot==180){X=w0-vx;Y=h0-vy}else{X=w0-vy;Y=vx}
  return[X+v.x0,Y+v.y0]}
 async function save(){out.progressStart('Saving');try{
  const src=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{ignoreEncryption:true});
  const d=await PDFLib.PDFDocument.create();const font=await d.embedFont(PDFLib.StandardFonts.Helvetica);
  const keep=st.pages.filter(p=>!p.del);
  const pages=await d.copyPages(src,keep.map(p=>p.idx));pages.forEach(lp=>d.addPage(lp));
  for(let i=0;i<pages.length;i++){const p=keep[i],lp=pages[i];const baseRot=src.getPage(p.idx).getRotation().angle;const rot=(baseRot+p.rot+360)%360;
   lp.setRotation(PDFLib.degrees(rot));
   const v={rot,pw:lp.getWidth(),ph:lp.getHeight(),x0:0,y0:0};
   if(rot==90||rot==270){const w=lp.getWidth(),hh=lp.getHeight();v.pw=rot%180?hh:w;v.ph=rot%180?w:hh}
   // pdf-lib getSize is rotation-aware; recover unrotated dims:
   const rotN=((rot%360)+360)%360;const uw=rotN%180?v.ph:v.pw,uh=rotN%180?v.pw:v.ph;v.pw=uw;v.ph=uh;
   for(const op of p.ops){
    if(op.type=='text'){const[X,Y]=xform(v,op.x,op.y);lp.drawText(op.text,{x:X,y:Y,size:op.size/st.scale,font,color:HEX(op.color)})}
    else if(op.type=='hl'||op.type=='white'){const[X1,Y1]=xform(v,op.x,op.y),[X2,Y2]=xform(v,op.x+op.w,op.y+op.h);
     lp.drawRectangle({x:Math.min(X1,X2),y:Math.min(Y1,Y2),width:Math.abs(X2-X1),height:Math.abs(Y2-Y1),color:op.type=='white'?PDFLib.rgb(1,1,1):HEX(op.color),opacity:op.type=='white'?1:.35})}
    else if(op.type=='rect'){const[X1,Y1]=xform(v,op.x,op.y),[X2,Y2]=xform(v,op.x+op.w,op.y+op.h);
     lp.drawRectangle({x:Math.min(X1,X2),y:Math.min(Y1,Y2),width:Math.abs(X2-X1),height:Math.abs(Y2-Y1),borderColor:HEX(op.color),borderWidth:Math.max(.5,op.lw/st.scale)})}
    else if(op.type=='draw'){for(let k=1;k<op.pts.length;k++){const[X1,Y1]=xform(v,op.pts[k-1][0],op.pts[k-1][1]),[X2,Y2]=xform(v,op.pts[k][0],op.pts[k][1]);
      lp.drawLine({start:{x:X1,y:Y1},end:{x:X2,y:Y2},thickness:Math.max(.5,op.lw/st.scale),color:HEX(op.color)})}}
    else if(op.type=='img'){const em=op.mime=='image/png'?await d.embedPng(op.bytes):await d.embedJpg(op.bytes);
     const[X1,Y1]=xform(v,op.x,op.y),[X2,Y2]=xform(v,op.x+op.w,op.y+op.h);
     lp.drawImage(em,{x:Math.min(X1,X2),y:Math.min(Y1,Y2),width:Math.abs(X2-X1),height:Math.abs(Y2-Y1)})}}}
  const b=new Blob([await d.save()],{type:'application/pdf'});out.progressDone();out.clear();out.add(b,base(f.name)+'-edited.pdf');
  out.el.append(h('div',{class:'out',style:'margin-top:6px;font-size:.86rem'},`${keep.length} of ${st.pages.length} pages kept, ${st.pages.reduce((a,p)=>a+p.ops.length,0)} annotation(s) embedded. Annotations become part of the page (flattened).`))}catch(e){out.progressDone();out.msg('Error: '+e.message)}}
 // fit the page to the stage width on narrow screens (touch phones)
 try{const p1=await doc.getPage(1);const bw=p1.getViewport({scale:1}).width;
  const avail=Math.min(stage.clientWidth||innerWidth,innerWidth)-40;
  if(avail>120&&bw*st.scale>avail)st.scale=Math.max(.35,avail/bw)}catch(e){}
 drawSide();render()}
})();
