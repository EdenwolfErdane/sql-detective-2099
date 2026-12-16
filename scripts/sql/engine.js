/* ============ SQL-ДВИЖОК (встраивается из протестированного модуля) ============ */
// ============ ТОКЕНАЙЗЕР ============
const KEYWORDS = new Set([
  'SELECT','FROM','WHERE','JOIN','INNER','LEFT','RIGHT','OUTER','ON',
  'GROUP','BY','HAVING','ORDER','ASC','DESC','LIMIT','AS','AND','OR','NOT',
  'IN','IS','NULL','LIKE','BETWEEN','DISTINCT','COUNT','SUM','AVG','MIN','MAX',
  'OFFSET'
]);
const AGG = new Set(['COUNT','SUM','AVG','MIN','MAX']);

function tokenize(sql){
  const toks=[]; let i=0; const n=sql.length;
  const isIdStart=c=>/[A-Za-z_]/.test(c);
  const isId=c=>/[A-Za-z0-9_]/.test(c);
  const isDigit=c=>/[0-9]/.test(c);
  while(i<n){
    const c=sql[i];
    if(c===' '||c==='\t'||c==='\n'||c==='\r'){i++;continue}
    // комментарии
    if(c==='-'&&sql[i+1]==='-'){
      while(i<n&&sql[i]!=='\n')i++; continue;
    }
    if(c==='/'&&sql[i+1]==='*'){
      i+=2; while(i<n&&!(sql[i]==='*'&&sql[i+1]==='/'))i++; i+=2; continue;
    }
    // строки
    if(c==="'"||c==='"'){
      const q=c; i++; let s='';
      while(i<n&&sql[i]!==q){ if(sql[i]==='\\'&&i+1<n){s+=sql[i+1];i+=2;continue} s+=sql[i]; i++; }
      i++; toks.push({t:'str',v:s}); continue;
    }
    // числа
    if(isDigit(c)||(c==='.'&&isDigit(sql[i+1]))){
      let s=''; let dot=false;
      while(i<n&&(isDigit(sql[i])||sql[i]==='.')){
        if(sql[i]==='.'){if(dot)break;dot=true} s+=sql[i]; i++;
      }
      toks.push({t:'num',v:parseFloat(s)}); continue;
    }
    // идентификаторы / ключевые слова
    if(isIdStart(c)){
      let s=''; while(i<n&&isId(sql[i])){s+=sql[i];i++}
      const up=s.toUpperCase();
      if(KEYWORDS.has(up)) toks.push({t:'kw',v:up});
      else toks.push({t:'id',v:s});
      continue;
    }
    // пунктуация и операторы
    const two=sql.substr(i,2);
    if(two==='<='){toks.push({t:'op',v:'<='});i+=2;continue}
    if(two==='>='){toks.push({t:'op',v:'>='});i+=2;continue}
    if(two==='<>'){toks.push({t:'op',v:'<>'});i+=2;continue}
    if(two==='!='){toks.push({t:'op',v:'<>'});i+=2;continue}
    if('=<>'.includes(c)){toks.push({t:'op',v:c});i++;continue}
    if('(),.*;'.includes(c)){toks.push({t:'p',v:c});i++;continue}
    throw new SQLError('Неизвестный символ: «'+c+'»', i);
  }
  return toks;
}

function SQLError(msg,pos){const e=new Error(msg);e.sqlPos=pos;e.isSql=true;return e}

