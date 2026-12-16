function renderBrief(m){
  const html =
    '<div class="tag">'+escHtml(m.code)+' · '+escHtml(m.cls)+'</div>'+
    '<h2>'+escHtml(m.title)+'</h2>'+
    '<div class="case">// случай <b>'+escHtml(m.code)+'</b> // сложность: '+escHtml(m.cls)+'</div>'+
    m.story+
    '<div class="obj"><span class="ol">Задача оператора</span>'+m.objective+'</div>';
  els.brief.innerHTML=html;
}

/* —— панель БД —— */
function renderDbPanel(m){
  // селектор таблиц
  els['db-sel'].textContent = (State.dbSel||m.tables[0])+' ▾';
  els['db-sel'].onclick = ()=>{
    // циклически переключаем таблицы дела
    const ts=m.tables; const cur=State.dbSel||ts[0];
    const idx=ts.indexOf(cur); State.dbSel=ts[(idx+1)%ts.length];
    renderDbPanel(m); Audio.click();
  };
  const tname=State.dbSel||m.tables[0]; State.dbSel=tname;
  els['db-sel'].textContent = tname+' ▾';
  const tbl=CORP[tname];
  if(!tbl){ els.dbview.innerHTML='<div class="db-empty">— нет данных —</div>'; return }
  let h='<table class="db"><thead><tr>';
  for(const c of tbl.cols) h+='<th>'+escHtml(c)+'</th>';
  h+='</tr></thead><tbody>';
  for(const r of tbl.rows){
    h+='<tr>';
    for(const c of tbl.cols){
      const v=r[c]; const cls = (typeof v==='number')?'num':(v==null?'null':'');
      h+='<td'+(cls?' class="'+cls+'"':'')+'>'+(v==null?'NULL':escHtml(String(v)))+'</td>';
    }
    h+='</tr>';
  }
  h+='</tbody></table>';
  els.dbview.innerHTML=h;
}

/* —— результат —— */
