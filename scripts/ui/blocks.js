'use strict';

/* ============================================================
 * ECHO://QUERY — blocks.js
 * Блочный SQL-композер: кликаешь токены в палитре — они собираются
 * в запрос в зоне сборки. els.sql (скрытая textarea) синхронизируется,
 * чтобы onRun/sql-движок работали без изменений.
 * Ручной ввод остаётся как «режим эксперта» (тумблер в HUD).
 * ============================================================ */

const Blocks = {
  tokens: [],   // текущая последовательность {text, kind}

  /* —— генерация палитры для дела —— */
  paletteFor(m){
    const kw = ['SELECT','*','FROM','WHERE','AND','OR','NOT','=','>','<','>=','<=','<>','!=',
                'ORDER BY','ASC','DESC','LIMIT','DISTINCT','AS','IS','NULL','LIKE','BETWEEN',
                'IN','(',')','COUNT(*)','SUM(','AVG(','MIN(','MAX(','GROUP BY','HAVING',
                'JOIN','INNER JOIN','LEFT JOIN','ON'];
    const items = [];
    // группируем по категориям для отрисовки
    const groups = {
      'Ключевые слова': ['SELECT','DISTINCT','*','FROM','WHERE','AND','OR','NOT','IS','NULL',
                         'LIKE','BETWEEN','IN','AS','ORDER BY','ASC','DESC','LIMIT','GROUP BY','HAVING'],
      'JOIN': ['JOIN','INNER JOIN','LEFT JOIN','ON'],
      'Агрегаты': ['COUNT(*)','SUM(','AVG(','MIN(','MAX('],
      'Операторы': ['=','>','<','>=','<=','<>','!='],
      'Скобки': ['(',')'],
    };
    // таблицы и колонки — из дела
    const tables = m.tables||[];
    if(tables.length){
      groups['Таблицы'] = tables.slice();
      // алиасы для join-дел
      if(m.cls && /join/i.test(m.cls)){
        groups['Алиасы'] = tables.map(t=>t.charAt(0));
      }
      // колонки каждой таблицы
      for(const t of tables){
        const tbl = CORP[t];
        if(tbl) groups['Колонки · '+t] = tbl.cols.map(c=>/join/i.test(m.cls||'') ? t.charAt(0)+'.'+c : c);
      }
    }
    // литералы — подсказки из validate/hints: вытаскиваем строки и числа
    const lits = this.literalsFor(m);
    if(lits.length) groups['Значения'] = lits;
    return groups;
  },

  /* литералы, релевантные делу (строковые статусы, действия, числа) */
  literalsFor(m){
    const set = new Set();
    const reStr = /'([^']+)'/g; const reNum = /\b(\d{4,})\b/g;
    const scan = (s)=>{ if(!s) return; let mm;
      while((mm=reStr.exec(s))) set.add("'"+mm[1]+"'");
      while((mm=reNum.exec(s))) set.add(mm[1]);
    };
    scan(m.objective); scan(m.starter);
    (m.hints||[]).forEach(h=>scan(h.text));
    if(m.validate) scan(m.validate.toString());
    // добавим частые статусы
    ['active','missing','deleted','terminated','PURGE','INSERT','UPDATE','DELETE'].forEach(v=>{
      if((m.tables||[]).some(t=>{const tb=CORP[t]; return tb&&tb.cols.includes('status')||tb&&tb.cols.includes('action')})){
        set.add("'"+v+"'");
      }
    });
    return Array.from(set).slice(0,12);
  },

  /* —— рендер —— */
  render(m){
    if(!els['blocks-wrap']) return;
    els['blocks-wrap'].classList.add('show');
    if(els.editor) els.editor.classList.add('hidden');
    this.tokens = [];
    // стартовую подсказку-затравку превращаем в токены (только если она короткая)
    if(m.starter){
      this.tokens = this.tokenize(m.starter);
    }
    this.renderPalette(m);
    this.renderZone();
    this.sync();
  },

  unmount(){
    if(els['blocks-wrap']) els['blocks-wrap'].classList.remove('show');
    if(els.editor) els.editor.classList.remove('hidden');
    this.tokens = [];
  },

  /* разобрать строку SQL на токены для подсветки */
  tokenize(sql){
    const out=[];
    const re = /\s+|('[^']*')|(\(|\))|([A-Za-z_][A-Za-z0-9_\.]*)|(\d+(?:\.\d+)?)|(<>=!]=?|[=<>])|([(),*.])|(\S)/g;
    let mm;
    while((mm=re.exec(sql))){
      if(/^\s+$/.test(mm[0])) continue;
      let kind='lit';
      if(mm[1]) kind='lit';
      else if(mm[2]) kind='punct';
      else if(mm[3]){
        const up=mm[3].toUpperCase();
        if(SQL_KW.has(up)||['GROUP','BY','ORDER','INNER','LEFT','RIGHT'].includes(up)) kind='kw';
        else if(mm[3].includes('.')) kind='col';
        else if(CORP[mm[3]]) kind='table';
        else kind='col';
      }
      else if(mm[4]) kind='num';
      else if(mm[5]) kind='op';
      else if(mm[6]) kind = mm[6]==='*' ? 'kw' : 'punct';
      else if(mm[7]) kind='lit';
      out.push({text:mm[0],kind});
    }
    return out;
  },

  renderPalette(m){
    const groups = this.paletteFor(m);
    let h='';
    for(const name in groups){
      const toks = groups[name];
      if(!toks||!toks.length) continue;
      h += '<div class="blk-group"><div class="blk-gtitle">'+escHtml(name)+'</div><div class="blk-row">';
      for(const t of toks){
        const kind = this.classify(t);
        h += '<button class="blk blk-'+kind+'" data-t="'+escHtml(t)+'">'+escHtml(t)+'</button>';
      }
      h += '</div></div>';
    }
    els['blocks-palette'].innerHTML = h;
    // обработчики
    els['blocks-palette'].querySelectorAll('.blk').forEach(b=>{
      b.addEventListener('click', ()=>{
        Audio.blip();
        this.tokens.push({text:b.dataset.t, kind:this.classify(b.dataset.t)});
        this.renderZone();
        this.sync();
      });
    });
  },

  classify(t){
    const up=t.toUpperCase();
    if(['(',')',','].includes(t)) return 'punct';
    if(t==='*') return 'kw';
    if(SQL_KW.has(up)||['GROUP','BY','ORDER','INNER','LEFT','RIGHT'].includes(up)) return 'kw';
    if(SQL_FN.has(up.replace(/\($/,''))||['COUNT(*)','SUM(','AVG(','MIN(','MAX('].includes(t)) return 'fn';
    if(/^'=.*'$/.test(t)||/^'$/.test(t)) return 'lit';
    if(/^\d+$/.test(t)) return 'num';
    if(/^[<>=!]/.test(t)) return 'op';
    if(CORP[t]) return 'table';
    if(t.includes('.')) return 'col';
    if(t.length===1 && /[a-z]/i.test(t)) return 'alias';
    return 'col';
  },

  renderZone(){
    let h='';
    if(!this.tokens.length){
      h='<div class="blk-empty">// соберите запрос из блоков выше //</div>';
    }else{
      for(let i=0;i<this.tokens.length;i++){
        const tk=this.tokens[i];
        h+='<span class="tk tk-'+tk.kind+'" data-i="'+i+'">'+escHtml(tk.text)+'</span>';
      }
    }
    els['blocks-zone'].innerHTML = h;
    // клик по токену в зоне — удалить его
    els['blocks-zone'].querySelectorAll('.tk').forEach(el=>{
      el.addEventListener('click', ()=>{
        const idx=+el.dataset.i;
        this.tokens.splice(idx,1);
        Audio.type();
        this.renderZone();
        this.sync();
      });
    });
  },

  /* собрать строку SQL из токенов и записать в els.sql */
  sync(){
    // правила расстановки пробелов
    let sql='';
    for(let i=0;i<this.tokens.length;i++){
      const cur=this.tokens[i].text;
      const prev = i? this.tokens[i-1].text : null;
      const noSpaceBefore = ['(',')'].includes(cur) || cur===',';
      const noSpaceAfterPunct = prev==='(' ;
      if(i===0) sql=cur;
      else if(noSpaceBefore || noSpaceAfterPunct) sql+=cur;
      else sql+=' '+cur;
    }
    els.sql.value = sql;
    if(typeof updateEditor === 'function') updateEditor();
  },

  backspace(){
    if(!this.tokens.length) return;
    this.tokens.pop();
    Audio.type();
    this.renderZone();
    this.sync();
  },

  clear(){
    if(!this.tokens.length) return;
    this.tokens=[];
    Audio.glitch();
    this.renderZone();
    this.sync();
  },

  /* переключение режимов эксперт/блоки */
  toggleExpert(){
    State.expertMode = !State.expertMode;
    save();
    const m = MISSIONS[State.caseIdx];
    if(State.expertMode){
      this.unmount();
      els.sql.value = m.starter||'';
      if(typeof updateEditor==='function') updateEditor();
    }else{
      if(els.editor) els.editor.classList.remove('hidden');
      this.render(m);
    }
    if(els['btn-expert']) els['btn-expert'].textContent = State.expertMode?'БЛОКИ':'ЭКСПЕРТ';
    Audio.click();
  }
};
