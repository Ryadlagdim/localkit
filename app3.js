// ===== LocalKit framework: registry, directory UI, generic panels =====
const LK=window.LK={list:[],tests:[],cats:['Images','PDF','Data','Developer','Text','Design','Files','Utilities','Business','Social','Security','Media']};
const COL={Images:'#e8590c',PDF:'#e03131',Data:'#2f9e44',Developer:'#1971c2',Text:'#0d9488',Design:'#d6336c',Files:'#0c8599',Utilities:'#f08c00',Business:'#3b5bdb',Social:'#1c7ed6',Security:'#c92a2a',Media:'#099268'};
LK.add=(cat,n,d,build,extra={})=>{LK.list.push({cat,n,d,build,...extra})};
window.__lkform=form;function form(opts=[]){const els={};const wrap=h('div',{class:'row'});
 for(const o of opts){let i;
  if(o.t=='sel'){i=h('select',{},...o.o.map(x=>h('option',{value:Array.isArray(x)?x[0]:x},Array.isArray(x)?x[1]:x)));if(o.v!=null)i.value=o.v}
  else if(o.t=='chk'){i=h('input',{type:'checkbox'});i.checked=!!o.v}
  else if(o.t=='area'){i=h('textarea',{style:'min-height:60px'});i.value=o.v??''}
  else{i=h('input',{type:({num:'number',color:'color',date:'date',time:'time',dt:'datetime-local',pw:'password'})[o.t]||'text'});if(o.step)i.step=o.step;i.value=o.v??'';if(o.w)i.style.width=o.w;else if(o.t=='num')i.style.width='110px'}
  els[o.k]=i;wrap.append(h('label',{},o.l),i)}
 return{el:wrap,get:()=>Object.fromEntries(Object.entries(els).map(([k,i])=>[k,i.type=='checkbox'?i.checked:(i.type=='number'?parseFloat(i.value):i.value)])),set:(k,v)=>{els[k].value=v}}}
function outBox(){const el=h('div',{class:'out'});
 const o={el,clear(){el.innerHTML=''},msg(t){el.classList.toggle('err',/^Error:/.test(t));el.textContent=t},
 text(t){el.classList.remove('err');el.innerHTML='';const ta=h('textarea',{readonly:''});ta.value=t;el.append(ta,h('div',{class:'row'},h('button',{class:'sec',onclick:()=>navigator.clipboard&&navigator.clipboard.writeText(ta.value)},'Copy'),dl(new Blob([t],{type:'text/plain'}),'result.txt')))},
 html(node){el.innerHTML='';el.append(node)},
 add(blob,name){const d=h('div',{style:'margin:6px 0'});d.append(dl(blob,name),' ('+fmt(blob.size)+')');const t=blob.type||'';const u=URL.createObjectURL(blob);
  if(t.startsWith('image/'))d.append(h('br'),h('img',{class:'prev',src:u}));else if(t.startsWith('video/'))d.append(h('br'),h('video',{controls:'',src:u,style:'max-width:100%;max-height:240px'}));else if(t.startsWith('audio/'))d.append(h('br'),h('audio',{controls:'',src:u}));el.append(d)},
 progress(pct,label){let bar=el.querySelector('.pbar');if(!bar){bar=h('div',{class:'pbar'},h('div',{class:'pfill'}),h('span',{class:'plab'}));el.append(bar)}bar.classList.remove('indet');bar.querySelector('.pfill').style.width=Math.round(pct*100)+'%';bar.querySelector('.plab').textContent=label||Math.round(pct*100)+'%'},
 progressStart(label){let bar=el.querySelector('.pbar');if(!bar){bar=h('div',{class:'pbar'},h('div',{class:'pfill'}),h('span',{class:'plab'}));el.append(bar)}bar.classList.add('indet');bar.querySelector('.pfill').style.width='';bar.querySelector('.plab').textContent=label||'Working...'},
 progressDone(){const bar=el.querySelector('.pbar');if(bar)bar.remove()}};return o}
