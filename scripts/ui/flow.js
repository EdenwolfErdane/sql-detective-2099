function renderResult(res){
  if(res.error){
    els['res-status'].innerHTML='<span class="err">✗ ОШИБКА СИНТАКСИСА</span>';
    els['res-rows'].textContent='';
    els['res-body'].innerHTML='<div class="err-box"><span class="et">SQL Error</span>'+escHtml(res.error)+'</div>';
    return;
  }
  const rows=res.rows.length;
  els['res-status'].innerHTML='<span class="ok">✓ OK</span> // '+rows+' строк';
  els['res-rows'].textContent = rows+(rows===1?' row':' rows');
  if(rows===0){
    els['res-body'].innerHTML='<div class="db-empty">∅ запрос вернул 0 строк</div>';
    return;
  }
  let h='<table class="res"><thead><tr>';
  for(const c of res.cols) h+='<th>'+escHtml(c.name)+'</th>';
  h+='</tr></thead><tbody>';
  for(const r of res.rows){
    h+='<tr>';
    for(const c of res.cols){
      const v=r[c.name]; const cls=(typeof v==='number')?'num':'';
      h+='<td'+(cls?' class="'+cls+'"':'')+'>'+(v==null?'<i style="color:var(--ink-mute)">NULL</i>':escHtml(String(v)))+'</td>';
    }
    h+='</tr>';
  }
  h+='</tbody></table>';
  els['res-body'].innerHTML=h;
}

/* —— выполнение —— */
function onRun(){
  const sql=els.sql.value.trim();
  if(!sql){ toast('Введите SQL-запрос','warn'); return }
  Audio.resume(); Audio.run();
  const m=MISSIONS[State.caseIdx];
  let res;
  try{
    res = SQL.runQuery(sql, CORP);
  }catch(e){
    res={error:e.message};
  }
  renderResult(res);
  if(res.error){ Audio.err(); return }
  // валидация
  const v=m.validate(res);
  if(v&&v.ok){
    onCaseSolved(m);
  }else if(v){
    toast(v.msg,'warn');
    Audio.glitch();
  }
}

function onCaseSolved(m){
  // очки
  const hints=State.hintsUsed[State.caseIdx]||0;
  const pts=Math.max(0, m.points - hints*30);
  State.score+=pts;
  if(!State.done.includes(m.id)) State.done.push(m.id);
  save(); renderHUD();
  // кинематографический момент успеха
  showCaseFlash(m);
  Audio.win();
  // баннер — после flash, чтобы кинетика прочиталась
  setTimeout(()=>{
    els['ban-ttl'].textContent='ДЕЛО ЗАКРЫТО · +'+pts+' ОЧК.';
    els['ban-ttl'].style.color='var(--acc)';
    els['ban-msg'].innerHTML = '<b>'+escHtml(m.code+' · '+m.title)+'</b><br><br>'+
      m.successMsg+'<br><br><i style="color:var(--ink-dim)">'+escHtml(m.echo)+'</i>';
    if(m.finale){
      els['ban-next'].textContent='ВЫБРАТЬ КОНЦОВКУ ▶';
      els['ban-next'].dataset.act='ending';
    }else if(State.caseIdx>=MISSIONS.length-1){
      els['ban-next'].textContent='ФИНАЛ ▶';
      els['ban-next'].dataset.act='ending';
    }else{
      els['ban-next'].textContent='СЛЕДУЮЩЕЕ ДЕЛО ▶';
      els['ban-next'].dataset.act='next';
    }
    els.banner.classList.add('show');
  }, 1100);
}

/* —— кинетографический flash «ДЕЛО ЗАКРЫТО» —— */
function showCaseFlash(m){
  const f = document.getElementById('case-flash');
  if(!f) return;
  const code = document.getElementById('cf-code');
  if(code) code.textContent = (m.code||'')+' · '+(m.title||'');
  f.classList.remove('show');
  void f.offsetWidth;
  f.classList.add('show');
  Ghost.burst && Ghost.burst(500);
  clearTimeout(showCaseFlash._t);
  showCaseFlash._t = setTimeout(()=>f.classList.remove('show'), 2200);
}

function nextCase(){
  els.banner.classList.remove('show');
  if(State.caseIdx<MISSIONS.length-1){
    State.caseIdx++; State.dbSel=null; save();
    startCase(State.caseIdx);
  }else{
    showEndingChoice();
  }
}

