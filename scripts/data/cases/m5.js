/* Дело 05 — mission + VN script (вынесено из общих данных) */
'use strict';

const CASE_m5 = {
  id:'m5', code:'Дело 05', title:'ПРОВАЛ ВРЕМЕНИ', cls:'ORDER BY',
  points:160,
  story:`<p>14 марта 2026 года. Журнал аудита <code>audit_log</code> хранит четыре записи о судьбе
    Соколовой А. М. — INSERT, UPDATE, DELETE и PURGE. Но записаны они не по порядку: архив
    перемешал их, как колоду. Чтобы понять, что произошло, нужно восстановить хронологию по
    меткам времени <code>ts</code>.</p>
    <p class="narr">Эхо // Время в базе данных — это не физическое время, это порядок записей.
    Кто-то нарушил порядок. Значит, кто-то не хотел, чтобы мы прочитали историю подряд.</p>
    <p>Выведи <code>actor</code> и <code>action</code> из <code>audit_log</code>, отсортировав по
    <code>ts</code> по возрастанию. Прочти получившуюся цепочку — и увидь, где она рвётся.</p>`,
  objective:'Вывести actor и action из audit_log, отсортированные по ts ASC.',
  tables:['audit_log'],
  starter:"SELECT actor, action FROM audit_log ",
  hints:[
    {label:'УРОВЕНЬ 1',text:`Сортировка задаётся в конце запроса: <code>ORDER BY ts ASC</code>. ASC — по возрастанию, DESC — по убыванию.`},
    {label:'УРОВЕНЬ 2',text:`Можно сортировать по нескольким колонкам через запятую. Здесь хват одной: <code>ORDER BY ts ASC</code>.`},
    {label:'УРОВЕНЬ 3',text:`Готовый ответ: <code>SELECT actor, action FROM audit_log ORDER BY ts ASC</code>`,code:true},
  ],
  validate(res){
    return matchResult(res,['actor','action'],[['admin','INSERT'],['admin','UPDATE'],['???','DELETE'],['root','PURGE']],{ordered:true});
  },
  echo:'Вот она, трещина. 18:01 — DELETE, исполнитель «???». Не пользователь, не система — три вопросительных знака. Так подписывается только автомат-чистильщик, запущенный извне. А в 02:44 — root, PURGE. Теневую копию стёрли.',
  successMsg:'Хронология восстановлена. В 18:01 — DELETE от «???», в 02:44 — PURGE от root.',
};

const VN_m5 = [
  {sp:'echo',scene:'server',show:['echo','det'],pos:{echo:'left',det:'right'},mood:{echo:'sad'},text:'Трое. Мира Чен, Карльстен, Рейес. Все — HELIOS-X. Мира Чен — одна из пропавших. Совпадение тает, как туман над серверной.'},
  {sp:'det',text:'Значит, идём во время. Журнал аудита <code>audit_log</code> — там следы судьбы Соколовой А. М.'},
  {sp:'echo',text:'14 марта 2026 года. Четыре записи: INSERT, UPDATE, DELETE и PURGE. Но архив перемешал их, как колоду.'},
  {sp:'det',mood:{det:'angry'},text:'Кто-то нарушил порядок записей.'},
  {sp:'echo',text:'Значит, кто-то не хотел, чтобы мы прочитали историю подряд. Восстанови хронологию по меткам <code>ts</code>. Прочти цепочку — и увидь, где она рвётся.'},
  {sp:'narr',text:'<b>Задача:</b> вывести <code>actor</code> и <code>action</code> из <code>audit_log</code>, отсортировав по <code>ts ASC</code>.'},
  {sp:'narr',choice:[{t:'▸ Начать расследование'}]},
];