const lkRetry=(out,n,go)=>{const r=h('button',{class:'sec',style:'margin-left:8px',onclick:()=>{r.remove();go()}},'Retry');out.el.append(r)};
LK.panel=(cat,n,d,build,extra={})=>LK.add(cat,n,d,build,extra);
LK.file=(cat,n,d,o)=>LK.add(cat,n,d,(ctx)=>{const f=form(o.opts),out=outBox();let files=(ctx&&ctx.files)||[];if(!o.multi)files=files.slice(0,1);
 const inp=h('input',{type:'file',accept:o.accept||''});if(o.multi)inp.multiple=true;const info=h('div',{class:'out'});
 const show=()=>info.textContent=files.length?files.map(x=>x.name+' ('+fmt(x.size)+')').join(', '):(o.nofile?'(no file needed)':'No file chosen');
 inp.onchange=()=>{files=[...inp.files];show()};show();
 const b=h('button',{},o.btn||'Run');
 const go=async()=>{if(!files.length&&!o.nofile){out.msg('Choose a file first');return}b.disabled=true;b.classList.add('busy');out.msg('');out.progressStart('Working...');await ensureCore();const t0=performance.now();
  try{await o.run(files,f.get(),out);window.AN&&AN.run(n,performance.now()-t0,true)}
  catch(e){out.msg('Error: '+e.message);window.AN&&AN.run(n,performance.now()-t0,false,e.name||'Error');lkRetry(out,n,go)}
  out.progressDone();b.disabled=false;b.classList.remove('busy')};
 b.onclick=go;
 return h('div',{},o.help?h('p',{class:'out'},o.help):'',o.nofile?'':inp,info,f.el,h('div',{class:'row'},b),out.el)},{kinds:o.kinds,fileTool:true,dropFiles:true,kw:o.kw,also:o.also,online:o.online,service:o.service,long:o.long,fo:o});
LK.text=(cat,n,d,fn,o={})=>{const mk=()=>({f:form(o.opts)});
 LK.tests.push([n,()=>fn(o.sample??'Hello World. Test 123, a@b.com https://x.io #tag @me',mk().f.get())]);
 LK.add(cat,n,d,()=>{const t=h('textarea',{placeholder:o.ph||'Paste or type here'});t.value=o.sample||'';const {f}=mk(),out=outBox();
  const go=()=>{try{const r=fn(t.value,f.get());out.text(typeof r=='string'?r:JSON.stringify(r,null,2))}catch(e){out.msg('Error: '+e.message)}};
  return h('div',{},t,f.el,h('div',{class:'row'},h('button',{onclick:go},o.btn||'Run')),out.el)})};
LK.text2=(cat,n,d,fn,o={})=>{LK.tests.push([n,()=>fn('a\nb\nc','a\nB\nc',form(o.opts).get())]);
 LK.add(cat,n,d,()=>{const a=h('textarea',{placeholder:o.pa||'Text A'}),b=h('textarea',{placeholder:o.pb||'Text B'}),f=form(o.opts),out=outBox();
  return h('div',{},a,h('div',{style:'height:8px'}),b,f.el,h('div',{class:'row'},h('button',{onclick:()=>{try{out.text(fn(a.value,b.value,f.get()))}catch(e){out.msg('Error: '+e.message)}}},'Run')),out.el)})};
