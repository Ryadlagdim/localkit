// ===== Workspace tabs, favorites, recents, shortcuts (overrides app3 directory UI) =====
const lk4tabs=[],lk4MAX=12;
const lk4favs=()=>{try{return JSON.parse(localStorage.getItem('lk-favs')||'[]')}catch(e){return[]}};
const lk4recent=()=>{try{return JSON.parse(localStorage.getItem('lk-recent')||'[]')}catch(e){return[]}};
const lk4isFav=n=>lk4favs().includes(n);
function lk4toggleFav(n){let f=lk4favs();f=f.includes(n)?f.filter(x=>x!=n):[n,...f].slice(0,40);localStorage.setItem('lk-favs',JSON.stringify(f));renderDir()}
function lk4pushRecent(n){let r=lk4recent().filter(x=>x!=n);r.unshift(n);localStorage.setItem('lk-recent',JSON.stringify(r.slice(0,10)))}
function lk4strip(){return document.getElementById('wtabs')}
function lk4activate(w){lk4tabs.forEach(x=>x.tab.classList.toggle('on',x===w));try{w.tab.scrollIntoView({block:'nearest',inline:'nearest'})}catch(e){}const mb=document.getElementById('mb');mb.innerHTML='';mb.append(w.el);
 const mt=document.getElementById('mt');mt.textContent='';mt.append(I18N.toolName(w.t.n),' ',w.t.online?h('span',{class:'obadge'},'uses an online service: '+(w.t.service||'')):'');
 const mall=document.getElementById('mall');if(mall)mall.classList.toggle('hide',lk4tabs.length<2)}
function lk4closeTab(w){const i=lk4tabs.indexOf(w);if(i<0)return;lk4tabs.splice(i,1);w.tab.remove();w.el.remove();
 if(!lk4tabs.length){modal.close();return}lk4activate(lk4tabs[Math.min(i,lk4tabs.length-1)])}
function lk4closeAll(){while(lk4tabs.length)lk4closeTab(lk4tabs[lk4tabs.length-1])}
LK.open=async(t,ctx)=>{await ensureCore();window.AN&&AN.use(t.n,t.cat);
 const ex=lk4tabs.find(w=>w.t.n===t.n);if(ex)lk4closeTab(ex);
 const el=h('div',{class:'wpage'});el.append(t.build(ctx||{}));
 const w={t,el};
 w.tab=h('button',{class:'wtab',role:'tab',onclick:()=>lk4activate(w),title:I18N.toolName(t.n)},
  h('span',{class:'wti',style:'background:'+COL[t.cat]},I18N.toolName(t.n).replace(/[^A-Za-z\u00C0-\u017F]/g,'').slice(0,2)),
  h('span',{class:'wtn'},I18N.toolName(t.n)),
  h('span',{class:'wtx',title:'Close tab (Esc)',onclick:e=>{e.stopPropagation();lk4closeTab(w)}},'×'));
 lk4tabs.push(w);if(lk4tabs.length>lk4MAX)lk4closeTab(lk4tabs[0]);
 lk4strip().append(w.tab);lk4activate(w);if(!modal.open)modal.showModal();
 lk4pushRecent(t.n);renderDir();return w};
document.getElementById('mx').onclick=()=>{const w=lk4tabs.find(x=>x.tab.classList.contains('on'))||lk4tabs[lk4tabs.length-1];if(w)lk4closeTab(w);else modal.close()};
const lk4mall=document.getElementById('mall');if(lk4mall)lk4mall.onclick=lk4closeAll;
modal.addEventListener('click',e=>{if(e.target===modal){e.stopImmediatePropagation();const w=lk4tabs.find(x=>x.tab.classList.contains('on'));if(w)lk4closeTab(w);else modal.close()}},true);
modal.addEventListener('cancel',e=>{if(lk4tabs.length){e.preventDefault();const w=lk4tabs.find(x=>x.tab.classList.contains('on'))||lk4tabs[lk4tabs.length-1];if(w)lk4closeTab(w)}});
addEventListener('keydown',e=>{const a=document.activeElement,typing=a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
 if(e.key=='/'&&!typing&&!modal.open){e.preventDefault();document.getElementById('search').focus()}
 if((e.key=='k'||e.key=='K')&&(e.ctrlKey||e.metaKey)){e.preventDefault();document.getElementById('search').focus();document.getElementById('search').select()}});
