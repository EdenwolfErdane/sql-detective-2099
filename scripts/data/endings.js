const ENDINGS = [
  {code:'COMMIT', title:'COMMIT', color:'#00ff9c',
    body:`<p>Ты нажимаешь COMMIT. Транзакция фиксируется. Соколова А. М. остаётся в архиве — официально
    удалённой, но теперь уже и официально <b>найденной</b>. Запись попадает в публичный реестр
    Memory Commission. Helix Biomed, мёртвая семьдесят лет, получает посмертное обвинение.</p>
    <p>Правда признана. Не возвращена, не отомщена — признана. Иногда этого достаточно.</p>`,
    sub:'// признать // транзакция зафиксирована'},
  {code:'PURGE', title:'PURGE', color:'#ff4d6d',
    body:`<p>Ты выбираешь PURGE. Стираешь и запрос, и результат, и себя из лога терминала. Соколова
    А. М. остаётся тем, чем её сделала корпорация — пустым местом. Архив закрывается тихо.</p>
    <p>Может, ты решил, что прошлое не стоит будить. Может, испугался тех, кто наверху. Эхо не
    осуждает. Эхо только гаснет вместе с экраном.</p>`,
    sub:'// отпустить // тень осталась тенью'},
  {code:'ROLLBACK', title:'ROLLBACK', color:'#19d3ff',
    body:`<p>Ты нажимаешь ROLLBACK. Откатываешь транзакцию удаления — мистический, невозможный
    SQL-жест, который в 2099 умеет только архивный терминал с программой Эхо. Соколова А. М.
    возвращается в реестр со статусом <code>active</code>, как будто ночь 14 марта не наступала.</p>
    <p>Ты не вернул её к жизни. Ты вернул ей запись. В архиве Memory Commission это значит, что
    кто-то помнит — и помнит правильно. Эхо улыбается в своём коде.</p>`,
    sub:'// вернуть // один момент откатан'},
];

