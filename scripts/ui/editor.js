const SQL_KW = new Set(['SELECT','FROM','WHERE','JOIN','INNER','LEFT','RIGHT','OUTER','ON','GROUP','BY','HAVING','ORDER','ASC','DESC','LIMIT','AS','AND','OR','NOT','IN','IS','NULL','LIKE','BETWEEN','DISTINCT','OFFSET']);
const SQL_FN = new Set(['COUNT','SUM','AVG','MIN','MAX']);
function escHtml(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function highlightSql(src){
  let out=''; let i=0; const n=src.length;
  const isId=c=>/[A-Za-z0-9_]/.test(c);
  while(i<n){
    const c=src[i];
    if(c==='-'&&src[i+1]==='-'){
      let s=''; while(i<n&&src[i]!=='\n'){s+=src[i];i++}
      out+='<span class="com">'+escHtml(s)+'</span>'; continue;
    }
    if(c==="'"){
      let s="'"; i++; while(i<n&&src[i]!="'"){s+=src[i];i++} if(i<n){s+=src[i];i++}
      out+='<span class="str">'+escHtml(s)+'</span>'; continue;
    }
    if(/[0-9]/.test(c)||(c==='.'&&/[0-9]/.test(src[i+1]))){
      let s=''; while(i<n&&/[0-9.]/.test(src[i])){s+=src[i];i++}
      out+='<span class="num">'+escHtml(s)+'</span>'; continue;
    }
    if(/[A-Za-z_]/.test(c)){
      let s=''; while(i<n&&isId(src[i])){s+=src[i];i++}
      const up=s.toUpperCase();
      if(SQL_KW.has(up)) out+='<span class="kw">'+escHtml(s)+'</span>';
      else if(SQL_FN.has(up)) out+='<span class="fn">'+escHtml(s)+'</span>';
      else out+=escHtml(s);
      continue;
    }
    if('(),.;*=<>+-/%'.includes(c)){ out+='<span class="punc">'+escHtml(c)+'</span>'; i++; continue; }
    out+=escHtml(c); i++;
  }
  return out;
}
function updateEditor(){
  const v=els.sql.value;
  els.sqlhl.innerHTML = highlightSql(v)+'\u200b';
  // номера строк
  const lines=v.split('\n').length;
  let ln=''; for(let k=1;k<=lines;k++) ln+=(k>1?'\n':'')+k;
  els.ln.textContent=ln;
}
function syncScroll(){ els.sqlhl.scrollTop=els.sql.scrollTop; els.sqlhl.scrollLeft=els.sql.scrollLeft }

/* —— брифинг —— */
