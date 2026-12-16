'use strict';

/* ============================================================
 * ECHO://QUERY — ghost.js
 * Мистическая атмосфера: случайные призрачные фрагменты,
 * глитч-искажения экрана в ключевые моменты, искажение Эха.
 * ============================================================ */

const Ghost = {
  ghostTimer:null,
  glitchTimer:null,
  active:true,

  // крипто-фрагменты, которые всплывают на экране
  fragments:[
    '...помнишь 03:00?...',
    'она всё ещё в серверной',
    'не открывай дверь M-Y',
    'echo echo echo',
    'код 34 ждёт тебя',
    'чистильщик не закончил',
    '...PURGE incomplete...',
    'ты уже был здесь',
    'HELIX-BIOMED // REDACTED',
    'snapshot corrupted',
    'между 02:00 и 03:30',
    'CEO знал. CEO всегда знал.',
    '...three stories below...',
    'error: humanity not found',
    'restore_from_shadow?',
  ],

  start(){
    if(this.ghostTimer) return;
    this.active = !State.reduced;
    if(!this.active) return;
    // призрачный текст каждые 12–28 сек
    const loop = ()=>{
      const delay = 12000 + Math.random()*16000;
      this.ghostTimer = setTimeout(()=>{ this.spawnFragment(); loop(); }, delay);
    };
    loop();
  },

  stop(){
    clearTimeout(this.ghostTimer);
    this.ghostTimer=null;
  },

  spawnFragment(){
    if(!State.fxOn) return;
    const txt = this.fragments[Math.floor(Math.random()*this.fragments.length)];
    const el = document.createElement('div');
    el.className='ghost-frag';
    el.textContent = txt;
    // случайная позиция по верху рабочей зоны
    const x = 10 + Math.random()*70;
    const y = 20 + Math.random()*60;
    el.style.left = x+'%';
    el.style.top = y+'%';
    document.body.appendChild(el);
    Audio.ghost();
    // убрать через 2.5 сек
    setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(), 800); }, 2200);
  },

  /* сильный глитч экрана — на ключевых моментах (новое дело, раскрытие) */
  burst(dur){
    if(!State.fxOn || State.reduced) return;
    dur = dur||600;
    document.body.classList.add('glitch-burst');
    Audio.glitch();
    setTimeout(()=>document.body.classList.remove('glitch-burst'), dur);
  },

  /* короткое искажение при печати Эха */
  echoGlitch(){
    if(!State.fxOn || State.reduced) return;
    const el = document.body;
    el.classList.add('echo-shift');
    setTimeout(()=>el.classList.remove('echo-shift'), 200);
  }
};
