/* Дело 04 — mission + VN script (вынесено из общих данных) */
'use strict';

const CASE_m4 = {
  id:'m4', code:'Дело 04', title:'СВЯЗИ', cls:'JOIN',
  points:180,
  story:`<p>Отдел 7 — <b>Bio-Synthesis</b>. Его проект в реестре отделов называется <code>HELIOS-X</code>.
    То самое имя, которое мелькало в каждой второй удалённой записи. Соединим две таблицы: сотрудников
    и отделы. Только так имя человека привяжется к имени проекта.</p>
    <p class="narr">Эхо // В реляционных базах правда живёт не в одной таблице, а на стыке двух.
    JOIN — это мост. Перейдёшь по нему — увидишь, кто стоит за проектом.</p>
    <p>Выведи имена сотрудников отдела 7 и название их отдела (колонку назови <code>dept</code>).
    Соедини <code>employees</code> и <code>departments</code> по <code>dept_id = id</code>, а затем
    отфильтруй тех, чей проект — <code>'HELIOS-X'</code>.</p>`,
  objective:'Вывести e.name и d.name AS dept для сотрудников проекта HELIOS-X. JOIN employees e и departments d ON e.dept_id = d.id, WHERE d.project = \'HELIOS-X\'.',
  tables:['employees','departments'],
  starter:"SELECT e.name, d.name AS dept FROM employees e JOIN departments d ON e.dept_id = d.id",
  hints:[
    {label:'УРОВЕНЬ 1',text:`<code>JOIN departments d ON e.dept_id = d.id</code> соединяет строки двух таблиц, где значения совпадают. Буквы e и d — короткие псевдонимы таблиц.`},
    {label:'УРОВЕНЬ 2',text:`После JOIN добавь условие: <code>WHERE d.project = 'HELIOS-X'</code>. Это оставит только сотрудников нужного проекта.`},
    {label:'УРОВЕНЬ 3',text:`Готовый ответ: <code>SELECT e.name, d.name AS dept FROM employees e JOIN departments d ON e.dept_id = d.id WHERE d.project = 'HELIOS-X'</code>`,code:true},
  ],
  validate(res){
    return matchResult(res,['name','dept'],[['Mira Chen','Bio-Synthesis'],['Karlsten E.','Bio-Synthesis'],['Reyes J.','Bio-Synthesis']]);
  },
  echo:'Трое. Мира Чен, Карльстен, Рейес. Все — HELIOS-X. Мира Чен — одна из пропавших. Совпадение тает, как туман над серверной.',
  successMsg:'Трое сотрудников HELIOS-X: <b>Mira Chen</b>, <b>Karlsten E.</b>, <b>Reyes J.</b>',
};

const VN_m4 = [
  {sp:'echo',scene:'lab',show:['echo','det'],pos:{echo:'left',det:'right'},text:'Отдел 7 — Bio-Synthesis. Трое на бюджет в двенадцать с половиной миллионов. Аномалия.'},
  {sp:'det',text:'Что за проект у седьмого отдела?'},
  {sp:'echo',text:'В реестре отделов он называется <code>HELIOS-X</code>. То самое имя, которое мелькало в каждой второй удалённой записи.'},
  {sp:'det',text:'HELIOS-X. Слышу — и холодно. Соедини сотрудников и отделы. Хочу видеть, кто стоит за этим именем.'},
  {sp:'echo',mood:{echo:'default'},text:'В реляционных базах правда живёт не в одной таблице, а на стыке двух. <code>JOIN</code> — это мост. Перейдёшь по нему — увидишь, кто стоит за проектом.'},
  {sp:'narr',text:'<b>Задача:</b> вывести <code>e.name</code> и <code>d.name AS dept</code> для сотрудников проекта HELIOS-X. <code>JOIN employees e</code> и <code>departments d ON e.dept_id = d.id</code>, <code>WHERE d.project = \'HELIOS-X\'</code>.'},
  {sp:'narr',choice:[{t:'▸ Начать расследование'}]},
];