/* —— выбор концовки —— */
function showEndingChoice(){
  hideAllOverlays();
  els.banner.classList.remove('show');
  const m=MISSIONS[State.caseIdx];
  // оверлей карты используем под выбор — нет, сделаем через modal-стиль в ov-map
  const html='<h1 style="color:var(--acc);font-family:var(--mono);font-size:24px;margin-bottom:6px">ВЫБОР ОПЕРАТОРА</h1>'+
    '<div class="sub">// финальная транзакция // решай сознательно</div>'+
    '<p style="font-size:14px;color:var(--ink);line-height:1.7;margin-bottom:18px">'+m.echo+'</p>'+
    '<div style="display:flex;flex-direction:column;gap:10px">'+
    ENDINGS.map(e=>'<button class="btn btn-ghost" data-end="'+e.code+'" style="text-align:left;padding:14px;border-color:'+e.color+';color:'+e.color+'"><b style="font-family:var(--mono);font-size:15px">'+e.title+'</b> <span style="color:var(--ink-dim);font-size:11px;margin-left:8px">'+e.sub+'</span></button>').join('')+
    '</div>';
  const box=document.querySelector('#ov-map .modal');
  box.innerHTML=html;
  showOverlay('ov-map');
  box.querySelectorAll('[data-end]').forEach(b=>{
    b.onclick=()=>{ Audio.click(); showEnding(b.dataset.end) };
  });
}

function showEnding(code){
  const e=ENDINGS.find(x=>x.code===code);
  if(!e) return;
  if(!State.endings.includes(code)) State.endings.push(code);
  save();
  hideAllOverlays();
  Audio.win();
  const box=document.querySelector('#ov-map .modal');
  box.innerHTML='<div style="text-align:center">'+
    '<div style="font-family:var(--mono);font-size:clamp(28px,6vw,48px);font-weight:800;color:'+e.color+';text-shadow:0 0 30px '+e.color+';margin-bottom:6px">'+e.title+'</div>'+
    '<div class="sub">'+e.sub+'</div>'+
    '<div style="text-align:left;font-size:14px;color:var(--ink);line-height:1.7;max-width:480px;margin:12px auto">'+e.body+'</div>'+
    '<div style="font-family:var(--mono);font-size:11px;color:var(--ink-mute);margin:16px 0">Найдено концовок: '+State.endings.length+' / '+ENDINGS.length+'</div>'+
    '<div class="actions" style="justify-content:center"><button class="btn btn-primary" id="end-menu">В ГЛАВНОЕ МЕНЮ</button>'+
    (State.endings.length<ENDINGS.length?'<button class="btn btn-ghost" id="end-retry">ПЕРЕИГРАТЬ ФИНАЛ</button>':'')+
    '</div></div>';
  showOverlay('ov-map');
  $('end-menu').onclick=()=>{ hideOverlay('ov-map'); restoreMapModal(); showMenu() };
  const r=$('end-retry'); if(r) r.onclick=()=>{ State.caseIdx=MISSIONS.length-1; State.dbSel=null; hideOverlay('ov-map'); restoreMapModal(); startCase(State.caseIdx) };
}

// восстановить стандартное содержимое модалки карты
function restoreMapModal(){
  const box=document.querySelector('#ov-map .modal');
  box.innerHTML='<h1 data-i="map-t">'+t('map-t')+'</h1><div class="sub" data-i="map-s">'+t('map-s')+'</div>'+
    '<div class="maplist" id="maplist"></div>'+
    '<div class="actions"><button class="btn btn-ghost" id="map-close" data-i="close">'+t('close')+'</button></div>';
  els.maplist=$('maplist'); els['map-close']=$('map-close');
  $('map-close').onclick=()=>hideOverlay('ov-map');
}

