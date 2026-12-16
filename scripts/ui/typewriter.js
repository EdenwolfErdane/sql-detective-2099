'use strict';

/* ============================================================
 * ECHO://QUERY — typewriter.js
 * Новелльный показ истории на экране #narrative:
 * глава-карточка, текст печатается посимвольно в #narr-body,
 * реплики Эха с глитч-фликером, цель — отдельным битом.
 * После печати показывается CTA «▸ НАЧАТЬ РАССЛЕДОВАНИЕ».
 * ============================================================ */

const Typewriter = {
  active:false,
  timer:null,
  beats:[],
  idx:0,
  onDone:null,
  m:null,

  /* разбить story (HTML-строку) на биты по <p>...</p> */
  splitStory(html){
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    const beats=[];
    for(const node of tmp.childNodes){
      if(node.nodeType===3){
        const t=node.textContent.trim();
        if(t) beats.push({html:t, kind:'text'});
      }else if(node.nodeType===1){
        const cls = node.className||'';
        const kind = /narr/.test(cls)?'echo' : (/obj/.test(cls)?'obj':'text');
        beats.push({html:node.innerHTML, kind});
      }
    }
    return beats;
  },

  playBrief(m, done){
    this.m = m;
    const beats = this.splitStory(m.story);
    beats.push({html:'<span class="ol">Задача оператора</span>'+(m.objective||''), kind:'obj'});
    this.beats = beats;
    this.idx = 0;
    this.onDone = done||null;
    this.active = true;

    if(els['nc-tag']) els['nc-tag'].textContent = m.code||'';
    if(els['nc-title']) els['nc-title'].textContent = m.title||'';
    if(els['nc-cls']) els['nc-cls'].textContent = m.cls||'';

    if(els['narr-body']) els['narr-body'].innerHTML = '';
    if(els['narr-cta']) els['narr-cta'].classList.remove('show');
    if(els['narr-hint']) els['narr-hint'].classList.add('show');

    this.nextBeat();
  },

  nextBeat(){
    if(this.idx >= this.beats.length){ this.finish(); return; }
    const beat = this.beats[this.idx];
    const body = els['narr-body'];
    if(!body){ this.finish(); return; }
    const p = document.createElement('div');
    p.className = 'tw-beat tw-'+beat.kind;
    body.appendChild(p);
    if(beat.kind==='echo') Audio.ghost();
    this.typeInto(p, beat.html, ()=>{
      this.idx++;
      const delay = beat.kind==='echo'?500:180;
      this.timer = setTimeout(()=>this.nextBeat(), delay);
    });
  },

  typeInto(el, html, done){
    const chunks=[];
    let i=0;
    while(i<html.length){
      if(html[i]==='<'){
        const end=html.indexOf('>',i);
        if(end===-1){ chunks.push({c:html[i]}); i++; continue; }
        chunks.push({tag:html.slice(i,end+1)});
        i=end+1;
      }else{ chunks.push({c:html[i]}); i++; }
    }
    let pos=0;
    const step=()=>{
      if(pos>=chunks.length){ done&&done(); return; }
      if(!this.active){ el.innerHTML = html; done&&done(); return; }
      const ch = chunks[pos];
      if(ch.tag){ el.insertAdjacentHTML('beforeend', ch.tag); }
      else{
        el.insertAdjacentHTML('beforeend', escHtml(ch.c));
        if(ch.c!==' ' && ch.c!=='\n'){
          const beat = this.beats[this.idx];
          if(beat && (beat.kind==='echo' || this.idx===this.beats.length-1)){
            Audio.softType();
          }
        }
      }
      pos++;
      const beat = this.beats[this.idx];
      let delay = beat&&beat.kind==='echo'? 38 : 22;
      if(State.reduced) delay = 0;
      if(beat&&beat.kind==='echo' && Math.random()<0.06) delay += 120;
      this.timer = setTimeout(step, delay);
    };
    step();
  },

  skip(){
    if(!this.active) return;
    this.active=false;
    clearTimeout(this.timer);
    const body = els['narr-body'];
    if(body){
      for(let i=this.idx; i<this.beats.length; i++){
        const beat=this.beats[i];
        const p=document.createElement('div');
        p.className='tw-beat tw-'+beat.kind;
        p.innerHTML=beat.html;
        body.appendChild(p);
      }
    }
    this.finish();
  },

  finish(){
    this.active=false;
    clearTimeout(this.timer);
    if(els['narr-hint']) els['narr-hint'].classList.remove('show');
    const body = els['narr-body'];
    if(body){
      const last=body.lastElementChild;
      if(last) last.classList.add('tw-final');
      const sc = body.closest('.narr-scroll');
      if(sc) sc.scrollTop = sc.scrollHeight;
    }
    Audio.reveal();
    if(els['narr-cta']) els['narr-cta'].classList.add('show');
    if(this.onDone) this.onDone();
  },

  onTap(){
    if(this.active){ this.skip(); }
  }
};
