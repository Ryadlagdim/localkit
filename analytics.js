// ===== LocalKit analytics: anonymous, local-only usage stats with opt-out =====
// What is collected: tool name, category, event type, duration, error TYPE (never the file, its name or contents),
// search terms only when they returned zero results, dropped-file TYPES (never names), and a coarse device profile
// (OS/browser family, language, timezone region, screen class, referrer domain, new vs returning).
// Where it goes: nowhere. It is stored in this browser's localStorage only and readable on the admin page.
// Cross-device statistics would need an external service; that is a separate, disclosed decision.
const AN=window.AN={
 key:'lk-analytics-v2',opt:'lk-analytics-off',notice:'lk-notice',
 off(){return localStorage.getItem(this.opt)=='1'},
 setOff(v){localStorage.setItem(this.opt,v?'1':'0')},
 seen(){return localStorage.getItem(this.notice)=='1'},
 sid:(()=>{let s=sessionStorage.getItem('lk-sid');if(!s){s=Math.random().toString(36).slice(2,10);sessionStorage.setItem('lk-sid',s)}return s})(),
 profile(){const u=navigator.userAgent;
  const os=/Windows/.test(u)?'Windows':/Mac OS X/.test(u)?'macOS':/Android/.test(u)?'Android':/iPhone|iPad/.test(u)?'iOS':/Linux/.test(u)?'Linux':'other';
  const br=/Edg\//.test(u)?'Edge':/OPR\//.test(u)?'Opera':/Chrome\//.test(u)?'Chrome':/Firefox\//.test(u)?'Firefox':/Safari\//.test(u)?'Safari':'other';
  const scr=innerWidth<600?'phone':innerWidth<1024?'tablet':'desktop';
  const tz=(Intl.DateTimeFormat().resolvedOptions().timeZone||'').split('/')[0]||'?';
  let ref='';try{ref=document.referrer?new URL(document.referrer).hostname:''}catch(e){}
  const ret=localStorage.getItem('lk-ret')=='1';localStorage.setItem('lk-ret','1');
  return {os,br,lang:navigator.language||'?',tz,scr,ref,ret}},
 load(){try{return JSON.parse(localStorage.getItem(this.key))||{events:[]}}catch(e){return{events:[]}}},
 save(d){d.events=d.events.slice(-8000);if(!d.profile)d.profile=this.profile();try{localStorage.setItem(this.key,JSON.stringify(d))}catch(e){}},
 ev(type,data){if(this.off()||!this.seen())return;const d=this.load();d.events.push({e:type,s:this.sid,ts:Date.now(),...data});this.save(d)},
 okTool(tool){return window.LK&&LK.list.some(t=>t.n==tool)},
 use(tool,cat){if(!this.okTool(tool))return;this.ev('use',{t:tool,c:cat})},
 run(tool,ms,ok,errType){if(!this.okTool(tool))return;this.ev('run',{t:tool,msb:ms<1000?'under 1s':ms<5000?'1-5s':ms<30000?'5-30s':'over 30s',ok:ok?1:0,err:errType||''})},
 drop(kind,name){const B={jpg:'image',jpeg:'image',png:'image',gif:'image',webp:'image',svg:'image',bmp:'image',ico:'image',tif:'image',tiff:'image',heic:'image',mp4:'video',webm:'video',mov:'video',avi:'video',mkv:'video',m4v:'video',mp3:'audio',wav:'audio',ogg:'audio',m4a:'audio',flac:'audio',aac:'audio',pdf:'document',doc:'document',docx:'document',ppt:'document',pptx:'document',odt:'document',xls:'data',xlsx:'data',csv:'data',json:'data',xml:'data',yaml:'data',yml:'data',sql:'data',txt:'text',md:'text',srt:'text',vtt:'text',log:'text',zip:'archive',rar:'archive','7z':'archive',tar:'archive',gz:'archive'};
  if(kind=='binary')this.ev('drop',{k:'unsupported:'+(B[(name.split('.').pop()||'?').toLowerCase()]||'other')});else this.ev('drop',{k:kind})},
 searchNone(){this.ev('search')},
 err(where,code){this.ev('err',{w:String(where).slice(0,40),code:String(code||'Error').slice(0,40)})},
 clear(){localStorage.removeItem(this.key)}
};
// ---- friendly global error handling
function lkToast(msg,retry){let t=$('#lktoast');if(!t){t=h('div',{id:'lktoast'});document.body.append(t)}
 t.innerHTML='';t.append(h('span',{},msg));
 if(retry)t.append(h('button',{class:'sec',onclick:()=>{t.classList.remove('show');retry()}},'Retry'));
 t.append(h('button',{class:'ghost',onclick:()=>t.classList.remove('show')},'Dismiss'));
 t.classList.add('show');clearTimeout(t._h);if(!retry)t._h=setTimeout(()=>t.classList.remove('show'),6000)}
window.addEventListener('error',e=>{AN.err('global',(e.error&&e.error.name)||'Error');lkToast('Something went wrong'+(e.message?': '+e.message:''))});
window.addEventListener('unhandledrejection',e=>{AN.err('promise',(e.reason&&e.reason.name)||'Error');lkToast('A background task failed: '+((e.reason&&e.reason.message)||e.reason))});

// ---- privacy notice: collection starts only after this has been shown, and it carries the opt-out
window.addEventListener('load',()=>{if(localStorage.getItem('lk-notice'))return;
 const b=h('div',{id:'lknotice'});
 b.append(h('span',{},'LocalKit counts anonymous usage stats (tool names and broad types only - never files, names or contents). They stay in this browser. '),
  h('button',{class:'sec',onclick:()=>{AN.setOff(true);localStorage.setItem('lk-notice','1');b.remove()}},'Turn off'),
  h('button',{class:'pri',onclick:()=>{localStorage.setItem('lk-notice','1');b.remove()}},'OK'));
 document.body.append(b)});
