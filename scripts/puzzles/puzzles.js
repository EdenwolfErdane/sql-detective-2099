'use strict';

/* ============================================================
 * ECHO://QUERY — puzzles.js
 * Не-SQL головоломки: cipher (Цезарь), logic (сетка), sequence.
 * Монтируется в правую панель вместо SQL-терминала, когда у дела
 * есть поле `puzzle`. При верном решении вызывает onCaseSolved(m).
 * ============================================================ */

function caesarDec(s, shift){
  shift = ((shift % 26) + 26) % 26;
  let out='';
  for(const ch of s){
    const c = ch.charCodeAt(0);
    if(c>=97 && c<=122)      out += String.fromCharCode((c-97 - shift + 26)%26 + 97);
    else if(c>=65 && c<=90)  out += String.fromCharCode((c-65 - shift + 26)%26 + 65);
    else                     out += ch;
  }
  return out;
}

const Puzzles = {
  /* Точка входа: вызывается из startCase, когда у дела есть m.puzzle */
  mount(m){
    const host = els['puzzle-panel'];
    if(!host) return;
    host.innerHTML = '';
    host.classList.add('show');
    if(els.sql) els.sql.classList.add('hidden');
    if(els['term-run']) els['term-run'].disabled = true;
    els['res-status'].textContent = '// головоломка';
    els['res-rows'].textContent = '';
    const cfg = m.puzzle;
    if(cfg.type === 'cipher')    this.cipher(m, host);
    else if(cfg.type === 'logic')    this.logic(m, host);
    else if(cfg.type === 'sequence') this.sequence(m, host);
    Audio.glitch();
  },

  unmount(){
    const host = els['puzzle-panel'];
    if(host){ host.innerHTML=''; host.classList.remove('show'); }
    if(els.sql) els.sql.classList.remove('hidden');
    if(els['term-run']) els['term-run'].disabled = false;
  },

  /* === ШИФР ЦЕЗАРЯ === */
  cipher(m, host){
    const cfg = m.puzzle;
    const render = (shift) => {
      document.getElementById('pz-shift-val').textContent = shift;
      document.getElementById('pz-dec').textContent = caesarDec(cfg.text, shift);
    };
    host.innerHTML =
      '<div class="pz-head">'+
        '<div class="pz-tag">ГОЛОВОЛОМКА · ШИФР ЦЕЗАРЯ</div>'+
        '<div class="pz-title">Расшифровать меморандум CEO</div>'+
      '</div>'+
      '<div class="pz-section-label">Зашифрованный текст</div>'+
      '<div class="pz-cipher-enc">'+escHtml(cfg.text)+'</div>'+
      '<div class="pz-section-label">Предпросмотр (сдвиг = <span id="pz-shift-val">0</span>)</div>'+
      '<div class="pz-cipher-dec" id="pz-dec">'+escHtml(caesarDec(cfg.text,0))+'</div>'+
      '<div class="pz-slider-row">'+
        '<input type="range" id="pz-shift" min="0" max="25" value="0">'+
      '</div>'+
      '<div class="pz-input-row">'+
        '<label>'+(cfg.answerLabel||'Сдвиг (0–25)')+':</label>'+
        '<input type="number" id="pz-shift-input" min="0" max="25" value="0" inputmode="numeric">'+
        '<button class="btn btn-primary" id="pz-submit">Расшифровать ▶</button>'+
      '</div>'+
      (cfg.hint ? '<div class="pz-clue">'+cfg.hint+'</div>' : '');

    const slider   = document.getElementById('pz-shift');
    const numInput = document.getElementById('pz-shift-input');
    slider.addEventListener('input', ()=>{
      const s = +slider.value; numInput.value = s; render(s);
    });
    numInput.addEventListener('input', ()=>{
      let s = parseInt(numInput.value, 10); if(isNaN(s)) s = 0;
      s = Math.max(0, Math.min(25, s));
      slider.value = s; render(s);
    });
    document.getElementById('pz-submit').addEventListener('click', ()=>{
      Audio.click();
      const s = parseInt(numInput.value, 10);
      if(s === cfg.answer){
        Audio.win();
        toast('Текст расшифрован.', 'ok');
        onCaseSolved(m);
      } else {
        Audio.err();
        toast('Сдвиг неверный — текст всё ещё бессмысленный.', 'warn');
      }
    });
  },

  /* === ЛОГИЧЕСКАЯ СЕТКА === */
  logic(m, host){
    const cfg = m.puzzle;
    let h =
      '<div class="pz-head">'+
        '<div class="pz-tag">ГОЛОВОЛОМКА · ЛОГИЧЕСКАЯ СЕТКА</div>'+
        '<div class="pz-title">Кто с каким кодом вошёл в серверную?</div>'+
      '</div>'+
      '<div class="pz-logic-grid">';
    for(const s of cfg.suspects){
      h += '<div class="pz-logic-row">'+
             '<span class="pz-logic-name">'+escHtml(s)+'</span>'+
             '<select class="pz-logic-sel" data-suspect="'+escHtml(s)+'">'+
               '<option value="">— код —</option>';
      for(const c of cfg.codes) h += '<option value="'+escHtml(String(c))+'">'+escHtml(String(c))+'</option>';
      h += '</select></div>';
    }
    h += '</div>'+
      '<div class="pz-input-row">'+
        '<button class="btn btn-primary" id="pz-submit">Проверить ▶</button>'+
      '</div>'+
      (cfg.clueHint ? '<div class="pz-clue">'+cfg.clueHint+'</div>' : '');
    host.innerHTML = h;

    document.getElementById('pz-submit').addEventListener('click', ()=>{
      Audio.click();
      const sels = host.querySelectorAll('.pz-logic-sel');
      const ans = {};
      let allFilled = true;
      sels.forEach(sel=>{
        if(!sel.value) allFilled = false;
        ans[sel.dataset.suspect] = sel.value;
      });
      if(!allFilled){ toast('Заполните все поля.', 'warn'); Audio.err(); return; }
      const ok = Object.keys(cfg.answer).every(k => String(ans[k]) === String(cfg.answer[k]));
      if(ok){
        Audio.win();
        toast('Алиби восстановлено.', 'ok');
        onCaseSolved(m);
      } else {
        Audio.err();
        toast('Неверно. Перечитайте условия — особенно порядок входа.', 'warn');
      }
    });
  },

  /* === ПОСЛЕДОВАТЕЛЬНОСТЬ === */
  sequence(m, host){
    const cfg = m.puzzle;
    let h =
      '<div class="pz-head">'+
        '<div class="pz-tag">ГОЛОВОЛОМКА · ПОСЛЕДОВАТЕЛЬНОСТЬ</div>'+
        '<div class="pz-title">Найдите закономерность</div>'+
      '</div>'+
      '<div class="pz-seq-row">';
    for(const v of cfg.seq) h += '<div class="pz-seq-cell">'+escHtml(String(v))+'</div>';
    h += '<div class="pz-seq-cell q">?</div></div>'+
      '<div class="pz-input-row">'+
        '<label>'+(cfg.answerLabel||'Следующее число')+':</label>'+
        '<input type="number" id="pz-seq-val" inputmode="numeric">'+
        '<button class="btn btn-primary" id="pz-submit">Проверить ▶</button>'+
      '</div>'+
      (cfg.hint ? '<div class="pz-clue">'+cfg.hint+'</div>' : '');
    host.innerHTML = h;

    document.getElementById('pz-submit').addEventListener('click', ()=>{
      Audio.click();
      const v = parseFloat(document.getElementById('pz-seq-val').value);
      if(v === cfg.answer){
        Audio.win();
        toast('Закономерность найдена.', 'ok');
        onCaseSolved(m);
      } else {
        Audio.err();
        toast('Неверно. Посмотрите на разности соседних чисел.', 'warn');
      }
    });
  }
};
