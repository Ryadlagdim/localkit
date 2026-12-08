// ===== LocalKit: tools that use free online services (marked + consent per use) =====
const consent=svc=>{const c=h('input',{type:'checkbox'});
 return {el:h('label',{class:'oconsent'},c,' I understand this action is sent to '+svc+', an online service. Data leaves this device for this action only.'),ok:()=>c.checked}};
const onote=t=>h('p',{class:'onote'},t);
LK.online=(cat,n,d,service,build,extra={})=>LK.add(cat,n,d,build,{...extra,online:true,service});
// ---- HTTP client via free public CORS proxy
LK.online('Developer','HTTP Client','Send a real HTTP request through a free CORS proxy','api.cors.lol',()=>{
 const f=form([{k:'m',l:'Method',t:'sel',o:['GET','POST','PUT','PATCH','DELETE','HEAD']},{k:'u',l:'URL',t:'text',v:'https://api.github.com',w:'240px'},{k:'hd',l:'Headers (Name: value, one per line)',t:'area',v:'Accept: application/json'},{k:'bd',l:'Body',t:'area',v:''}]);
 const out=outBox(),cz=consent('api.cors.lol'),b=h('button',{},'Send request');
 b.onclick=async()=>{const o=f.get();
  if(!cz.ok()){out.msg('Tick the consent box first - this uses an online service.');return}
  out.msg('Sending via api.cors.lol ...');b.disabled=true;
  try{const hs={};o.hd.split('\n').forEach(l=>{const i=l.indexOf(':');if(i>0)hs[l.slice(0,i).trim()]=l.slice(i+1).trim()});
   const t0=Date.now();
   const r=await fetch('https://api.cors.lol/?url='+encodeURIComponent(o.u),{method:o.m,headers:hs,body:['GET','HEAD'].includes(o.m)?undefined:o.bd});
   const txt=await r.text(),rh=[...r.headers.entries()].map(([k,v])=>k+': '+v).join('\n');
   out.text(`HTTP ${r.status} ${r.statusText}  (${Date.now()-t0} ms)\n\n${rh}\n\n${txt.slice(0,20000)}`)}
  catch(e){out.msg('Error: '+e.message+'\nThe free proxy may be rate-limited or briefly down - wait a minute and retry.')}
  b.disabled=false};
 return h('div',{},onote('Browsers block most cross-site requests (CORS). This tool routes your request through the free public proxy api.cors.lol, which can see the URL and data. Never send passwords, tokens or personal data with it. It is rate-limited: heavy use may fail.'),
  f.el,cz.el,h('div',{class:'row'},b),out.el)});
// ---- LaTeX formula preview via codecogs image service
LK.online('Utilities','LaTeX Formula Preview','Render a formula as an image','latex.codecogs.com',()=>{
 const t=h('textarea');t.value='E = mc^2';
 const sz=h('select',{},...['150','200','300'].map(v=>h('option',{value:v},'dpi '+v)));
 const cz=consent('latex.codecogs.com'),out=outBox(),b=h('button',{},'Render formula');
 b.onclick=()=>{if(!cz.ok()){out.msg('Tick the consent box first - this uses an online service.');return}
  out.clear();const im=h('img',{class:'prev',style:'background:#fff;padding:10px'});
  im.onerror=()=>out.msg('Could not load the image - the service may be down or the formula invalid.');
  im.src='https://latex.codecogs.com/png.image?\\dpi{'+sz.value+'}\\bg{white}'+encodeURIComponent(t.value);
  out.el.append(im)};
 return h('div',{},onote('The formula text is sent to latex.codecogs.com, which returns a rendered image. A full LaTeX document compiler has no reliable free, keyless service, so it is not offered - honestly.'),t,h('div',{class:'row'},sz),cz.el,h('div',{class:'row'},b),out.el)});