/* —— карта дел —— */
function showMap(){
  let h='';
  MISSIONS.forEach((m,idx)=>{
    const done=State.done.includes(m.id);
    const cur=idx===State.caseIdx;
    const locked=idx>State.caseIdx&&!done;
    if(locked){
      h+='<div class="mapitem locked" data-idx="'+idx+'">'+
        '<div class="n">🔒</div>'+
        '<div class="ti">'+escHtml(m.code)+'</div>'+
        '<div class="sc">'+t('restricted')+'</div></div>';
    }else{
      h+='<div class="mapitem '+(done?'done ':'')+(cur?'cur ':'')+'" data-idx="'+idx+'">'+
        '<div class="n">'+(done?'✓':(idx+1))+'</div>'+
        '<div class="ti">'+escHtml(m.code+' · '+m.title)+'</div>'+
        '<div class="sc">'+escHtml(m.cls)+'</div></div>';
    }
  });
  els.maplist.innerHTML=h;
  els.maplist.querySelectorAll('.mapitem').forEach(it=>{
    it.onclick=()=>{
      const idx=+it.dataset.idx;
      const m=MISSIONS[idx];
      if(it.classList.contains('locked')){ toast(t('restricted'),'warn'); return }
      if(idx<=State.caseIdx||State.done.includes(m.id)){
        State.caseIdx=idx; State.dbSel=null; save();
        hideOverlay('ov-map'); startCase(idx);
      }
    };
  });
  showOverlay('ov-map');
}

/* —— учебник —— */
function showTutorial(){
  els['tut-body'].innerHTML=TUTORIAL;
  showOverlay('ov-tut');
}

/* —— подсказки —— */
function showHint(){
  const m=MISSIONS[State.caseIdx];
  const used=State.hintsUsed[State.caseIdx]||0;
  if(used>=m.hints.length){ toast('Подсказки исчерпаны','warn'); return }
  const h=m.hints[used];
  State.hintsUsed[State.caseIdx]=used+1;
  save(); renderHUD();
  els['hint-lvl'].textContent=h.label;
  els['hint-body'].innerHTML=h.text;
  els.hintbox.classList.add('show');
  Audio.hint();
  toast('−30 очков за подсказку','warn');
}

/* —— сцены по делам (атмосфера новелльного экрана) —— */
const SCENES = ['archive','office','vault','lab','server','network','memory','server','vault','crypt','boardroom','rooftop'];

function setView(v){ document.body.dataset.view = v; }
function setScene(s){ document.body.dataset.scene = s||'archive'; }

/* —— компактный рекап дела для рабочего пространства —— */
function renderRecap(m){
  if(!els.brief) return;
  let clue = '';
  if(m.hints && m.hints[0]) clue = m.hints[0].text.replace(/<[^>]+>/g,'').slice(0,120);
  els.brief.innerHTML =
    '<div class="recap-tag">'+escHtml(m.code||'')+' · '+escHtml(m.cls||'')+'</div>'+
    '<div class="recap-title">'+escHtml(m.title||'')+'</div>'+
    '<div class="recap-obj"><span class="ol">Задача</span>'+escHtml(m.objective||'')+'</div>'+
    (clue? '<div class="recap-clue"><b>Зацепка:</b> '+escHtml(clue)+'…</div>':'');
}

/* —— запуск дела: фаза А — VN-новелла (Ren'Py-стиль) с intro-splash —— */
function startCase(idx){
  State.caseIdx=idx; State.dbSel=null; save();
  const m=MISSIONS[idx];
  hideAllOverlays();
  setView('vn');
  els.hintbox.classList.remove('show');
  renderHUD();
  const script = VN_SCRIPTS[m.id]||[];
  // кинетографическое вступление дела → затем VN
  VN.showIntro({code:m.code||'', title:m.title||'', cls:m.cls||''}, ()=>{
    VN.start(script, ()=> beginInvestigation());
  });
}

/* —— пролог перед первым делом: boot-заставка → VN пролога → дело 1 —— */
function startPrologue(){
  Audio.init(); Audio.resume(); Audio.click();
  hideAllOverlays();
  setView('vn');
  renderHUD();
  VN.showBoot(()=>{
    VN.start(VN_PROLOGUE, ()=>{
      // после пролога — вступление дела 1 (без повторного boot)
      const m=MISSIONS[0];
      VN.showIntro({code:m.code, title:m.title, cls:m.cls}, ()=>{
        State.caseIdx=0; State.dbSel=null; save();
        VN.start(VN_SCRIPTS[m.id], ()=> beginInvestigation());
      });
    });
  });
}