// ============ ПАРСЕР ============
function Parser(toks){this.toks=toks;this.i=0}
Parser.prototype={
  peek(){return this.toks[this.i]},
  next(){return this.toks[this.i++]},
  atEnd(){return this.i>=this.toks.length},
  isKw(v){const t=this.peek();return t&&t.t==='kw'&&t.v===v},
  eatKw(v){if(this.isKw(v)){this.i++;return true}return false},
  expectKw(v){if(!this.eatKw(v))throw new SQLError('Ожидалось '+v)},
  isP(v){const t=this.peek();return t&&t.t==='p'&&t.v===v},
  eatP(v){if(this.isP(v)){this.i++;return true}return false},
  expectP(v){if(!this.eatP(v))throw new SQLError('Ожидалось «'+v+'»')},

  parseQuery(){
    // подзапрос в скобках возвращает select-узел
    if(this.isP('(')){this.i++; const q=this.parseSelect(); this.expectP(')'); return q}
    return this.parseSelect();
  },

  parseSelect(){
    this.expectKw('SELECT');
    const distinct=this.eatKw('DISTINCT');
    const cols=this.parseSelectList();
    this.expectKw('FROM');
    const from=this.parseTableRef();
    const joins=[];
    while(this.isKw('JOIN')||this.isKw('INNER')||this.isKw('LEFT')||this.isKw('RIGHT')||this.isKw('OUTER')){
      let type='INNER';
      if(this.eatKw('LEFT')){type='LEFT';this.eatKw('OUTER');}
      else if(this.eatKw('RIGHT')){type='RIGHT';this.eatKw('OUTER');}
      else if(this.eatKw('INNER')){type='INNER';}
      this.expectKw('JOIN');
      const t=this.parseTableRef();
      this.expectKw('ON');
      const on=this.parseExpr();
      joins.push({type,table:t,on});
    }
    let where=null;
    if(this.eatKw('WHERE')) where=this.parseExpr();
    let group=null;
    if(this.eatKw('GROUP')){
      this.expectKw('BY');
      group=this.parseExprList();
    }
    let having=null;
    if(this.eatKw('HAVING')) having=this.parseExpr();
    let order=null;
    if(this.eatKw('ORDER')){
      this.expectKw('BY');
      order=[];
      do{
        const e=this.parseExpr();
        let dir='ASC';
        if(this.eatKw('ASC'))dir='ASC';
        else if(this.eatKw('DESC'))dir='DESC';
        order.push({e,dir});
      }while(this.eatP(','));
    }
    let limit=null, offset=null;
    if(this.eatKw('LIMIT')){
      const t=this.next();
      if(!t||t.t!=='num')throw new SQLError('LIMIT требует число');
      limit=t.v;
      if(this.eatKw('OFFSET')){const o=this.next();if(!o||o.t!=='num')throw new SQLError('OFFSET требует число');offset=o.v;}
    }
    return {type:'select',distinct,cols,from,joins,where,group,having,order,limit,offset};
  },

  parseSelectList(){
    const cols=[];
    do{
      if(this.isP('*')){this.i++;cols.push({star:true});continue}
      // table.*
      const t=this.peek();
      if(t&&t.t==='id'&&this.toks[this.i+1]&&this.toks[this.i+1].t==='p'&&this.toks[this.i+1].v==='.'&&this.toks[this.i+2]&&this.toks[this.i+2].t==='p'&&this.toks[this.i+2].v==='*'){
        cols.push({star:true,table:t.v});this.i+=3;continue;
      }
      const expr=this.parseExpr();
      let alias=null;
      if(this.eatKw('AS')){const a=this.next();if(!a||a.t!=='id')throw new SQLError('AS требует имя');alias=a.v;}
      else if(this.peek()&&this.peek().t==='id'&&!this.isKwNext()){
        alias=this.next().v;
      }
      cols.push({expr,alias});
    }while(this.eatP(','));
    return cols;
  },

  isKwNext(){const t=this.peek();return t&&t.t==='kw'},

  parseTableRef(){
    // (подзапрос) AS alias | name AS alias | name alias
    if(this.isP('(')){
      this.i++;
      const q=this.parseSelect();
      this.expectP(')');
      let alias=null;
      if(this.eatKw('AS')){const a=this.next();alias=a?a.v:null}
      else if(this.peek()&&this.peek().t==='id'&&!this.isKwNext()){alias=this.next().v}
      return {subquery:q,alias};
    }
    const name=this.next();
    if(!name||name.t!=='id')throw new SQLError('Ожидалось имя таблицы');
    let alias=null;
    if(this.eatKw('AS')){const a=this.next();if(!a||a.t!=='id')throw new SQLError('AS требует имя');alias=a.v;}
    else if(this.peek()&&this.peek().t==='id'&&!this.isKwNext()){alias=this.next().v}
    return {name:name.v,alias:alias||name.v};
  },

  parseExprList(){
    const list=[];
    do{list.push(this.parseExpr())}while(this.eatP(','));
    return list;
  },

  // Приоритет: OR < AND < NOT < сравнение < сложение/вычитание < умнож < унар
  parseExpr(){return this.parseOr()},
  parseOr(){
    let l=this.parseAnd();
    while(this.eatKw('OR')){const r=this.parseAnd();l={t:'or',l,r}}
    return l;
  },
  parseAnd(){
    let l=this.parseNot();
    while(this.eatKw('AND')){const r=this.parseNot();l={t:'and',l,r}}
    return l;
  },
  parseNot(){
    if(this.eatKw('NOT'))return {t:'not',e:this.parseNot()};
    return this.parseCmp();
  },
  parseCmp(){
    const l=this.parseAdd();
    const tk=this.peek();
    // IS NULL / IS NOT NULL
    if(this.eatKw('IS')){
      const not=this.eatKw('NOT');
      this.expectKw('NULL');
      return {t:'isnull',e:l,not};
    }
    // IN (list | subquery)
    if(this.eatKw('IN')){
      this.expectP('(');
      // подзапрос?
      if(this.isKw('SELECT')){
        const q=this.parseSelect();
        this.expectP(')');
        return {t:'in',e:l,subquery:q,not:false};
      }
      const list=[];
      do{list.push(this.parseAdd())}while(this.eatP(','));
      this.expectP(')');
      return {t:'in',e:l,list,not:false};
    }
    if(this.eatKw('NOT')){
      if(this.eatKw('IN')){
        this.expectP('(');
        if(this.isKw('SELECT')){
          const q=this.parseSelect();this.expectP(')');
          return {t:'in',e:l,subquery:q,not:true};
        }
        const list=[];do{list.push(this.parseAdd())}while(this.eatP(','));
        this.expectP(')');
        return {t:'in',e:l,list,not:true};
      }
      if(this.eatKw('LIKE')){
        const r=this.parseAdd();return {t:'like',e:l,p:r,not:true};
      }
      throw new SQLError('Ожидалось IN/LIKE после NOT');
    }
    if(this.eatKw('LIKE')){
      const r=this.parseAdd();return {t:'like',e:l,p:r,not:false};
    }
    if(this.eatKw('BETWEEN')){
      const a=this.parseAdd();this.expectKw('AND');const b=this.parseAdd();
      return {t:'between',e:l,a,b};
    }
    if(tk&&tk.t==='op'){
      this.i++;
      const r=this.parseAdd();
      return {t:'cmp',op:tk.v,l,r};
    }
    return l;
  },
  parseAdd(){
    let l=this.parseMul();
    while(this.peek()&&this.peek().t==='p'&&(this.peek().v==='+'||this.peek().v==='-')){
      const op=this.next().v;const r=this.parseMul();l={t:'arith',op,l,r};
    }
    return l;
  },
  parseMul(){
    let l=this.parseUnary();
    while(this.peek()&&this.peek().t==='p'&&(this.peek().v==='*'||this.peek().v==='/')){
      // но '*' после FROM/SELECT обрабатывается раньше; здесь это умножение
      const op=this.next().v;const r=this.parseUnary();l={t:'arith',op,l,r};
    }
    return l;
  },
  parseUnary(){
    if(this.isP('-')){this.i++;return {t:'neg',e:this.parseUnary()}}
    if(this.isP('+')){this.i++;return this.parseUnary()}
    return this.parsePrimary();
  },
  parsePrimary(){
    const tk=this.peek();
    if(!tk)throw new SQLError('Неожиданный конец запроса');
    if(tk.t==='num'){this.i++;return {t:'lit',v:tk.v}}
    if(tk.t==='str'){this.i++;return {t:'lit',v:tk.v}}
    if(this.eatKw('NULL'))return {t:'lit',v:null};
    // агрегатные функции
    if(tk.t==='kw'&&AGG.has(tk.v)){
      const fn=this.next().v;
      this.expectP('(');
      if(this.isP('*')){this.i++;this.expectP(')');return {t:'agg',fn,arg:{star:true}}}
      const distinct=this.eatKw('DISTINCT');
      const arg=this.parseExpr();
      this.expectP(')');
      return {t:'agg',fn,arg,distinct};
    }
    if(this.isP('(')){this.i++;const e=this.parseExpr();this.expectP(')');return e}
    if(tk.t==='id'){
      this.i++;
      // table.col
      if(this.isP('.')){
        this.i++;
        if(this.isP('*')){this.i++;return {t:'col',table:tk.v,name:'*'}}
        const c=this.next();
        if(!c||c.t!=='id')throw new SQLError('Ожидалось имя колонки');
        return {t:'col',table:tk.v,name:c.v};
      }
      return {t:'col',name:tk.v};
    }
    throw new SQLError('Неожиданный токен: '+JSON.stringify(tk));
  }
};