// ---- Fetch a file from a direct link (no streaming-site downloading)
LK.online('Files','Fetch File from Direct Link','Download a file from a direct link (.pdf, .mp4, .zip, .jpg...) into LocalKit, then use any tool on it. Tries a direct download first; the optional proxy fallback works outside the browser.','api.cors.lol (only if the direct download is blocked)',()=>{
 const u=h('input',{placeholder:'https://example.com/file.pdf',style:'width:100%'}),px=h('input',{type:'checkbox'}),out=outBox(),b=h('button',{},'Fetch file'),st=h('div',{class:'out'});
 const BLOCK=/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|vimeo\.com|dailymotion\.com|tiktok\.com|instagram\.com|facebook\.com|fb\.watch|twitter\.com|x\.com|twitch\.tv|netflix\.com|spotify\.com|soundcloud\.com)$/i;
 const kindOf=(n,t)=>{const e=(n.match(/\.([^.]+)$/)||[])[1]?.toLowerCase()||'';const k=new Set(['ext:'+e]);if((t||'').startsWith('image/'))k.add('image');if(/pdf/.test(t)||e=='pdf')k.add('pdf');if((t||'').startsWith('video/'))k.add('video');if((t||'').startsWith('audio/'))k.add('audio');if(['docx','xlsx','pptx'].includes(e))k.add('office');return k};
 const fmt2=n=>n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
 async function pull(url,viaProxy){const r=await fetch(viaProxy?'https://api.cors.lol/?url='+encodeURIComponent(url):url,{redirect:'follow'});if(!r.ok)throw Error('The server answered '+r.status+'.');const len=+r.headers.get('content-length')||0;const rd=r.body.getReader(),ch=[];let got=0;
  for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);got+=value.length;if(got>500*1048576)throw Error('Larger than 500 MB: stopped to protect your device memory.');out.progress(len?got/len:.5,fmt2(got)+(len?' / '+fmt2(len):''))}
  return{blob:new Blob(ch,{type:r.headers.get('content-type')||''}),type:(r.headers.get('content-type')||'').split(';')[0]}}
 b.onclick=async()=>{let url;try{url=new URL(u.value.trim())}catch(e){out.msg('Paste a full link starting with https://');return}
  if(!/^https?:$/.test(url.protocol)){out.msg('Only http(s) links work.');return}
  if(BLOCK.test(url.hostname)){out.msg('Streaming and social sites are not supported: their terms forbid downloading, and LocalKit only fetches plain file links you are allowed to download.');return}
  b.disabled=true;out.msg('');out.progressStart('Connecting...');let res,via='direct';
  try{try{res=await pull(url.href,false)}catch(e){if(!px.checked)if(!(e instanceof TypeError))throw e;throw Error('The download was blocked (the site probably does not allow downloads from other websites). Tick the proxy box below to retry through an online service.');via='proxy';out.progressStart('Retrying through proxy...');res=await pull(url.href,true)}
   if(res.type=='text/html'&&!/\.html?$/i.test(url.pathname))throw Error('The link returned a web page, not a file (the site may block automated downloads or need a login). Use a direct file link.');const name=decodeURIComponent((url.pathname.split('/').pop()||'download').slice(0,120))||'download';const file=new File([res.blob],name,{type:res.type});
   out.progressDone();out.clear();out.add(file,name);out.el.append(h('div',{class:'out'},`Fetched ${fmt2(file.size)} ${via=='proxy'?'through the proxy':'directly'}.`));
   const k=kindOf(name,res.type),ts=LK.list.filter(t=>t.fileTool&&t.kinds&&t.kinds.some(x=>k.has(x))&&!t.online).slice(0,8);
   if(ts.length)out.el.append(h('div',{class:'out'},'Open it in a tool: ',...ts.map(t=>h('button',{class:'sec',style:'margin:2px',onclick:()=>LK.open(t,{files:[file]})},t.n))));
  }catch(e){out.progressDone();out.msg('Error: '+e.message)}b.disabled=false};
 return h('div',{},onote('Direct file links only (a URL that ends in a file such as .pdf, .zip or .mp4). YouTube, TikTok and other streaming or social sites are blocked on purpose. The download starts straight from the file server; some servers refuse this from a web page. Only download files you have the right to use. Max 500 MB.'),
  u,h('label',{class:'oconsent'},px,' If the direct download is blocked, retry through the free proxy api.cors.lol. This works outside the browser: the proxy sees the link and the file passes through it.'),h('div',{class:'row'},b),st,out.el)},{fileTool:false,kw:'download url link fetch import mp4 pdf zip direct',also:['Utilities','Media','PDF']});