/* —— фаза Б: переход к рабочему пространству —— */
function beginInvestigation(){
  const m = MISSIONS[State.caseIdx];
  if(!m) return;
  Audio.whoosh();
  Ghost.burst(450);
  setView('work');
  renderRecap(m);
  renderDbPanel(m);
  els.hintbox.classList.remove('show');
  if(m.puzzle && Puzzles){
    Puzzles.mount(m);
  }else{
    if(Puzzles) Puzzles.unmount();
    if(State.expertMode){
      if(Blocks) Blocks.unmount();
      els.sql.value=m.starter||'';
      updateEditor();
    }else if(Blocks){
      if(els.editor) els.editor.classList.remove('hidden');
      Blocks.render(m);
    }
    els['res-status'].textContent='// ожидание запроса';
    els['res-rows'].textContent='';
    els['res-body'].innerHTML='<div id="res-empty"><div class="big">◇</div><div>Соберите запрос и нажмите «Выполнить».</div></div>';
  }
  renderHUD();
  if(!m.puzzle && State.expertMode && matchMedia('(pointer:fine)').matches) setTimeout(()=>els.sql.focus(),120);
}

function showMenu(){
  hideAllOverlays();
  setView('menu');
  // карточка сохранения + состояние кнопок
  const has = hasSave();
  const card = els.savecard;
  if(card) card.hidden = !has;
  if(els['btn-cont']) els['btn-cont'].hidden = !has;
  if(els['btn-clear-save']) els['btn-clear-save'].hidden = !has;
  if(els['btn-start']){
    // при наличии сохранения кнопка старта = «Новая игра», иначе «Начать историю»
    els['btn-start'].textContent = has ? t('new-game') : t('start');
  }
  if(has){
    const m = MISSIONS[State.caseIdx] || MISSIONS[0];
    if(els['sc-prog']) els['sc-prog'].textContent = State.done.length+' / '+MISSIONS.length;
    if(els['sc-score-v']) els['sc-score-v'].textContent = State.score;
    if(els['sc-ends']) els['sc-ends'].textContent = State.endings.length+' / '+ENDINGS.length;
    if(els['sc-cur']) els['sc-cur'].innerHTML = t('cont-from')+' <b>'+(m.code||'')+' · '+escHtml(m.title||'')+'</b>';
  }
  renderHUD();
  showOverlay('menu');
}

/* —— есть ли сохранение с прогрессом —— */
function hasSave(){
  try{
    const s = JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
    return !!(s && ((s.done&&s.done.length)||s.caseIdx>0||s.score>0||(s.endings&&s.endings.length)));
  }catch(e){ return false }
}

/* —— продолжить с сохранённого дела —— */
function continueGame(){
  Audio.init(); Audio.resume(); Audio.click();
  if(!hasSave()){ toast(t('no-save'),'warn'); return }
  // защитный кламп: если caseIdx вне диапазона — ближайшее доступное
  let idx = State.caseIdx;
  if(typeof idx!=='number'||idx<0||idx>=MISSIONS.length) idx = 0;
  startCase(idx);
}

/* —— собственный диалог подтверждения (вместо native confirm) —— */
function confirmDialog(msg){
  return new Promise(res=>{
    const box = els['cf-modal'];
    if(!box){ res(window.confirm(msg)); return; }
    if(els['cf-msg']) els['cf-msg'].innerHTML = msg;
    box.classList.add('show');
    const yes=()=>{ cleanup(); res(true) };
    const no=()=>{ cleanup(); res(false) };
    const cleanup=()=>{
      box.classList.remove('show');
      if(els['cf-yes']) els['cf-yes'].onclick=null;
      if(els['cf-no']) els['cf-no'].onclick=null;
      if(box._outside){ box.removeEventListener('click',box._outside); box._outside=null }
    };
    if(els['cf-yes']) els['cf-yes'].onclick=()=>{ Audio.click(); yes() };
    if(els['cf-no']) els['cf-no'].onclick=()=>{ Audio.click(); no() };
    box._outside=(e)=>{ if(e.target===box) no() };
    box.addEventListener('click',box._outside);
  });
}

/* —— новая игра: сброс прогресса дел (концовки сохраняются) —— */
async function newGame(){
  Audio.init(); Audio.resume(); Audio.click();
  if(hasSave() && !await confirmDialog(t('new-q'))) return;
  State.caseIdx=0; State.score=0; State.hintsUsed={}; State.done=[]; State.dbSel=null;
  save();
  toast(t('started'),'ok');
  startPrologue();
}