function parse(sql){
  const toks=tokenize(sql);
  // убрать trailing ;
  while(toks.length&&toks[toks.length-1].t==='p'&&toks[toks.length-1].v===';')toks.pop();
  const p=new Parser(toks);
  const q=p.parseSelect();
  if(!p.atEnd())throw new SQLError('Лишний текст в конце запроса: «'+(p.peek()&&p.peek().v)+'»');
  return q;
}

// ============ ИСПОЛНИТЕЛЬ ============
function execute(ast,db,ctx){
  ctx=ctx||{};
  // 1. Собрать строки FROM + JOINs
  let rows=[];
  const fromRef=ast.from;
  let baseRows, baseSchema, baseAlias;
  if(fromRef.subquery){
    const sub=execute(fromRef.subquery,db,ctx);
    baseRows=sub.rows; baseSchema=sub.cols.map(c=>c.name); baseAlias=fromRef.alias||'sub';
  }else{
    const tbl=db[fromRef.name];
    if(!tbl)throw new SQLError('Таблица не найдена: '+fromRef.name);
    baseRows=tbl.rows.slice(); baseSchema=tbl.cols; baseAlias=fromRef.alias||fromRef.name;
  }
  // разрешаем колонки вида alias.col
  rows=baseRows.map(r=>{const o={__aliases:{[baseAlias]:r}};for(const k in r)o[k]=r[k];return o});
  let schemas=[{alias:baseAlias,cols:baseSchema}];

  for(const j of ast.joins){
    let rRows,rSchema,rAlias;
    if(j.table.subquery){
      const sub=execute(j.table.subquery,db,ctx);
      rRows=sub.rows; rSchema=sub.cols.map(c=>c.name); rAlias=j.table.alias||'sub';
    }else{
      const tbl=db[j.table.name];
      if(!tbl)throw new SQLError('Таблица не найдена: '+j.table.name);
      rRows=tbl.rows; rSchema=tbl.cols; rAlias=j.table.alias||j.table.name;
    }
    schemas.push({alias:rAlias,cols:rSchema});
    const joined=[];
    for(const lr of rows){
      let matched=false;
      for(const rr of rRows){
        const combined=combine(lr,rr,rAlias,rSchema);
        if(truthy(evalExpr(j.on,combined,db,ctx))){
          joined.push(combined);matched=true;
        }
      }
      if(!matched&&j.type==='LEFT'){
        const nullRow={};
        for(const k in lr)nullRow[k]=lr[k];
        nullRow.__aliases=Object.assign({},lr.__aliases||{},{[rAlias]:nullRowProxy(rSchema)});
        // заполнить null'ами правую часть в самом объекте? alias.col через proxy
        joined.push(nullRow);
      }
    }
    rows=joined;
  }

  // 2. WHERE
  if(ast.where){
    rows=rows.filter(r=>truthy(evalExpr(ast.where,r,db,ctx)));
  }

  // 3. GROUP BY / агрегаты
  const hasAgg=ast.cols.some(c=>c.expr&&(c.expr.t==='agg'));
  if(ast.group||hasAgg){
    let groups;
    if(!ast.group){
      // одна группа — вся выборка
      groups=[{key:'__all__',rows,first:rows[0]||{}}];
    }else{
      groups=[];
      const map=new Map();
      for(const r of rows){
        const key=ast.group.map(g=>JSON.stringify(norm(evalExpr(g,r,db,ctx)))).join('|');
        if(!map.has(key))map.set(key,{key,rows:[],first:r});
        map.get(key).rows.push(r);
      }
      groups=[...map.values()];
    }
    // HAVING — с доступом к агрегатам по строкам группы
    if(ast.having){
      groups=groups.filter(grp=>{
        const c2=Object.assign({},ctx,{__group:grp});
        return truthy(evalExpr(ast.having,grp.first,db,c2));
      });
    }
    rows=groups.map(grp=>evalGroupRow(ast.cols,grp,db,ctx));
  }

  // 4. ORDER BY + проекция
  // Для не-агрегатных запросов: сортируем исходные строки (видны все колонки и алиасы SELECT),
  // затем проецируем. Для агрегатных: сортируем уже сгруппированные строки.
  const projected=(!ast.group&&!hasAgg);
  if(projected){
    if(ast.order){
      rows=rows.slice().sort((a,b)=>{
        for(const o of ast.order){
          const va=resolveOrderVal(o.e,a,ast.cols,db,ctx);
          const vb=resolveOrderVal(o.e,b,ast.cols,db,ctx);
          const c=cmp(va,vb);
          if(c!==0)return o.dir==='DESC'?-c:c;
        }
        return 0;
      });
    }
    rows=rows.map(r=>evalRow(ast.cols,r,db,ctx));
  }else if(ast.order){
    rows=rows.slice().sort((a,b)=>{
      for(const o of ast.order){
        const va=resolveOrderVal(o.e,a,ast.cols,db,ctx);
        const vb=resolveOrderVal(o.e,b,ast.cols,db,ctx);
        const c=cmp(va,vb);
        if(c!==0)return o.dir==='DESC'?-c:c;
      }
      return 0;
    });
  }

  // 5. DISTINCT
  if(ast.distinct){
    const seen=new Set();const out=[];
    for(const r of rows){
      const k=JSON.stringify(r);
      if(!seen.has(k)){seen.add(k);out.push(r)}
    }
    rows=out;
  }

  // 6. LIMIT/OFFSET
  if(ast.offset)rows=rows.slice(ast.offset);
  if(ast.limit!=null)rows=rows.slice(0,ast.limit);

  // 7. Имена колонок результата (с развёрткой *)
  const outCols=[];
  for(const c of ast.cols){
    if(c.star&&!c.table){
      for(const s of schemas)for(const cn of s.cols)outCols.push({name:cn});
      continue;
    }
    if(c.star&&c.table){
      const s=schemas.find(x=>x.alias===c.table);
      if(s)for(const cn of s.cols)outCols.push({name:cn});
      continue;
    }
    if(c.alias)outCols.push({name:c.alias});
    else if(c.expr.t==='col')outCols.push({name:c.expr.name});
    else if(c.expr.t==='agg')outCols.push({name:aggName(c.expr)});
    else outCols.push({name:exprText(c.expr)});
  }

  return {rows,cols:outCols};
}

