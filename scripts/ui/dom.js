const $ = id => document.getElementById(id);
const els = {};

function cacheEls(){
  ['menu','btn-start','btn-cont','btn-clear-save','btn-tut','btn-map-menu',
   'savecard','sc-prog','sc-score-v','sc-ends','sc-cur',
   'ov-map','maplist','map-close','ov-tut','tut-body','tut-close',
   'brief','db-sel','dbview','term-run','sql','sqlhl','ln','btn-hint',
   'res-head','res-status','res-rows','res-body','hintbox','hint-lvl','hint-body','hint-close',
   'banner','ban-ttl','ban-msg','ban-next','toast','s-case','s-score','s-hints',
   'btn-map','btn-tutor','btn-lang','btn-theme','btn-mute','btn-fs','puzzle-panel',
   'brightness','mset-lang','mset-theme','mset-br','mset-br-v','mset-mute','mset-vol',
   'blocks-wrap','blocks-palette','blocks-zone','btn-back','btn-clear','btn-expert','editor',
   'vol-slider','vol-icon',
   'narrative','narr-body','narr-cta','narr-hint','btn-investigate',
   'nc-tag','nc-title','nc-cls','scene','workspace',
   'vn-stage','vn-scene','vn-sprites','vn-textbox','vn-name','vn-text','vn-click',
   'vn-choices','vn-history','btn-vn-auto','btn-vn-skip','btn-vn-log','btn-vn-menu','vn-hist-close',
   'vn-intro','intro-code','intro-title','intro-cls','vn-boot','boot-lines','vn-sweep','vn-particles',
   'cf-modal','cf-msg','cf-yes','cf-no'
  ].forEach(id=>{ els[id] = $(id) });
}

/* —— оверлеи —— */
function showOverlay(id){ const o=$(id); if(o) o.classList.add('show') }
function hideOverlay(id){ const o=$(id); if(o) o.classList.remove('show') }
function hideAllOverlays(){ document.querySelectorAll('.overlay').forEach(o=>o.classList.remove('show')) }

/* —— тост —— */
let toastTimer=null;
function toast(msg,type){
  const t=els.toast; t.textContent=msg; t.className=''; if(type)t.classList.add(type);
  // force reflow then show
  void t.offsetWidth; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('show'),2400);
}

/* —— HUD —— */
function renderHUD(){
  els['s-case'].textContent = State.done.length+'/'+MISSIONS.length;
  els['s-score'].textContent = State.score;
  const h = Object.values(State.hintsUsed).reduce((a,b)=>a+b,0);
  els['s-hints'].textContent = h;
}

/* —— подсветка SQL —— */