/* —— очистить сохранения полностью —— */
async function clearSaves(){
  Audio.click();
  if(!hasSave()){ toast(t('no-save'),'warn'); return }
  if(!await confirmDialog(t('clear-q2'))) return;
  try{ localStorage.removeItem(SAVE_KEY) }catch(e){}
  // полный сброс состояния к значениям по умолчанию
  State.caseIdx=0; State.score=0; State.hintsUsed={}; State.done=[]; State.endings=[]; State.dbSel=null;
  toast(t('cleared'),'ok');
  showMenu();
}

/* —— старт игры (кнопка «Начать историю» / «Новая игра») —— */
function startGame(){
  Audio.init(); Audio.resume(); Audio.click();
  if(State.done.length>=MISSIONS.length){
    // все дела пройдены — показываем карту / финал
    showMap(); return;
  }
  // если есть прогресс — это «новая игра», требуем подтверждения
  if(hasSave()){
    newGame(); return;
  }
  // самое начало — играем пролог
  startPrologue();
}

/* —— привязка событий —— */
function bindEvents(){
  els['btn-start'].onclick=startGame;
  els['btn-cont'].onclick=continueGame;
  els['btn-clear-save'].onclick=clearSaves;
  els['btn-tut'].onclick=()=>{ Audio.click(); showTutorial() };
  els['btn-map'].onclick=()=>{ Audio.click(); showMap() };
  els['btn-map-menu'].onclick=()=>{ Audio.click(); showMap() };
  els['btn-tutor'].onclick=()=>{ Audio.click(); showTutorial() };
  els['map-close'].onclick=()=>{ Audio.click(); hideOverlay('ov-map') };
  els['tut-close'].onclick=()=>{ Audio.click(); hideOverlay('ov-tut') };
  els['hint-close'].onclick=()=>{ Audio.click(); els.hintbox.classList.remove('show') };
  els['btn-hint'].onclick=showHint;
  els['term-run'].onclick=onRun;
  els['ban-next'].onclick=()=>{
    Audio.click();
    const act=els['ban-next'].dataset.act;
    if(act==='ending') showEndingChoice();
    else nextCase();
  };
  els.sql.addEventListener('input',()=>{ updateEditor(); if(!State.muted) Audio.type() });
  els.sql.addEventListener('scroll',syncScroll);
  els.sql.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){ e.preventDefault(); onRun() }
    else if(e.key==='Escape'){ els.sql.value=''; updateEditor() }
    else if(e.key==='Tab'){
      e.preventDefault();
      const s=els.sql.selectionStart,en=els.sql.selectionEnd;
      els.sql.value=els.sql.value.slice(0,s)+'  '+els.sql.value.slice(en);
      els.sql.selectionStart=els.sql.selectionEnd=s+2;
      updateEditor();
    }
  });
  // блочный композер
  if(els['btn-back']) els['btn-back'].onclick=()=>{ Audio.click(); Blocks.back() };
  if(els['btn-clear']) els['btn-clear'].onclick=()=>{ Audio.click(); Blocks.clear() };
  if(els['btn-expert']) els['btn-expert'].onclick=()=>{ Blocks.toggleExpert() };
  // CTA: переход от истории к рабочему пространству (на случай старого #narrative)
  if(els['btn-investigate']) els['btn-investigate'].onclick=()=>{ Audio.click(); beginInvestigation() };
  // VN: клик по сцене или Space — следующая реплика
  if(els['vn-stage']) els['vn-stage'].addEventListener('click', e=>{
    if(e.target.closest('.vn-controls,.vn-choice,.vn-hist-close,#vn-history')) return;
    if(VN.active) VN.onTap();
  });
  // VN: параллакс по курсору/тачу
  if(els['vn-stage']) els['vn-stage'].addEventListener('pointermove', e=>{
    if(!VN.active) return;
    const r = els['vn-stage'].getBoundingClientRect();
    VN.parallax((e.clientX-r.left)/r.width, (e.clientY-r.top)/r.height);
  });
  document.addEventListener('keydown', e=>{
    if(/input|textarea/i.test(e.target.tagName)) return;
    if(e.key===' ' || e.key==='Enter'){
      if(VN.active){ e.preventDefault(); VN.onTap(); }
    }
    else if(e.key==='h'||e.key==='H'){ if(VN.active){ e.preventDefault(); VN.showHistory(); } }
    else if(e.key==='a'||e.key==='A'){ if(VN.active){ e.preventDefault(); VN.toggleAuto(); } }
    else if(e.key==='Escape'){
      if(els['vn-history']&&els['vn-history'].classList.contains('show')) VN.hideHistory();
    }
    else if(e.key==='F11'){ e.preventDefault(); toggleFullscreen(); }
  });
  // VN контролы
  if(els['btn-vn-auto']) els['btn-vn-auto'].onclick=()=>{ Audio.click(); VN.toggleAuto() };
  if(els['btn-vn-skip']) els['btn-vn-skip'].onclick=()=>{ Audio.click(); VN.skipForward() };
  if(els['btn-vn-log']) els['btn-vn-log'].onclick=()=>{ Audio.click(); VN.showHistory() };
  if(els['btn-vn-menu']) els['btn-vn-menu'].onclick=()=>{ Audio.click(); showMap() };
  if(els['vn-hist-close']) els['vn-hist-close'].onclick=()=>{ Audio.click(); VN.hideHistory() };
  // HUD: громкость + mute
  if(els['vol-slider']){
    els['vol-slider'].addEventListener('input', ()=>{
      Audio.setVolume(parseFloat(els['vol-slider'].value));
      updateVolIcon();
    });
  }
  els['btn-mute'].onclick=()=>{
    const muted = Audio.toggleMute();
    els['btn-mute'].textContent = muted?'×':'♪';
    if(els['vol-slider']) els['vol-slider'].value = muted?0:(State.volume||0.7);
    updateVolIcon();
    toast(muted?'Звук выключен':'Звук включён');
  };
  // полный экран
  if(els['btn-fs']) els['btn-fs'].onclick=()=>{ Audio.click(); toggleFullscreen(); };
  els['btn-lang'].onclick=()=>{
    State.lang = State.lang==='ru'?'en':'ru';
    els['btn-lang'].textContent = State.lang==='ru'?'RU':'EN';
    applyI18N(); save();
    if(typeof syncFsIcon==='function') syncFsIcon();
    toast(State.lang==='ru'?'RU':'EN');
    if(els.menu && els.menu.classList.contains('show')) showMenu(); // обновить кнопки/карточку меню
  };
  els['btn-theme'].onclick=cycleTheme;
  // —— настройки главного экрана ——
  // язык (дублирует HUD)
  if(els['mset-lang']){
    els['mset-lang'].onclick=()=>{
      State.lang = State.lang==='ru'?'en':'ru';
      els['btn-lang'] && (els['btn-lang'].textContent = State.lang==='ru'?'RU':'EN');
      els['mset-lang'].textContent = State.lang==='ru'?'RU':'EN';
      applyI18N(); save();
      if(typeof syncFsIcon==='function') syncFsIcon();
      toast(State.lang==='ru'?'RU':'EN');
      if(els.menu && els.menu.classList.contains('show')) showMenu();
    };
  }
  // тема (дублирует HUD)
  if(els['mset-theme']) els['mset-theme'].onclick=cycleTheme;
  // яркость
  if(els['mset-br']){
    els['mset-br'].addEventListener('input', ()=>{
      setBrightness(parseFloat(els['mset-br'].value));
    });
  }
  // звук: mute + громкость (дублируют HUD)
  if(els['mset-mute']){
    els['mset-mute'].onclick=()=>{
      const muted = Audio.toggleMute();
      els['btn-mute'] && (els['btn-mute'].textContent = muted?'×':'♪');
      els['mset-mute'].textContent = muted?'×':'♪';
      if(els['vol-slider']) els['vol-slider'].value = muted?0:(State.volume||0.7);
      if(els['mset-vol']) els['mset-vol'].value = muted?0:(State.volume||0.7);
      updateVolIcon();
      toast(muted?'Звук выключен':'Звук включён');
    };
  }
  if(els['mset-vol']){
    els['mset-vol'].addEventListener('input', ()=>{
      const v=parseFloat(els['mset-vol'].value);
      Audio.setVolume(v);
      if(els['vol-slider']) els['vol-slider'].value=v;
      updateVolIcon();
      if(els['mset-mute']) els['mset-mute'].textContent=(State.muted||v<=0)?'×':'♪';
    });
  }
  // закрытие оверлеев по клику мимо модалки
  document.querySelectorAll('.overlay').forEach(o=>{
    o.addEventListener('click',e=>{ if(e.target===o){ o.classList.remove('show'); if(o.id==='ov-map') restoreMapModal() } });
  });
}