function combine(lr,rr,rAlias,rSchema){
  const o={__aliases:Object.assign({},lr.__aliases||{},{[rAlias]:rr})};
  for(const k in lr)if(k!=='__aliases')o[k]=lr[k];
  for(const k in rr)o[k]=rr[k];
  return o;
}
function nullRowProxy(schema){
  const o={};for(const c of schema)o[c]=null;return o;
}

function resolveOrderVal(e,row,cols,db,ctx){
  // ORDER BY по алиасу или имени колонки
  if(e.t==='col'&&!e.table){
    if(e.name in row)return norm(row[e.name]);
    // алиас вычисляемой колонки — вычислить её выражение на строке
    const m=cols.find(c=>c.alias===e.name);
    if(m&&m.expr)return norm(evalExpr(m.expr,row,db,ctx));
    return null;
  }
  return norm(evalExpr(e,row,db,ctx));
}

function evalGroupRow(cols,grp,db,ctx){
  const o={};
  for(const c of cols){
    if(c.star)throw new SQLError('SELECT * несовместим с GROUP BY');
    if(c.expr.t==='agg'){
      o[c.alias||aggName(c.expr)]=evalAgg(c.expr,grp.rows,db,ctx);
    }else{
      // берём значение из первой строки группы
      const v=evalExpr(c.expr,grp.first,db,ctx);
      o[c.alias||(c.expr.t==='col'?c.expr.name:exprText(c.expr))]=norm(v);
    }
  }
  return o;
}