LK.form=(cat,n,d,opts,fn)=>{LK.tests.push([n,()=>fn(form(opts).get())]);LK.add(cat,n,d,()=>{const f=form(opts),out=outBox();return h('div',{},f.el,h('div',{class:'row'},h('button',{onclick:async()=>{try{const r=await fn(f.get());out.text(typeof r=='string'?r:Object.entries(r).map(([k,v])=>k+': '+v).join('\n'))}catch(e){out.msg('Error: '+e.message)}}},'Calculate')),out.el)})};
LK.calc=(cat,n,d,fields,fn)=>{LK.tests.push([n,()=>fn(form(fields.map(x=>({t:'num',...x}))).get())]);
 LK.add(cat,n,d,()=>{const f=form(fields.map(x=>({t:'num',...x}))),out=outBox();const go=()=>{try{const r=fn(f.get());out.text(typeof r=='string'?r:Object.entries(r).map(([k,v])=>k+': '+v).join('\n'))}catch(e){out.msg('Error: '+e.message)}};
  return h('div',{},f.el,h('div',{class:'row'},h('button',{onclick:go},'Calculate')),out.el)})};
LK.unit=(cat,n,d,table,def)=>{const names=Object.keys(table);LK.add(cat,n,d,()=>{const v=h('input',{type:'number',value:1,style:'width:130px'}),a=h('select',{},...names.map(x=>h('option',{value:x},I18N.t(x)))),b=h('select',{},...names.map(x=>h('option',{value:x},I18N.t(x)))),out=outBox();a.value=def[0];b.value=def[1];
  const go=()=>{const x=parseFloat(v.value);const conv=table.__fn?table.__fn(x,a.value,b.value):x*table[a.value]/table[b.value];out.msg(`${x} ${a.value} = ${+conv.toPrecision(10)} ${b.value}`)};v.oninput=a.onchange=b.onchange=go;go();return h('div',{},h('div',{class:'row'},v,a,h('label',{},I18N.t('to')),b),out.el)})};
// ===== directory UI =====
const modal=$('#modal');
LK.open=async(t,ctx)=>{await ensureCore();window.AN&&AN.use(t.n,t.cat);$('#mt').textContent='';$('#mt').append(I18N.toolName(t.n),' ',t.online?h('span',{class:'obadge'},'uses an online service: '+(t.service||'')):'');$('#mb').innerHTML='';$('#mb').append(t.build(ctx||{}));modal.showModal()};
$('#mx').onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
// ---- hover / focus / long-press description popover
let lkPop=null,lkPopFor=null,lkLP=null;
function popEl(){if(!lkPop){lkPop=h('div',{class:'lkpop',role:'tooltip',id:'lkpop'});document.body.append(lkPop)}return lkPop}
function popText(t){const online=t.online,key=t.fileTool;
 const how=online?'Uses an online service ('+(t.service||'external')+'). This tool works outside the browser: what you enter is sent to that service, and only after you tick a consent box.':(key?'Runs in your browser. Your file never leaves your device.':'Runs in your browser. Nothing is uploaded.');
 return{title:t.n,desc:t.long||t.d,meta:t.cat+(t.also&&t.also.length?' · also in '+t.also.join(', '):''),how,online}}
function showPop(card,t){const p=popEl(),x=popText(t);p.innerHTML='';p.append(h('b',{},x.title),h('div',{class:'pd'},x.desc),h('div',{class:'pm'},x.meta),h('div',{class:'ph'+(x.online?' on':'')},x.how));
 p.classList.add('show');lkPopFor=card;card.setAttribute('aria-describedby','lkpop');
 const r=card.getBoundingClientRect(),pw=Math.min(300,innerWidth-16);p.style.width=pw+'px';
 let left=Math.min(Math.max(8,r.left+r.width/2-pw/2),innerWidth-pw-8),top=r.bottom+8;
 p.style.left=left+'px';p.style.top=top+'px';const ph=p.offsetHeight;if(top+ph>innerHeight-8&&r.top-ph-8>8)p.style.top=(r.top-ph-8)+'px'}