function updateVolIcon(){
  if(!els['vol-icon']) return;
  const v = State.muted?0:(State.volume||0);
  els['vol-icon'].textContent = v<=0?'∅':(v<0.4?'♩':'♪');
}

/* —— тема —— */
const THEMES=['dark','dim'];
const THEME_GLYPH={dark:'☾',dim:'◐'};
const THEME_LABEL={dark:'тёмная',dim:'приглушённая'};
function setTheme(th){
  if(!THEMES.includes(th)) th='dark';
  State.theme=th;
  document.documentElement.setAttribute('data-theme',th);
  if(els['btn-theme']){
    els['btn-theme'].textContent = THEME_GLYPH[th];
    els['btn-theme'].title = 'Тема: '+THEME_LABEL[th];
  }
  if(els['mset-theme']){
    els['mset-theme'].textContent = THEME_GLYPH[th];
    els['mset-theme'].title = 'Тема: '+THEME_LABEL[th];
  }
  save();
}
function cycleTheme(){
  Audio.click();
  const i=THEMES.indexOf(State.theme)||0;
  setTheme(THEMES[(i+1)%THEMES.length]);
  toast('Тема: '+THEME_LABEL[State.theme]);
}

/* —— полный экран —— */
function syncFsIcon(){
  const fs = !!(document.fullscreenElement||document.webkitFullscreenElement);
  if(els['btn-fs']){
    els['btn-fs'].textContent = '⛶';
    els['btn-fs'].title = t(fs?'fs-exit':'fs-enter');
    els['btn-fs'].classList.toggle('on', fs);
  }
}
function toggleFullscreen(){
  const el = document.documentElement;
  const isFs = !!(document.fullscreenElement||document.webkitFullscreenElement);
  if(isFs){
    (document.exitFullscreen||document.webkitExitFullscreen||function(){}).call(document);
  }else{
    const rq = el.requestFullscreen||el.webkitRequestFullscreen;
    if(rq){
      const p = rq.call(el);
      if(p&&p.catch) p.catch(()=>toast('Полный экран недоступен','warn'));
    }else{
      toast('Полный экран недоступен','warn');
    }
  }
}
document.addEventListener('fullscreenchange', syncFsIcon);
document.addEventListener('webkitfullscreenchange', syncFsIcon);

