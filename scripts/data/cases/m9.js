/* Дело 09 — mission + VN script (вынесено из общих данных) */
'use strict';

const CASE_m9 = {
  id:'m9', code:'Дело 09', title:'ПОРОГ', cls:'GROUP BY + HAVING',
  points:220,
  story:`<p>Эхо развернула финансовый поток отдела 7 — Bio-Synthesis. Восемь транзакций за трое суток.
    Три офшорных счёта. Один «classified» на 50 миллионов в отдел 12, которого официально не существует.
    Но ревизор 2099 года не интересуется отдельными строками — он ищет <b>порог</b>: отделы, из которых
    суммарно ушло больше миллиона.</p>
    <p class="narr">Эхо // WHERE фильтрует строки. HAVING фильтрует группы. Это два разных фильтра,
    на двух разных уровнях. Где WHERE не достаёт — достаёт HAVING.</p>
    <p>Сгруппируй транзакции по <code>from_dept</code>, посчитай <code>SUM(amount)</code> как <code>total</code>,
    и оставь только те отделы, у которых <code>total &gt; 1000000</code>. Используй <code>HAVING</code> —
    фильтр для агрегатов. Это порог, за которым начинается преступление.</p>`,
  objective:'Вывести from_dept и SUM(amount) AS total, сгруппировав по from_dept, оставив только total > 1000000 через HAVING.',
  tables:['transactions'],
  starter:"SELECT from_dept, SUM(amount) AS total FROM transactions GROUP BY from_dept ",
  hints:[
    {label:'УРОВЕНЬ 1',text:`<code>HAVING</code> пишется после <code>GROUP BY</code>. Условие: <code>HAVING SUM(amount) > 1000000</code>. В HAVING можно использовать агрегатные функции — в WHERE нельзя.`},
    {label:'УРОВЕНЬ 2',text:`Полный запрос: <code>SELECT from_dept, SUM(amount) AS total FROM transactions GROUP BY from_dept HAVING SUM(amount) > 1000000</code>. Заметь: в HAVING повторяется <code>SUM(amount)</code>, а не псевдоним <code>total</code>.`},
    {label:'УРОВЕНЬ 3',text:`Готовый ответ: <code>SELECT from_dept, SUM(amount) AS total FROM transactions GROUP BY from_dept HAVING SUM(amount) > 1000000</code>`,code:true},
  ],
  validate(res){
    return matchResult(res,['from_dept','total'],[[7,12730000],[12,50000000]]);
  },
  echo:'Два отдела прошли порог: 7 (Bio-Synthesis, 12.73 млн) и 12 (Black Site, 50 млн). Двенадцать не существует в реестре. Но деньги туда идут. И CEO знал об этом — у нас есть его меморандумы. Зашифрованные.',
  successMsg:'Преступные потоки: <b>отдел 7</b> (12.73 млн) и <b>отдел 12</b> (50 млн, Black Site).',
};

const VN_m9 = [
  {sp:'echo',scene:'vault',show:['echo','det'],pos:{echo:'left',det:'right'},text:'Соколова А. М. PURGE. Один человек — одна строка — одна точка, где корпорация решила, что её не было.'},
  {sp:'det',text:'Но PURGE — конец одной истории и начало другой. Деньги, которые ушли вслед за человеком, всё ещё в системе.'},
  {sp:'echo',text:'Финансовый поток отдела 7 — Bio-Synthesis. Восемь транзакций за трое суток. Три офшорных счёта. Один «classified» на пятьдесят миллионов в отдел 12, которого официально не существует.'},
  {sp:'det',text:'Пятьдесят миллионов в несуществующий отдел.'},
  {sp:'echo',mood:{echo:'angry'},text:'Но ревизор 2099 не интересуется отдельными строками. Он ищет <b>порог</b>: отделы, из которых суммарно ушло больше миллиона.'},
  {sp:'det',text:'WHERE фильтрует строки. HAVING — группы.'},
  {sp:'echo',text:'Два разных фильтра, на двух уровнях. Где WHERE не достаёт — достаёт HAVING. Это порог, за которым начинается преступление.'},
  {sp:'narr',text:'<b>Задача:</b> вывести <code>from_dept</code> и <code>SUM(amount) AS total</code>, сгруппировав по <code>from_dept</code>, оставив только <code>total &gt; 1000000</code> через <code>HAVING</code>.'},
  {sp:'narr',choice:[{t:'▸ Начать расследование'}]},
];