// ---- tool card with favorite star (overrides app3)
const lk4wbr=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/_/g,'_<wbr>');
function toolCard(t,ctx){const c=h('button',{class:'tool','data-tool':t.n,onclick:()=>{if(c._lp){c._lp=false;return}hidePop();LK.open(t,ctx)}},h('div',{class:'ico',style:'background:'+COL[t.cat]},I18N.toolName(t.n).replace(/[^A-Za-z\u00C0-\u017F]/g,'').slice(0,2)),h('div',{},h('b',{html:lk4wbr(I18N.toolName(t.n))}),h('span',{html:lk4wbr(I18N.toolDesc(t.d))})));
 c.append(h('span',{class:'fav'+(lk4isFav(t.n)?' on':''),title:lk4isFav(t.n)?'Remove from favorites':'Add to favorites',onclick:e=>{e.stopPropagation();lk4toggleFav(t.n)}},'★'));
 let hov=null;c.addEventListener('mouseenter',()=>{hov=setTimeout(()=>showPop(c,t),350)});c.addEventListener('mouseleave',()=>{clearTimeout(hov);hidePop()});
 c.addEventListener('focus',()=>showPop(c,t));c.addEventListener('blur',hidePop);
 c.addEventListener('touchstart',()=>{c._lp=false;lkLP=setTimeout(()=>{c._lp=true;showPop(c,t)},450)},{passive:true});
 const endT=()=>clearTimeout(lkLP);c.addEventListener('touchend',endT);c.addEventListener('touchmove',endT,{passive:true});c.addEventListener('touchcancel',endT);
 c.addEventListener('contextmenu',e=>{if(c._lp||e.pointerType==='touch'){e.preventDefault()}});
 return c}
// ---- directory with favorites/recent chips and jump-back-in row (overrides app3)
function lk4recentRow(q){let row=document.getElementById('recentrow');if(!row){row=h('div',{id:'recentrow'});document.getElementById('chips').before(row)}
 row.innerHTML='';if(q||curCat!='All'){row.classList.add('hide');return}
 const r=lk4recent().map(n=>LK.list.find(t=>t.n===n)).filter(Boolean).slice(0,8);
 if(!r.length){row.classList.add('hide');return}
 row.classList.remove('hide');row.append(h('span',{class:'rlab'},'Jump back in:'),...r.map(t=>h('button',{class:'rchip',onclick:()=>{hidePop();LK.open(t)}},t.n)))}
function renderDir(){if(!LK.list.length)return;const q=$('#search').value.trim().toLowerCase(),g=$('#grid');g.innerHTML='';
 const match=t=>I18N.haystack(t).includes(q);
 let list;
 if(curCat=='__fav'){const F=lk4favs();list=LK.list.filter(t=>F.includes(t.n)&&(!q||match(t)))}
 else if(curCat=='__recent'){const R=lk4recent();list=R.map(n=>LK.list.find(t=>t.n===n)).filter(Boolean).filter(t=>!q||match(t))}
 else list=LK.list.filter(t=>(curCat=='All'||t.cat==curCat||(t.also&&t.also.includes(curCat)))&&(!q||match(t)));
 list.forEach(t=>g.append(toolCard(t)));
 if(!list.length){if(curCat=='__fav')g.append(h('div',{class:'empty'},'No favorites yet. Star the tools you use most (the star on any tool card) and they will wait for you here.'));
  else if(curCat=='__recent')g.append(h('div',{class:'empty'},'Nothing here yet. Tools you open will show up in this list.'));
  else g.append(h('div',{class:'empty'},'No tools match "'+q+'". Try another word, or browse the categories above.'));
  if(q&&window.AN)AN.searchNone()}
 $('#count').textContent=list.length+' of '+LK.list.length+' tools';
 const ch=$('#chips');ch.innerHTML='';for(const c of ['All',...LK.cats]){const n=c=='All'?LK.list.length:LK.list.filter(t=>t.cat==c||(t.also&&t.also.includes(c))).length;if(!n)continue;ch.append(h('button',{class:'chip'+(c==curCat?' on':''),onclick:()=>{curCat=c;renderDir()}},c+' '+n))}
 ch.append(h('button',{class:'chip favc'+(curCat=='__fav'?' on':''),onclick:()=>{curCat='__fav';renderDir()}},'★ Favorites '+lk4favs().length));
 ch.append(h('button',{class:'chip'+(curCat=='__recent'?' on':''),onclick:()=>{curCat='__recent';renderDir()}},'Recent '+lk4recent().length));
 lk4recentRow(q)}