function evalAgg(aggExpr,rows,db,ctx){
  const fn=aggExpr.fn;
  if(fn==='COUNT'){
    if(aggExpr.arg&&aggExpr.arg.star)return rows.length;
    let vals=rows.map(r=>evalExpr(aggExpr.arg,r,db,ctx));
    if(aggExpr.distinct){
      const s=new Set();vals=vals.filter(v=>{if(v==null)return false;const k=JSON.stringify(v);if(s.has(k))return false;s.add(k);return true});
    }else{
      vals=vals.filter(v=>v!=null);
    }
    return vals.length;
  }
  let vals=rows.map(r=>evalExpr(aggExpr.arg,r,db,ctx)).filter(v=>v!=null);
  if(aggExpr.distinct){
    const s=new Set();vals=vals.filter(v=>{const k=JSON.stringify(v);if(s.has(k))return false;s.add(k);return true});
  }
  if(fn==='SUM')return vals.reduce((a,b)=>a+Number(b),0);
  if(fn==='AVG')return vals.length?vals.reduce((a,b)=>a+Number(b),0)/vals.length:null;
  if(fn==='MIN')return vals.reduce((a,b)=>a==null?b:(b==null?a:cmp(a,b)<0?a:b),null);
  if(fn==='MAX')return vals.reduce((a,b)=>a==null?b:(b==null?a:cmp(a,b)>0?a:b),null);
  throw new SQLError('Неизвестная агрегатная функция: '+fn);
}