const TUTORIAL = `
<p style="color:var(--ink-dim);margin-bottom:14px;font-size:13px">Полевой справочник архивного детектива. Каждая глава — с примерами из снимка базы <b>Helix Biomed</b>. Собирай запрос по кирпичикам: <code>SELECT</code> → <code>FROM</code> → <code>JOIN</code> → <code>WHERE</code> → <code>GROUP BY</code> → <code>HAVING</code> → <code>ORDER BY</code> → <code>LIMIT</code>. Порядок написания именно такой, хотя логически СУБД выполняет их иначе.</p>

<h3 style="color:var(--acc);font-family:var(--mono);margin:18px 0 8px">1. SELECT — что достаём</h3>
<p><code>SELECT</code> перечисляет колонки, которые ты хочешь увидеть в ответе. Через запятую — несколько колонок, звёздочка <code>*</code> — все сразу. Псевдоним <code>AS</code> переименовывает колонку в выдаче (удобно для агрегатов и одинаковых имён из разных таблиц). <code>DISTINCT</code> убирает дубликаты строк — полезно, когда нужны уникальные значения, а не весь список.</p>
<p><code>SELECT name, salary FROM employees</code> — две колонки.<br>
<code>SELECT * FROM employees</code> — все колонки целиком.<br>
<code>SELECT DISTINCT dept_id FROM employees</code> — только уникальные отделы.<br>
<code>SELECT name AS сотрудник, salary AS оклад FROM employees</code> — псевдонимы.</p>

<h3 style="color:var(--acc);font-family:var(--mono);margin:18px 0 8px">2. WHERE — фильтр строк</h3>
<p><code>WHERE</code> оставляет только строки, удовлетворяющие условию. Сравнивать можно числа, строки и даты. Несколько условий комбинируются <code>AND</code> (и), <code>OR</code> (или), <code>NOT</code> (отрицание); <code>AND</code> связывает сильнее <code>OR</code>, поэтому скобки важны. Строки пишутся в одинарных кавычках: <code>'active'</code>, числа — без кавычек: <code>50000</code>.</p>
<p><code>WHERE status = 'active'</code> — точное равенство строк.<br>
<code>WHERE salary &gt;= 50000 AND salary &lt; 90000</code> — диапазон через AND.<br>
<code>WHERE dept_id IN (3, 7, 9)</code> — входит в список значений.<br>
<code>WHERE salary BETWEEN 40000 AND 80000</code> — включающий диапазон.<br>
<code>WHERE name LIKE '%ov%'</code> — маска: <code>%</code> любые символы, <code>_</code> один символ.<br>
<code>WHERE fired IS NULL</code> — проверка на пустоту (с NULL работают только <code>IS NULL</code>/<code>IS NOT NULL</code>, не <code>=</code>).</p>

<h3 style="color:var(--acc);font-family:var(--mono);margin:18px 0 8px">3. ORDER BY / LIMIT — порядок и объём</h3>
<p><code>ORDER BY</code> сортирует выдачу по колонке: <code>ASC</code> — по возрастанию (по умолчанию), <code>DESC</code> — по убыванию. Можно сортировать по нескольким колонкам сразу. <code>LIMIT</code> обрезает выдачу до N строк, <code>OFFSET</code> пропускает первые M — вместе они дают «постраничный» просмотр. В деле «Провал времени» это ключевой инструмент.</p>
<p><code>ORDER BY salary DESC</code> — от большего оклада к меньшему.<br>
<code>ORDER BY dept_id ASC, name ASC</code> — сначала отдел, потом имя внутри отдела.<br>
<code>ORDER BY created_at DESC LIMIT 10</code> — десять самых свежих записей.<br>
<code>LIMIT 5 OFFSET 10</code> — пропустить 10, взять следующие 5.</p>

<h3 style="color:var(--acc);font-family:var(--mono);margin:18px 0 8px">4. Агрегаты + GROUP BY + HAVING</h3>
<p>Агрегатные функции сворачивают много строк в одно значение: <code>COUNT(*)</code> — количество строк, <code>SUM(col)</code> — сумма, <code>AVG(col)</code> — среднее, <code>MIN(col)</code>/<code>MAX(col)</code> — минимум/максимум. <code>GROUP BY</code> группирует строки по значению колонки, и агрегат считается отдельно для каждой группы. <code>HAVING</code> — это «<code>WHERE</code> для групп»: фильтрует уже после агрегации, поэтому в нём можно использовать <code>COUNT(*)</code> и т.п.</p>
<p><code>SELECT COUNT(*) FROM employees</code> — всего строк.<br>
<code>SELECT dept_id, COUNT(*) AS cnt FROM employees GROUP BY dept_id</code> — штат по отделам.<br>
<code>SELECT dept_id, AVG(salary) AS avg_sal FROM employees GROUP BY dept_id ORDER BY avg_sal DESC</code> — отделы по средней зарплате.<br>
<code>SELECT dept_id, COUNT(*) AS cnt FROM employees GROUP BY dept_id HAVING COUNT(*) &gt; 2</code> — отделы, где больше двух человек.</p>

<h3 style="color:var(--acc);font-family:var(--mono);margin:18px 0 8px">5. JOIN — соединение таблиц</h3>
<p><code>JOIN</code> склеивает строки из двух таблиц по условию соответствия (обычно равенство ключей). <code>INNER JOIN</code> (или просто <code>JOIN</code>) оставляет только строки, у которых нашлась пара в обеих таблицах. <code>LEFT JOIN</code> сохраняет все строки левой таблицы, даже без пары (недостающие поля станут <code>NULL</code>). Псевдонимы таблиц (<code>employees e</code>) делают запрос короче, а <code>AS</code> для колонок — читаемее, когда из двух таблиц берутся одноимённые поля.</p>
<p><code>SELECT e.name, d.name AS dept<br>FROM employees e<br>JOIN departments d ON e.dept_id = d.id</code> — имя сотрудника и его отдел.<br>
<code>SELECT e.name, a.action, a.ts<br>FROM employees e<br>LEFT JOIN access_log a ON e.id = a.emp_id<br>WHERE a.id IS NULL</code> — сотрудники без записей в журнале (LEFT JOIN + IS NULL).</p>

<h3 style="color:var(--acc);font-family:var(--mono);margin:18px 0 8px">6. Подзапросы — запрос внутри запроса</h3>
<p>Подзапрос — это <code>SELECT</code>, вложенный в другой запрос: он возвращает значение или набор значений, которые использует внешний запрос. Скалярный подзапрос возвращает одно значение (сравнивай через <code>=</code>, <code>&gt;</code>). Подзапрос с <code>IN</code> возвращает список. <code>EXISTS</code> проверяет наличие хоть одной строки без передачи самих значений. Подзапросы читаются логично, но часто переписываются на <code>JOIN</code> ради скорости.</p>
<p><code>SELECT name FROM employees<br>WHERE dept_id IN (SELECT id FROM departments WHERE project='HELIOS-X')</code> — кто работал над HELIOS-X.<br>
<code>SELECT name, salary FROM employees<br>WHERE salary &gt; (SELECT AVG(salary) FROM employees)</code> — выше среднего по базе.</p>

<h3 style="color:var(--warn);font-family:var(--mono);margin:18px 0 8px">7. Безопасность: SQL-инъекция</h3>
<p>Инъекция — это когда чужой текст становится частью твоего SQL-кода. Если подставить ввод пользователя прямо в строку запроса, строка вроде <code>' OR '1'='1</code> размыкает кавычку и превращает условие в всегда-истинное, <code>--</code> обрезает остаток запроса, <code>;</code> позволяет дописать новую команду. Защита — <b>параметризованные запросы</b>: данные передаются отдельно от кода через <code>?</code>-плейсхолдеры и никогда не интерпретируются как SQL. В деле «Инъекция» ты увидишь атаку изнутри.</p>
<p>❌ <code>"SELECT * FROM users WHERE name='" + input + "'"</code> — конкатенация, опасно.<br>
✅ <code>SELECT * FROM users WHERE name = ?</code> с параметром <code>input</code> — данные изолированы.<br>
Тревожные признаки во вводе: одиночная кавычка <code>'</code>, <code>--</code>, <code>;</code>, <code>UNION</code>, <code>OR 1=1</code>.</p>

<h3 style="color:var(--acc2);font-family:var(--mono);margin:18px 0 8px">Как играть в этом терминале</h3>
<p>В режиме <b>БЛОКИ</b> запрос собирается из готовых плиток в палитре — перетаскивай их в зону сборки и компонуй по порядку выше. В режиме <b>ЭКСПЕРТ</b> (кнопка в шапке) пишешь SQL руками в редакторе. Если застрял — нажми «Подсказка»: она ведёт по уровням, от намёка к готовому ответу. Ошибки валидатора подсказывают, чего не хватает — например, «ожидалось 7 строк» значит, что фильтр отсеял лишнее или <code>JOIN</code> потерял пары. Проверить структуру таблиц можно в панели базы слева.</p>
`;

/* ui.js — вся DOM-логика ECHO://QUERY */

