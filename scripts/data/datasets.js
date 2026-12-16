'use strict';

/* ============================================================
 * ECHO://QUERY — datasets.js
 * Корпоративная база Helix Biomed (снимок 2026-03-14)
 * + таблицы для дел m9–m12 (транзакции, меморандумы)
 * ============================================================ */

const CORP = {
  employees:{
    cols:['id','name','dept_id','status','salary','hired','clearance'],
    rows:[
      {id:1,name:'Sokolova A.M.',dept_id:3,status:'deleted',salary:42000,hired:'2024-03-14',clearance:4},
      {id:2,name:'Volkov D.K.',dept_id:3,status:'active',salary:51000,hired:'2024-11-02',clearance:3},
      {id:3,name:'Mira Chen',dept_id:7,status:'missing',salary:38000,hired:'2025-01-19',clearance:5},
      {id:4,name:'Karlsten E.',dept_id:7,status:'active',salary:67000,hired:'2023-08-30',clearance:2},
      {id:5,name:'Yusuf O.',dept_id:null,status:'terminated',salary:29000,hired:'2024-06-11',clearance:1},
      {id:6,name:'Orlova V.',dept_id:9,status:'missing',salary:44000,hired:'2025-02-03',clearance:4},
      {id:7,name:'Reyes J.',dept_id:7,status:'active',salary:72000,hired:'2023-04-22',clearance:6},
    ]
  },
  departments:{
    cols:['id','name','project','budget'],
    rows:[
      {id:3,name:'Archive Recovery',project:'ECHO',budget:800000},
      {id:7,name:'Bio-Synthesis',project:'HELIOS-X',budget:12500000},
      {id:9,name:'Security',project:'WATCHDOG',budget:2400000},
      {id:12,name:'Black Site',project:null,budget:99000000},
    ]
  },
  projects:{
    cols:['code','name','status','classified'],
    rows:[
      {code:'ECHO',name:'Echo Program',status:'active',classified:0},
      {code:'HELIOS-X',name:'Helios Experiment',status:'active',classified:1},
      {code:'WATCHDOG',name:'Internal Security',status:'active',classified:0},
    ]
  },
  audit_log:{
    cols:['id','ts','actor','action','target','note'],
    rows:[
      {id:1,ts:'2026-03-14 09:12',actor:'admin',action:'INSERT',target:'Sokolova A.M.',note:'new hire registered'},
      {id:2,ts:'2026-03-14 14:33',actor:'admin',action:'UPDATE',target:'Sokolova A.M.',note:'clearance raised to 4'},
      {id:3,ts:'2026-03-14 18:01',actor:'???',action:'DELETE',target:'Sokolova A.M.',note:'REDACTED'},
      {id:4,ts:'2026-03-15 02:44',actor:'root',action:'PURGE',target:'Sokolova A.M.',note:'shadow copy wiped'},
    ]
  },
  emails:{
    cols:['id','ts','sender','recipient','subject'],
    rows:[
      {id:1,ts:'2026-03-13 22:10',sender:'mira.chen@helix',recipient:'ceo@helix',subject:'warning: sample B-7 unstable'},
      {id:2,ts:'2026-03-14 01:55',sender:'ceo@helix',recipient:'all@helix',subject:'all hands - helios lockdown'},
      {id:3,ts:'2026-03-14 03:20',sender:"x' OR '1'='1",recipient:'admin',subject:"admin'-- bypass"},
      {id:4,ts:'2026-03-14 11:40',sender:'legal@helix',recipient:'board@helix',subject:'Q1 review -- pending signoff'},
      {id:5,ts:'2026-03-15 09:00',sender:'nobody@helix',recipient:'archive@helix',subject:"nothing to see here'--"},
    ]
  },
  /* === новые таблицы для дел m9–m12 === */
  transactions:{
    cols:['id','ts','from_dept','to_acct','amount','flag'],
    rows:[
      {id:1, ts:'2026-03-12 11:00', from_dept:7,  to_acct:'OFFSHORE-17', amount: 850000,  flag:'review'},
      {id:2, ts:'2026-03-12 22:30', from_dept:7,  to_acct:'OFFSHORE-17', amount: 1200000, flag:'review'},
      {id:3, ts:'2026-03-13 03:15', from_dept:7,  to_acct:'SHELL-9',     amount: 5400000, flag:'audit'},
      {id:4, ts:'2026-03-13 09:40', from_dept:3,  to_acct:'VENDOR-22',   amount: 80000,   flag:'ok'},
      {id:5, ts:'2026-03-13 14:20', from_dept:7,  to_acct:'OFFSHORE-17', amount: 980000,  flag:'review'},
      {id:6, ts:'2026-03-14 01:00', from_dept:7,  to_acct:'SHELL-9',     amount: 4300000, flag:'audit'},
      {id:7, ts:'2026-03-14 04:10', from_dept:9,  to_acct:'VENDOR-5',    amount: 220000,  flag:'ok'},
      {id:8, ts:'2026-03-14 17:55', from_dept:12, to_acct:'BLACK-1',     amount: 50000000, flag:'classified'},
    ]
  },
  memos:{
    cols:['id','ts','author','subject','body'],
    rows:[
      {id:1, ts:'2026-03-10 08:00', author:'ceo@helix',      subject:'Q1 strategy',  body:'Wkh surmhfw lv uhdgb. Phhw ph dw vhuyhu urrp P-B zkhq wkh forfn vwulnhv wkuhh.'},
      {id:2, ts:'2026-03-13 21:30', author:'ceo@helix',      subject:'private',      body:'L nqrz lw qhyhu kdsshqhg. Wkuuh vwrulhv ehorz pdlq wurmdq.'},
      {id:3, ts:'2026-03-14 02:00', author:'mira.chen@helix',subject:'help',         body:'Wkhb nqrz brx nqrz. Uxq wkh rog yduldqw grzq ehiruh gdzq.'},
    ]
  }
};