function evalRow(cols,r,db,ctx){
  const o={};
  for(const c of cols){
    if(c.star){
      for(const k in r){if(k!=='__aliases')o[k]=r[k]}
      if(r.__aliases)for(const al in r.__aliases){const a=r.__aliases[al];if(a)for(const k in a){if(!(k in o))o[k]=a[k]}}
      continue;
    }
    if(c.star===true&&c.table){
      const a=r.__aliases&&r.__aliases[c.table];
      if(a)for(const k in a)o[k]=a[k];
      continue;
    }
    const v=evalExpr(c.expr,r,db,ctx);
    o[c.alias||(c.expr.t==='col'?c.expr.name:exprText(c.expr))]=norm(v);
  }
  return o;
}

function evalExpr(e,r,db,ctx,opts){
  ctx=ctx||{};
  switch(e.t){
    case 'lit':return e.v;
    case 'col':return resolveCol(e,r);
    case 'neg':return -num(evalExpr(e.e,r,db,ctx));
    case 'arith':{
      const a=evalExpr(e.l,r,db,ctx),b=evalExpr(e.r,r,db,ctx);
      const an=Number(a),bn=Number(b);
      if(e.op==='+')return (typeof a==='string'||typeof b==='string')?(String(a)+String(b)):(an+bn);
      if(e.op==='-')return an-bn;
      if(e.op==='*')return an*bn;
      if(e.op==='/')return bn===0?null:an/bn;
    }
    case 'and':return truthy(evalExpr(e.l,r,db,ctx))&&truthy(evalExpr(e.r,r,db,ctx));
    case 'or':return truthy(evalExpr(e.l,r,db,ctx))||truthy(evalExpr(e.r,r,db,ctx));
    case 'not':return !truthy(evalExpr(e.e,r,db,ctx));
    case 'cmp':{
      const a=evalExpr(e.l,r,db,ctx),b=evalExpr(e.r,r,db,ctx);
      return cmpOp(e.op,a,b);
    }
    case 'isnull':{
      const a=evalExpr(e.e,r,db,ctx);
      const isn=a==null;
      return e.not?!isn:isn;
    }
    case 'in':{
      const a=evalExpr(e.e,r,db,ctx);
      let set;
      if(e.subquery){
        const sub=execute(e.subquery,db,ctx);
        set=sub.rows.map(rr=>{const k=Object.keys(rr)[0];return rr[k]});
      }else{
        set=e.list.map(x=>evalExpr(x,r,db,ctx));
      }
      const found=set.some(v=>cmpOp('=',a,v));
      return e.not?!found:found;
    }
    case 'like':{
      const a=evalExpr(e.e,r,db,ctx),p=evalExpr(e.p,r,db,ctx);
      const f=likeToRegex(p);
      const m=f.test(String(a==null?'':a));
      return e.not?!m:m;
    }
    case 'between':{
      const a=evalExpr(e.e,r,db,ctx),x=evalExpr(e.a,r,db,ctx),y=evalExpr(e.b,r,db,ctx);
      return cmpOp('>=',a,x)&&cmpOp('<=',a,y);
    }
    case 'agg':{
      if(ctx.__group) return evalAgg(e, ctx.__group.rows, db, ctx);
      throw new SQLError('Агрегатная функция вне GROUP BY');
    }
  }
  throw new SQLError('Не могу вычислить выражение: '+e.t);
}

