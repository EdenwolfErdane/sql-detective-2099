/* ============ i18n ============ */
const I18N = {
  ru:{
    'case':'Дело','score':'Очки','hints':'Подсказки','run':'▶ ВЫПОЛНИТЬ','hint':'ПОДСКАЗКА',
    'db':'База данных','db-empty':'— нет данных —','res-idle':'// ожидание запроса',
    'res-empty':'Запрос не выполнен. Напишите SQL и нажмите «Выполнить».',
    'run-q':'выполнить','clear-q':'очистить','start':'▶ НАЧАТЬ ИСТОРИЮ','tutorial':'УЧЕБНИК SQL · НЕОБЯЗАТЕЛЬНО',
    'cont':'▶ ПРОДОЛЖИТЬ','clear':'ОЧИСТИТЬ СОХРАНЕНИЯ','new-game':'НОВАЯ ИГРА',
    'sc-prog-l':'Прогресс','sc-score-l':'Очки','sc-ends-l':'Концовок найдено',
    'cont-from':'Продолжить с дела','of':'из','no-save':'Сохранений нет',
    'clear-q2':'Удалить все сохранения? Прогресс дел, очки и найденные концовки будут стёрты безвозвратно.',
    'new-q':'Начать новую игру? Текущий прогресс дел будет сброшен (найденные концовки сохранятся).',
    'cleared':'Сохранения очищены','started':'Новая игра начата',
    'confirm-t':'ПОДТВЕРЖДЕНИЕ','yes':'ДА','нет':'НЕТ','no':'НЕТ',
    'map-t':'Досье дел','map-s':'Прогресс расследования','close':'ЗАКРЫТЬ','restricted':'ДОСТУП ОГРАНИЧЕН','fs-enter':'Полный экран','fs-exit':'Выйти из полного экрана',
    'tut-t':'Учебник SQL','tut-s':'Полевой справочник оператора','hint-t':'Подсказка','next-case':'СЛЕДУЮЩЕЕ ДЕЛО ▶',
    'menu-intro':'Вы — архивный детектив в 2099 году. Корпорация Helix Biomed стёрла записи о катастрофе 2026 года. У вас есть старый терминал SQL и снимок их базы данных. Пишите <b>настоящие SQL-запросы</b>, чтобы вытащить правду из забытых таблиц.',
    'f1':'Реальный SQL','f1d':'Настоящий движок в браузере: SELECT, JOIN, GROUP BY, HAVING, подзапросы',
    'f2':'12 дел','f2d':'SQL-запросы + головоломки: шифр Цезаря, логическая сетка, последовательность',
    'f3':'Заговор','f3d':'Раскройте корпоративное преступление запись за записью',
    'f4':'0 серверов','f4d':'Всё в браузере. Работает офлайн. GitHub Pages ready',
    'set-lang':'Язык','set-br':'Яркость','set-snd':'Звук','set-theme':'Тема',
    'lnk-tut':'Учебник SQL ↗','lnk-about':'Об игре ↗',
  },
  en:{
    'case':'Case','score':'Score','hints':'Hints','run':'▶ RUN','hint':'HINT',
    'db':'Database','db-empty':'— no data —','res-idle':'// awaiting query',
    'res-empty':'Query not run. Write SQL and press Run.',
    'run-q':'run','clear-q':'clear','start':'▶ START STORY','tutorial':'SQL TUTORIAL · OPTIONAL',
    'cont':'▶ CONTINUE','clear':'CLEAR SAVES','new-game':'NEW GAME',
    'sc-prog-l':'Progress','sc-score-l':'Score','sc-ends-l':'Endings found',
    'cont-from':'Continue from case','of':'of','no-save':'No saves',
    'clear-q2':'Delete all saves? Case progress, score and discovered endings will be permanently lost.',
    'new-q':'Start a new game? Current case progress will be reset (discovered endings are kept).',
    'cleared':'Saves cleared','started':'New game started',
    'confirm-t':'CONFIRM','yes':'YES','no':'NO',
    'map-t':'Case Files','map-s':'Investigation progress','close':'CLOSE','restricted':'ACCESS RESTRICTED','fs-enter':'Fullscreen','fs-exit':'Exit fullscreen',
    'tut-t':'SQL Tutorial','tut-s':'Field operator guide','hint-t':'Hint','next-case':'NEXT CASE ▶',
    'menu-intro':'You are an archive detective in 2099. Helix Biomed Corp erased records of the 2026 disaster. You have an old SQL terminal and a snapshot of their database. Write <b>real SQL queries</b> to extract the truth from forgotten tables.',
    'f1':'Real SQL','f1d':'A real engine in the browser: SELECT, JOIN, GROUP BY, HAVING, subqueries',
    'f2':'12 cases','f2d':'SQL queries + puzzles: Caesar cipher, logic grid, number sequence',
    'f3':'Conspiracy','f3d':'Uncover a corporate crime record by record',
    'f4':'0 servers','f4d':'All in-browser. Works offline. GitHub Pages ready',
    'set-lang':'Language','set-br':'Brightness','set-snd':'Sound','set-theme':'Theme',
    'lnk-tut':'SQL Tutorial ↗','lnk-about':'About ↗',
  }
};
function t(k){return (I18N[State.lang]&&I18N[State.lang][k])||I18N.ru[k]||k}
function applyI18N(){
  document.querySelectorAll('[data-i]').forEach(el=>{
    const k=el.getAttribute('data-i');
    const v=t(k);
    if(v.indexOf('<')>=0) el.innerHTML=v; else el.textContent=v;
  });
}

