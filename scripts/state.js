/* ============================================================
 * ECHO://QUERY — SQL-детектив 2099
 * Модуль: состояние игры + сохранение/загрузка
 * ============================================================ */
'use strict';

/* ============ СОСТОЯНИЕ ============ */
const State = {
  caseIdx: 0,
  score: 0,
  hintsUsed: {},      // caseIdx -> count
  done: [],           // completed case ids
  endings: [],        // discovered ending codes
  muted: false,
  volume: 0.7,        // master volume 0..1
  expertMode: false,  // true = ручной ввод SQL, false = блочный композер
  fxOn: true,
  lang: 'ru',
  theme: 'dark',     // 'dark' | 'dim' | 'light'
  brightness: 100,   // 20..100 — затемнение экрана
  dbSel: null,        // current selected table in db panel
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
};

/* ============ SAVE ============ */
const SAVE_KEY = 'echo_query_save_v1';
function save(){
  try{
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      caseIdx:State.caseIdx, score:State.score, hintsUsed:State.hintsUsed,
      done:State.done, endings:State.endings, muted:State.muted, volume:State.volume,
      expertMode:State.expertMode, fxOn:State.fxOn, lang:State.lang, theme:State.theme, brightness:State.brightness
    }));
  }catch(e){}
}
function load(){
  try{
    const s = JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
    if(s){
      Object.assign(State, {
        caseIdx:s.caseIdx||0, score:s.score||0, hintsUsed:s.hintsUsed||{},
        done:s.done||[], endings:s.endings||[], muted:!!s.muted,
        volume: s.volume==null?0.7:s.volume,
        expertMode: !!s.expertMode,
        fxOn:s.fxOn!==false, lang:s.lang||'ru',
        theme: ['dark','dim'].includes(s.theme)?s.theme:'dark',
        brightness: (typeof s.brightness==='number'&&s.brightness>=20&&s.brightness<=100)?s.brightness:100
      });
      return true;
    }
  }catch(e){}
  return false;
}