function resolveCol(e,r){
  if(e.table){
    const a=r.__aliases&&r.__aliases[e.table];
    if(!a)throw new SQLError('Неизвестный алиас таблицы: '+e.table);
    if(e.name==='*')return a; // не должно сюда попадать
    if(a==null)return null;
    if(!(e.name in a))throw new SQLError('Колонка не найдена: '+e.table+'.'+e.name);
    return a[e.name];
  }
  if(r[e.name]!==undefined)return r[e.name];
  // поиск по алиасам таблиц
  if(r.__aliases){
    for(const al in r.__aliases){
      const t=r.__aliases[al];
      if(t&&e.name in t)return t[e.name];
    }
  }
  throw new SQLError('Колонка не найдена: '+e.name);
}

function cmpOp(op,a,b){
  if(op==='=')return cmp(a,b)===0;
  if(op==='<>')return cmp(a,b)!==0;
  if(op==='<')return cmp(a,b)<0;
  if(op==='>')return cmp(a,b)>0;
  if(op==='<=')return cmp(a,b)<=0;
  if(op==='>=')return cmp(a,b)>=0;
  throw new SQLError('Неизвестный оператор: '+op);
}
function cmp(a,b){
  if(a==null&&b==null)return 0;
  if(a==null)return -1;
  if(b==null)return 1;
  if(typeof a==='number'&&typeof b==='number')return a-b;
  // сравнение чисел-как-строк
  if(typeof a==='number'||typeof b==='number'){
    const an=Number(a),bn=Number(b);
    if(!isNaN(an)&&!isNaN(bn))return an-bn;
  }
  const as=String(a),bs=String(b);
  return as<bs?-1:as>bs?1:0;
}
function truthy(v){
  if(v==null)return false;
  if(typeof v==='boolean')return v;
  if(typeof v==='number')return v!==0;
  if(typeof v==='string')return v.length>0;
  return true;
}
function num(v){return v==null?0:Number(v)}
function norm(v){
  if(v==null)return null;
  if(typeof v==='boolean')return v;
  return v;
}
function likeToRegex(p){
  let s='^';
  for(const c of String(p)){
    if(c==='%')s+='.*';
    else if(c==='_')s+='.';
    else if(/[.*+?^${}()|[\]\\]/.test(c))s+='\\'+c;
    else s+=c;
  }
  s+='$';
  return new RegExp(s,'i');
}
function aggName(e){
  const arg=e.arg.star?'*':exprText(e.arg);
  return e.fn+'('+arg+')';
}
function exprText(e){
  if(!e)return'';
  if(e.t==='lit')return e.v==null?'NULL':(typeof e.v==='string'?"'"+e.v+"'":String(e.v));
  if(e.t==='col')return e.table?e.table+'.'+e.name:e.name;
  if(e.t==='agg')return aggName(e);
  if(e.t==='arith')return exprText(e.l)+e.op+exprText(e.r);
  if(e.t==='cmp')return exprText(e.l)+e.op+exprText(e.r);
  if(e.t==='and')return exprText(e.l)+' AND '+exprText(e.r);
  if(e.t==='or')return exprText(e.l)+' OR '+exprText(e.r);
  if(e.t==='not')return 'NOT '+exprText(e.e);
  if(e.t==='neg')return '-'+exprText(e.e);
  if(e.t==='isnull')return exprText(e.e)+(e.not?' IS NOT NULL':' IS NULL');
  if(e.t==='in')return exprText(e.e)+(e.not?' NOT IN':' IN')+'(...)';
  if(e.t==='like')return exprText(e.e)+(e.not?' NOT LIKE':' LIKE')+' '+exprText(e.p);
  if(e.t==='between')return exprText(e.e)+' BETWEEN ...';
  return '?';
}

// ============ ПУБЛИЧНЫЙ API ============
function runQuery(sql,db){
  const ast=parse(sql);
  return execute(ast,db,{});
}

const SQL = {parse, execute, runQuery, tokenize, SQLError};

/* missions.js — 8 дел ECHO://QUERY: сюжет, БД, валидаторы, подсказки */