// Helper: сравнение результата запроса с ожидаемым
function matchResult(res, expCols, expRows, opts){
  opts=opts||{};
  if(!res||!res.cols) return {ok:false,msg:'Запрос вернул пустой результат.'};
  const gotCols=res.cols.map(c=>(c.name||'').toLowerCase());
  for(const c of expCols){
    if(!gotCols.includes(String(c).toLowerCase()))
      return {ok:false,msg:'В результате нет колонки «'+c+'». Нужные колонки: '+expCols.join(', ')+'.'};
  }
  const proj=res.rows.map(r=>{
    const o=[];
    for(const c of expCols){
      const k=Object.keys(r).find(kk=>kk.toLowerCase()===String(c).toLowerCase());
      o.push(k?(r[k]==null?null:r[k]):undefined);
    }
    return o;
  });
  const norm=a=>JSON.stringify(a.map(v=>v===undefined?null:v));
  if(opts.ordered){
    if(proj.length!==expRows.length)
      return {ok:false,msg:'Ожидалось строк: '+expRows.length+', получено: '+proj.length+'.'};
    for(let i=0;i<expRows.length;i++)
      if(norm(proj[i])!==norm(expRows[i]))
        return {ok:false,msg:'Строка '+(i+1)+' не совпадает. Проверьте ORDER BY и условие.'};
    return {ok:true};
  }
  const got=proj.map(norm).sort();
  const exp=expRows.map(norm).sort();
  if(got.length!==exp.length)
    return {ok:false,msg:'Ожидалось строк: '+exp.length+', получено: '+got.length+'. Перепроверьте WHERE.'};
  for(let i=0;i<got.length;i++)
    if(got[i]!==exp[i]) return {ok:false,msg:'Состав строк не совпадает. Проверьте условие отбора.'};
  return {ok:true};
}

