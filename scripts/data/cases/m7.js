/* Дело 07 — mission + VN script (вынесено из общих данных) */
'use strict';

const CASE_m7 = {
  id:'m7', code:'Дело 07', title:'СТЕКЛО ПАМЯТИ', cls:'Subqueries',
  points:220,
  story:`<p>Тот же вопрос, что в деле 04 — кто работает в отделе HELIOS-X — но теперь его задают иначе.
    Ревизор из 2099 не доверяет JOIN’ам: он хочет видеть вложенный запрос. <b>Подзапрос</b> — это
    вопрос внутри вопроса: «дай мне сотрудников, чей dept_id входит в множество, которое я вычислю
    отдельно».</p>
    <p class="narr">Эхо // Подзапрос — это зеркало внутри зеркала. Сначала база отвечает на внутренний
    вопрос, потом подставляет ответ во внешний. Так рождаются двусмысленности — и так они разрешаются.</p>
    <p>Выведи <code>name</code> из <code>employees</code>, где <code>dept_id IN</code> (... подзапрос:
    выбрать id из departments, где project = 'HELIOS-X'). Тот же результат, что в деле 04 — но иной путь.</p>`,
  objective:'Вывести name сотрудников, чей dept_id IN (SELECT id FROM departments WHERE project = \'HELIOS-X\').',
  tables:['employees','departments'],
  starter:"SELECT name FROM employees WHERE dept_id IN (",
  hints:[
    {label:'УРОВЕНЬ 1',text:`<code>IN (SELECT ...)</code> проверяет, входит ли значение во множество, которое возвращает подзапрос в скобках.`},
    {label:'УРОВЕНЬ 2',text:`Подзапрос возвращает id нужных отделов: <code>SELECT id FROM departments WHERE project = 'HELIOS-X'</code>.`},
    {label:'УРОВЕНЬ 3',text:`Готовый ответ: <code>SELECT name FROM employees WHERE dept_id IN (SELECT id FROM departments WHERE project = 'HELIOS-X')</code>`,code:true},
  ],
  validate(res){
    return matchResult(res,['name'],[['Mira Chen'],['Karlsten E.'],['Reyes J.']]);
  },
  echo:'Те же трое. Подзапрос подтвердил то, что JOIN уже показал. В хорошо спроектированной базе правду можно добыть разными путями — и если пути сходятся, значит, ложь где-то рядом с тем, кто пути перекрыл.',
  successMsg:'Подзапрос подтверждает: Mira Chen, Karlsten E., Reyes J. — HELIOS-X.',
};

const VN_m7 = [
  {sp:'echo',scene:'memory',show:['echo','det'],pos:{echo:'left',det:'right'},text:'Три письма. Одно — явная инъекция «admin\'-- bypass». Другое — «nothing to see here\'--». Третье попало под фильтр случайно.'},
  {sp:'det',text:'Кто-то влез в шлюз. А потом чистильщик затёр следы. Но тот же вопрос — кто работает в HELIOS-X — теперь ревизор хочет задать иначе.'},
  {sp:'echo',text:'Ревизор 2099-го не доверяет JOIN’ам. Он хочет видеть вложенный запрос. <b>Подзапрос</b> — вопрос внутри вопроса: «дай мне сотрудников, чей dept_id входит в множество, которое я вычислю отдельно».'},
  {sp:'narr',text:'Стекло памяти треснуло. Из щели — голос. Не Эхо, не система. Чужой, дроблый, как битый звук.'},
  {sp:'mira',show:['mira'],pos:{mira:'center'},mood:{mira:'sad'},text:'…они знают… что ты знаешь… спрячь старый вариант… до рассвета…'},
  {sp:'det',mood:{det:'default'},text:'Мира Чен. Она здесь. В памяти стекла.'},
  {sp:'echo',mood:{echo:'sad'},text:'Она оставила это перед тем, как исчезнуть. Подзапрос — её последний жест: заглянуть внутрь, пока снаружи ещё не вычистили. Сделай то же. Тот же результат, что в деле 4 — но иной путь.'},
  {sp:'narr',text:'<b>Задача:</b> вывести <code>name</code> из <code>employees</code>, где <code>dept_id IN (SELECT id FROM departments WHERE project = \'HELIOS-X\')</code>.'},
  {sp:'narr',choice:[{t:'▸ Начать расследование'}]},
];