/* —— яркость —— */
function setBrightness(v){
  v = Math.max(20, Math.min(100, Math.round(v)));
  State.brightness = v;
  if(els['brightness']){
    // 100% → opacity 0 (без затемнения); 20% → opacity ~0.68
    els['brightness'].style.opacity = ((100 - v) / 100) * 0.85;
  }
  if(els['mset-br']) els['mset-br'].value = v;
  if(els['mset-br-v']) els['mset-br-v'].textContent = v + '%';
  save();
}

/* —— загрузка —— */
function boot(){
  cacheEls();
  load();
  Visuals.init();
  applyI18N();
  els['btn-mute'].textContent=State.muted?'×':'♪';
  if(els['vol-slider']) els['vol-slider'].value = State.muted?0:(State.volume==null?0.7:State.volume);
  if(els['btn-expert']) els['btn-expert'].textContent = State.expertMode?'БЛОКИ':'ЭКСПЕРТ';
  updateVolIcon();
  setTheme(State.theme);
  setBrightness(State.brightness);
  syncFsIcon();
  els['btn-lang'].textContent=State.lang==='ru'?'RU':'EN';
  if(els['mset-lang']) els['mset-lang'].textContent=State.lang==='ru'?'RU':'EN';
  if(els['mset-mute']) els['mset-mute'].textContent=State.muted?'×':'♪';
  if(els['mset-vol']) els['mset-vol'].value=State.muted?0:(State.volume==null?0.7:State.volume);
  bindEvents();
  renderHUD();
  showMenu();
  Ghost.start();
  // активировать аудио по первому взаимодействию (политика браузеров)
  const unlock=()=>{ Audio.init(); Audio.resume(); document.removeEventListener('pointerdown',unlock); document.removeEventListener('keydown',unlock) };
  document.addEventListener('pointerdown',unlock);
  document.addEventListener('keydown',unlock);
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot);
else boot();