function hidePop(){if(lkPop)lkPop.classList.remove('show');if(lkPopFor){lkPopFor.removeAttribute('aria-describedby');lkPopFor=null}}
addEventListener('scroll',hidePop,true);addEventListener('keydown',e=>{if(e.key==='Escape')hidePop()});
document.addEventListener('touchstart',e=>{if(lkPop&&lkPop.classList.contains('show')&&!e.target.closest('.tool'))hidePop()},{passive:true});
function toolCard(t,ctx){const c=h('button',{class:'tool','data-tool':t.n,onclick:()=>{if(c._lp){c._lp=false;return}hidePop();LK.open(t,ctx)}},h('div',{class:'ico',style:'background:'+COL[t.cat]},I18N.toolName(t.n).replace(/[^A-Za-z\u00C0-\u017F]/g,'').slice(0,2)),h('div',{},h('b',{},t.n),h('span',{},t.d)));
 let hov=null;c.addEventListener('mouseenter',()=>{hov=setTimeout(()=>showPop(c,t),350)});c.addEventListener('mouseleave',()=>{clearTimeout(hov);hidePop()});
 c.addEventListener('focus',()=>showPop(c,t));c.addEventListener('blur',hidePop);
 // touch: long-press shows the description, a short tap still opens the tool
 c.addEventListener('touchstart',()=>{c._lp=false;lkLP=setTimeout(()=>{c._lp=true;showPop(c,t)},450)},{passive:true});
 const endT=()=>clearTimeout(lkLP);c.addEventListener('touchend',endT);c.addEventListener('touchmove',endT,{passive:true});c.addEventListener('touchcancel',endT);
 c.addEventListener('contextmenu',e=>{if(c._lp||e.pointerType==='touch'){e.preventDefault()}});
 return c}
let curCat='All';
function renderDir(){if(!LK.list.length)return;const q=$('#search').value.trim().toLowerCase(),g=$('#grid');g.innerHTML='';
 const list=LK.list.filter(t=>(curCat=='All'||t.cat==curCat||(t.also&&t.also.includes(curCat)))&&(!q||(t.n+' '+t.d+' '+t.cat+' '+(t.kw||'')).toLowerCase().includes(q)));
 list.forEach(t=>g.append(toolCard(t)));if(!list.length){g.append(h('div',{class:'empty'},'No tools match "'+q+'". Try another word, or browse the categories above.'));if(q&&window.AN)AN.searchNone()}
 $('#count').textContent=list.length+' of '+LK.list.length+' tools';
 const ch=$('#chips');ch.innerHTML='';for(const c of ['All',...LK.cats]){const n=c=='All'?LK.list.length:LK.list.filter(t=>t.cat==c||(t.also&&t.also.includes(c))).length;if(!n)continue;ch.append(h('button',{class:'chip'+(c==curCat?' on':''),onclick:()=>{curCat=c;renderDir()}},c+' '+n))}}
$('#search').oninput=()=>{curCat='All';if(!LK.list.length){ensureTools().then(renderDir)}renderDir();if($('#search').value)$('#dir').scrollIntoView({behavior:'smooth'})};
LK.init=()=>{renderDir()};
window.afterFiles=(files,kinds)=>{if(!LK.list.length){ensureTools().then(()=>window.afterFiles(files,kinds));return}$('#suggest').classList.toggle('hide',!files.length);
 const K=new Set(kinds),ext=files[0]?(files[0].name.split('.').pop()||'').toLowerCase():'';
 const m=LK.list.filter(t=>t.fileTool&&t.kinds&&t.kinds.some(k=>K.has(k)||k==='ext:'+ext));
 const old=$('#more');if(old)old.remove();
 if(m.length){const box=h('div',{id:'more'},h('h2',{},'More tools for this file ',h('small',{},m.length+' tools')),h('div',{class:'dgrid'},...m.map(t=>toolCard(t,{files}))));$('#suggest').append(box)}};
// theme
const th=localStorage.getItem('lk-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.t=th;
$('#theme').onclick=()=>{const n=document.documentElement.dataset.t=='dark'?'light':'dark';document.documentElement.dataset.t=n;localStorage.setItem('lk-theme',n)};
