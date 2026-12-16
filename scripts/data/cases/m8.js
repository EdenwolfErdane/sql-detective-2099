/* Дело 08 — mission + VN script (вынесено из общих данных) */
'use strict';

const CASE_m8 = {
  id:'m8', code:'Дело 08', title:'ОКОН ВРЕМЕНИ', cls:'JOIN + AND',
  points:240,
  story:`<p>Последний фрагмент. Соколова А. М. была нанята 14 марта 2024 года. Ровно через два года,
    14 марта 2026-го, она была удалена, а её теневая копия — вычищена. Не случайность — ритуал.
    Соедини <code>employees</code> и <code>audit_log</code> по имени, найди удалённую сотрудницу и
    её последнее действие <code>PURGE</code>. Это последняя запись, которую корпорация не успела
    дотереть.</p>
    <p class="narr">Эхо // Ты держишь в руках не запись. Ты держишь решение. Всё, что мы вытащили,
    сейчас станет одним ответом. А потом — тебе решать, что с этим ответом делать.</p>
    <p>Выведи <code>e.name</code> и <code>a.action</code>, соединив <code>employees e</code> и
    <code>audit_log a</code> по <code>e.name = a.target</code>, где <code>e.status='deleted'</code>
    и <code>a.action='PURGE'</code>. А затем… выбери, чем закончится расследование.</p>`,
  objective:'Вывести e.name и a.action: JOIN employees e и audit_log a ON e.name=a.target, WHERE e.status=\'deleted\' AND a.action=\'PURGE\'.',
  tables:['employees','audit_log'],
  starter:"SELECT e.name, a.action FROM employees e JOIN audit_log a ON e.name = a.target WHERE e.status = 'deleted' AND ",
  hints:[
    {label:'УРОВЕНЬ 1',text:`<code>JOIN audit_log a ON e.name = a.target</code> соединяет сотрудника с записями аудита, где фигурирует его имя.`},
    {label:'УРОВЕНЬ 2',text:`Нужны два условия: <code>e.status = 'deleted'</code> и <code>a.action = 'PURGE'</code>. Соединяются словом AND.`},
    {label:'УРОВЕНЬ 3',text:`Готовый ответ: <code>SELECT e.name, a.action FROM employees e JOIN audit_log a ON e.name = a.target WHERE e.status = 'deleted' AND a.action = 'PURGE'</code>`,code:true},
  ],
  validate(res){
    return matchResult(res,['name','action'],[['Sokolova A.M.','PURGE']]);
  },
  echo:'Соколова А. М. PURGE. Один человек — одна строка — одна точка, где корпорация решила, что её не было. Но PURGE — это конец одной истории и начало другой. Деньги, которые ушли вслед за человеком, всё ещё где-то в системе. Иди по их следу.',
  successMsg:'Финальная запись: <b>Sokolova A.M.</b> → <b>PURGE</b>. Но это не конец — только дверь.',
};

const VN_m8 = [
  {sp:'echo',scene:'server',show:['echo','det'],pos:{echo:'left',det:'right'},mood:{echo:'sad'},text:'Те же трое. Подзапрос подтвердил то, что JOIN уже показал. Если пути сходятся — ложь где-то рядом с тем, кто пути перекрыл.'},
  {sp:'det',text:'Последний фрагмент. Соколова А. М. Нанята 14 марта 2024-го. Ровно через два года удалена. Ровно через два года — PURGE.'},
  {sp:'echo',text:'Не случайность. Ритуал. Соедини <code>employees</code> и <code>audit_log</code> по имени, найди удалённую сотрудницу и её последнее действие <code>PURGE</code>.'},
  {sp:'sys',text:'<code>⚠ НЕСАНКЦИОНИРОВАННЫЙ ДОСТУП // присутствие в архиве обнаружено // контрмера: перехват сессии</code>'},
  {sp:'ceo',show:['ceo'],pos:{ceo:'center'},mood:{ceo:'angry'},text:'Ты копаешься в моём архиве, оператор. В моём. Я семьдесят лет держал его закрытым — а ты за полчаса вскрыл всё.'},
  {sp:'det',mood:{det:'default'},text:'Восс. Генеральный директор Helix Biomed. Мёртвый семьдесят лет, а всё ещё командует из снимка.'},
  {sp:'ceo',text:'Соколова сама себя удалила. Шизофрения, бред о HELIOS-X, угроза.data. Я её не трогал. Закрой терминал — и забудем.'},
  {sp:'echo',mood:{echo:'angry'},text:'Он лжёт. Журнал <code>audit_log</code> хранит исполнителя PURGE — и это не «Соколова», это <code>root</code>. Проверь JOIN.'},
  {sp:'det',choice:[
    {t:'«Ты лжёшь, Восс. Я видел PURGE от root.»', go:9},
    {t:'«А если ты прав? Может, она сама…»', go:12},
  ]},
  /* — ветвь A — */
  {sp:'det',mood:{det:'angry'},text:'Ты лжёшь, Восс. Я видел PURGE от root. Не от пользователя, не от неё.'},
  {sp:'ceo',mood:{ceo:'angry'},text:'Глупец. Ты не понимаешь, что вскрываешь. Это не дело — это дверь, которую нельзя открывать.'},
  {sp:'echo',text:'Он пытается тебя остановить — значит, ты у цели. Соедини таблицы. Пусть база скажет то, что он боится.',choice:[{t:'▸ Начать расследование', go:14}]},
  /* — ветвь B — */
  {sp:'det',text:'А если ты прав? Может, Соколова и правда сама…'},
  {sp:'echo',mood:{echo:'sad'},text:'Тогда посмотри сам. Соедини employees и audit_log по имени. Если Восс прав — PURGE не всплывёт. Если я права — всплывёт. База не лжёт, оператор. Лжёт Восс.',choice:[{t:'▸ Начать расследование', go:14}]},
  /* — общий финал — */
  {sp:'narr',text:'<b>Задача:</b> вывести <code>e.name</code> и <code>a.action</code>: <code>JOIN employees e</code> и <code>audit_log a ON e.name=a.target</code>, <code>WHERE e.status=\'deleted\' AND a.action=\'PURGE\'</code>.',choice:[{t:'▸ Начать расследование'}]},
];
