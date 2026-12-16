'use strict';

/* ============================================================
 * ECHO://QUERY — vn.js
 * Ren'Py-подобный движок визуальной новеллы:
 *  - нижний текстбокс, реплика за репликой, имя говорящего (цветное)
 *  - тайпрайтер посимвольно, клик/Space — следующая реплика
 *  - спрайты персонажей на сцене (show/hide/pos/mood)
 *  - сменяемые фоновые сцены (dissolve)
 *  - диалоговые выборы (choice)
 *  - History log, Skip (⏭), Auto
 * Формат бита (beat):
 *   { sp:'echo', text:'...', scene:'archive',
 *     show:['det','echo'], hide:['ceo'],
 *     pos:{echo:'left', det:'right'}, mood:{echo:'sad'},
 *     choice:[{t:'...', go:5}] }
 *   sp: 'det'|'echo'|'ceo'|'mira'|'karlsten'|'sys'|'narr'|null
 * ============================================================ */

const SPEAKERS = {
  det:   {name:'ДЕТЕКТИВ',  color:'#00ff9c', cls:'sp-det'},
  echo:  {name:'ЭХО',       color:'#ff5fa2', cls:'sp-echo'},
  ceo:   {name:'ВОСС',      color:'#ffb43b', cls:'sp-ceo'},
  mira:  {name:'МИРА',      color:'#ff8aa3', cls:'sp-mira'},
  karlsten:{name:'КАРЛСТЕН',color:'#19d3ff', cls:'sp-karlsten'},
  sys:   {name:'СИСТЕМА',   color:'#7c93b8', cls:'sp-sys'},
  narr:  {name:'',          color:'#cfe9ff', cls:'sp-narr'},
};

const VN = {
  script:[], idx:0, active:false, onComplete:null,
  stage:{scene:null, sprites:{}},   // sprites: {echo:{pos,mood,el}}
  history:[],
  typer:{active:false, timer:null, pos:0, chunks:[], el:null, html:'', done:null},
  auto:false, autoTimer:null,
  skipHold:false,

  start(script, onComplete){
    this.script = script||[];
    this.idx = 0;
    this.active = true;
    this.onComplete = onComplete||null;
    this.history = [];
    this._pendingChoice = null;
    this.stage = {scene:null, sprites:{}};
    this.clearStage();
    this.showStage();
    if(els['vn-textbox']) els['vn-textbox'].classList.add('show');
    this.particles.init();
    this.renderBeat();
  },

  /* —— отрисовка одного бита —— */
  renderBeat(){
    const b = this.script[this.idx];
    if(!b){ this.finish(); return; }
    // сцена
    if(b.scene && b.scene!==this.stage.scene){ this.setScene(b.scene); }
    // спрайты
    if(b.show) b.show.forEach(s=>this.showSprite(s, b.pos&&b.pos[s], b.mood&&b.mood[s]));
    if(b.hide) b.hide.forEach(s=>this.hideSprite(s));
    if(b.pos) for(const s in b.pos) this.moveSprite(s, b.pos[s]);
    if(b.mood) for(const s in b.mood) this.setMood(s, b.mood[s]);
    // реплика + выбор
    this.setSpeaker(b.sp);
    if(b.text){
      // есть текст — печатаем; выбор (если есть) покажем после завершения тайпрайтера
      this._pendingChoice = b.choice||null;
      this.typeLine(b.text, b.sp);
      this.history.push({sp:b.sp, text:b.text});
      this.showClickHint(true);
    }else if(b.choice){
      // чистый выбор без текста — сразу
      this.renderChoice(b.choice);
    }
  },

  /* —— тайпрайтер —— */
  typeLine(text, sp){
    const box = els['vn-text'];
    if(!box){ return; }
    // разбить на теги и символы
    const chunks=[];
    let i=0;
    while(i<text.length){
      if(text[i]==='<'){
        const end=text.indexOf('>',i);
        if(end===-1){ chunks.push({c:text[i]}); i++; continue; }
        chunks.push({tag:text.slice(i,end+1)}); i=end+1;
      }else{ chunks.push({c:text[i]}); i++; }
    }
    this.typer = {active:true, pos:0, chunks, el:box, html:'', done:null};
    box.innerHTML='';
    const step=()=>{
      if(!this.typer.active){ box.innerHTML=text; this.onLineDone(sp); return; }
      if(this.typer.pos>=this.typer.chunks.length){ this.onLineDone(sp); return; }
      const ch=this.typer.chunks[this.typer.pos];
      if(ch.tag){ box.insertAdjacentHTML('beforeend', ch.tag); }
      else{
        box.insertAdjacentHTML('beforeend', escHtml(ch.c));
        if(ch.c!==' '&&ch.c!=='\n'){
          if(sp==='echo') Audio.softType();
          else if(sp) Audio.type();
        }
      }
      this.typer.pos++;
      let delay = sp==='echo'?34:20;
      if(State.reduced) delay=0;
      if(sp==='echo'&&Math.random()<0.06) delay+=120;
      // пунктуация — пауза
      const lastCh = ch.c;
      if(lastCh==='.'||lastCh==='!'||lastCh==='?') delay+=180;
      else if(lastCh===','||lastCh===';'||lastCh==='—') delay+=80;
      this.typer.timer=setTimeout(step, delay);
    };
    step();
  },

  onLineDone(sp){
    this.typer.active=false;
    if(sp==='echo') Ghost.echoGlitch();
    // если у бита был выбор — показать его после текста
    if(this._pendingChoice){
      const c=this._pendingChoice; this._pendingChoice=null;
      this.renderChoice(c);
      return;
    }
    this.showClickHint(true);
    if(this.auto){ this.autoTimer=setTimeout(()=>this.advance(), 1200); }
  },

  skipTyper(){
    if(!this.typer.active) return;
    clearTimeout(this.typer.timer);
    this.typer.active=false;
    if(this.typer.el) this.typer.el.innerHTML=this.script[this.idx].text||'';
    this.onLineDone(this.script[this.idx].sp);
  },

  /* —— продвижение —— */
  advance(){
    if(!this.active) return;
    clearTimeout(this.autoTimer);
    if(this.typer.active){ this.skipTyper(); return; }
    this.showClickHint(false);
    this.idx++;
    if(this.idx>=this.script.length){ this.finish(); return; }
    this.renderBeat();
  },

  jump(i){
    clearTimeout(this.autoTimer);
    if(this.typer && this.typer.active){ clearTimeout(this.typer.timer); this.typer.active=false; }
    this._pendingChoice=null;
    this.showClickHint(false);
    this.idx=i;
    this.renderBeat();
  },

  /* —— выбор —— */
  renderChoice(opts){
    this.showClickHint(false);
    const box = els['vn-choices'];
    if(!box) return;
    box.innerHTML='';
    opts.forEach((o,n)=>{
      const b=document.createElement('button');
      b.className='vn-choice';
      b.innerHTML='<span class="vn-ch-num">'+(n+1)+'</span><span class="vn-ch-t">'+escHtml(o.t)+'</span>';
      b.onclick=()=>{ Audio.blip(); box.classList.remove('show'); box.innerHTML='';
        if(typeof o.go==='number') this.jump(o.go);
        else this.advance(); };
      box.appendChild(b);
    });
    box.classList.add('show');
  },

  /* —— спикер —— */
  setSpeaker(sp){
    const nm = els['vn-name'];
    const info = SPEAKERS[sp]||SPEAKERS.narr;
    if(nm){
      nm.textContent = info.name;
      nm.className = 'vn-name '+info.cls;
      nm.style.color = info.color;
    }
    if(els['vn-textbox']) els['vn-textbox'].dataset.speaker = sp||'narr';
  },

  showClickHint(show){
    const h = els['vn-click'];
    if(h) h.classList.toggle('show', show && !this.auto);
  },

  /* —— сцена —— */
  setScene(name){
    this.stage.scene=name;
    const s = els['vn-scene'];
    if(s){
      // сохранить дочерние слои (.sc-base, .sc-props, canvas, .sc-fx, .sc-sweep)
      s.classList.remove('dissolve');
      void s.offsetWidth;
      // сменить только scene-X класс, сохранив vn-scene и id
      s.className = 'vn-scene scene-'+name+' dissolve';
    }
    document.body.dataset.scene = name;
    this.particles.config(name);
    this.sweep();
  },

  /* —— спрайты —— */
  showSprite(id, pos, mood){
    const layer = els['vn-sprites'];
    if(!layer) return;
    let el = this.stage.sprites[id];
    if(!el){
      el = document.createElement('div');
      el.className = 'sprite sp-'+id;
      el.innerHTML = this.spriteMarkup(id);
      layer.appendChild(el);
      this.stage.sprites[id]={el, pos:null, mood:null};
    }
    this.stage.sprites[id].el = el;
    if(pos) this.moveSprite(id, pos);
    else if(!this.stage.sprites[id].pos) this.moveSprite(id, 'center');
    if(mood) this.setMood(id, mood);
    // входная анимация
    el.classList.remove('enter');
    void el.offsetWidth;
    el.classList.add('enter','visible');
  },

  spriteMarkup(id){
    // обобщённый силуэт: аура + тело + голова + визор/деталь
    const parts = [
      '<div class="sp-aura"></div>',
      '<div class="sp-body"></div>',
      '<div class="sp-head"></div>',
    ];
    if(id==='echo') parts.push('<div class="sp-glyph">◊</div>','<div class="sp-ring"></div>');
    if(id==='det') parts.push('<div class="sp-visor"></div>','<div class="sp-coat"></div>');
    if(id==='ceo') parts.push('<div class="sp-tie"></div>','<div class="sp-shoulders"></div>');
    if(id==='mira') parts.push('<div class="sp-hair"></div>','<div class="sp-coat"></div>');
    if(id==='karlsten') parts.push('<div class="sp-glasses"></div>','<div class="sp-coat"></div>');
    return parts.join('');
  },

  hideSprite(id){
    const s=this.stage.sprites[id];
    if(!s||!s.el) return;
    s.el.classList.remove('visible');
    setTimeout(()=>{ if(s.el&&!s.el.classList.contains('visible')){ s.el.remove(); delete this.stage.sprites[id]; } }, 400);
  },

  moveSprite(id, pos){
    const s=this.stage.sprites[id];
    if(!s||!s.el) return;
    s.pos=pos;
    s.el.classList.remove('pos-left','pos-center','pos-right');
    s.el.classList.add('pos-'+pos);
  },

  setMood(id, mood){
    const s=this.stage.sprites[id];
    if(!s||!s.el) return;
    s.mood=mood;
    s.el.dataset.mood=mood;
  },

  clearStage(){
    const layer = els['vn-sprites'];
    if(layer) layer.innerHTML='';
    this.stage.sprites={};
  },

  showStage(){ if(els['vn-stage']) els['vn-stage'].classList.add('show'); },
  hideStage(){ if(els['vn-stage']) els['vn-stage'].classList.remove('show'); },

  finish(){
    this.active=false;
    clearTimeout(this.autoTimer);
    this._pendingChoice=null;
    this.showClickHint(false);
    if(els['vn-textbox']) els['vn-textbox'].classList.remove('show');
    if(els['vn-choices']) els['vn-choices'].classList.remove('show');
    this.particles.stop();
    // скрыть сцену — иначе VN-стейдж (z-index:20) останется поверх workspace
    this.hideStage();
    if(this.onComplete) this.onComplete();
  },

  /* —— History log —— */
  showHistory(){
    const box = els['vn-history'];
    if(!box) return;
    let h='<div class="vn-hist-list">';
    this.history.forEach(item=>{
      const info=SPEAKERS[item.sp]||SPEAKERS.narr;
      h+='<div class="vn-hist-line"><span class="vn-hist-sp" style="color:'+info.color+'">'+escHtml(info.name||'—')+'</span><span class="vn-hist-t">'+escHtml(item.text.replace(/<[^>]+>/g,''))+'</span></div>';
    });
    h+='</div>';
    box.querySelector('.vn-hist-body').innerHTML=h;
    box.classList.add('show');
  },
  hideHistory(){ if(els['vn-history']) els['vn-history'].classList.remove('show'); },

  /* —— Skip / Auto —— */
  toggleAuto(){
    this.auto=!this.auto;
    if(els['btn-vn-auto']) els['btn-vn-auto'].classList.toggle('on',this.auto);
    if(this.auto){ this.showClickHint(false); if(!this.typer.active) this.advance(); }
  },
  skipForward(){
    if(this.typer.active){ this.skipTyper(); return; }
    this.idx++;
    if(this.idx>=this.script.length){ this.finish(); return; }
    this.renderBeat();
    if(this.skipHold) setTimeout(()=>this.skipForward(), 80);
  },

  onTap(){
    if(!this.active) return;
    if(els['vn-choices']&&els['vn-choices'].classList.contains('show')) return;
    this.advance();
  },

  /* —— light sweep —— */
  sweep(){
    const s = els['vn-sweep'];
    if(!s) return;
    s.classList.remove('go');
    void s.offsetWidth;
    s.classList.add('go');
  },

  /* —— parallax по курсору/тилту —— */
  parallax(x,y){
    const layer = els['vn-sprites'];
    const scene = els['vn-scene'];
    if(!layer && !scene) return;
    const px = (x-0.5), py=(y-0.5);
    if(layer) layer.style.transform = 'translate('+(px*-14)+'px,'+(py*-8)+'px)';
    if(scene) scene.style.transform = 'translate('+(px*-6)+'px,'+(py*-4)+'px)';
  },

  /* ============================================================
     INTRO TITLE SPLASH — кинетографическое вступление дела
     ============================================================ */
  showIntro(opts, done){
    const box = els['vn-intro'];
    if(!box){ if(done) done(); return; }
    if(els['intro-code']) els['intro-code'].textContent = opts.code||'';
    if(els['intro-title']) els['intro-title'].textContent = opts.title||'';
    if(els['intro-cls']) els['intro-cls'].textContent = opts.cls||'';
    // перезапуск анимаций
    box.classList.remove('show','go');
    void box.offsetWidth;
    box.classList.add('show','go');
    Audio.whoosh(); Audio.blip();
    Ghost.burst(600);
    clearTimeout(this._introT);
    this._introT = setTimeout(()=>{
      box.classList.remove('show','go');
      if(done) done();
    }, 2300);
  },

  /* ============================================================
     BOOT INTRO — пролог-заставка ECHO://QUERY
     ============================================================ */
  showBoot(done){
    const box = els['vn-boot'];
    if(!box){ if(done) done(); return; }
    const lines = els['boot-lines'];
    if(lines){
      const log = [
        '> archive shell v2.099.4',
        '> mounting snapshot HELIX-BIOMED ...',
        '> snapshot age: 73 years',
        '> read-only · encrypted layer ok',
        '> awakening assistant module ...',
        '> ECHO.online'
      ];
      let i=0;
      const type = ()=>{
        if(i>=log.length) return;
        lines.textContent += (i?'\\n':'')+log[i];
        i++;
        if(i<log.length) setTimeout(type, 260);
      };
      lines.textContent=''; type();
    }
    box.classList.remove('show','go');
    void box.offsetWidth;
    box.classList.add('show','go');
    Audio.whoosh();
    clearTimeout(this._bootT);
    this._bootT = setTimeout(()=>{
      box.classList.remove('show','go');
      if(done) done();
    }, 4400);
  },

  /* ============================================================
     AMBIENT PARTICLES — canvas, конфиг per scene
     ============================================================ */
  particles:{
    cv:null, ctx:null, parts:[], raf:null, cfg:null,
    PRESETS:{
      archive:{n:34,c:'#ffb43b',sz:[0.6,1.8],spd:[.06,.18],drift:-0.02},
      office:{n:24,c:'#ffd27a',sz:[0.5,1.4],spd:[.04,.12],drift:0},
      vault:{n:28,c:'#7c93b8',sz:[0.6,1.6],spd:[.05,.14],drift:0},
      lab:{n:30,c:'#00ff9c',sz:[0.5,1.6],spd:[.05,.16],drift:0.01},
      server:{n:40,c:'#00ff9c',sz:[0.5,1.8],spd:[.08,.24],drift:0},
      network:{n:26,c:'#ff4d6d',sz:[0.6,2],spd:[.1,.3],drift:0},
      memory:{n:30,c:'#19d3ff',sz:[0.6,2],spd:[.06,.2],drift:0.02},
      crypt:{n:26,c:'#ffb43b',sz:[0.5,1.6],spd:[.05,.14],drift:0},
      boardroom:{n:22,c:'#cfe9ff',sz:[0.5,1.4],spd:[.04,.12],drift:0},
      rooftop:{n:40,c:'#ffffff',sz:[0.4,1.4],spd:[.02,.08],drift:0},
      terminal:{n:24,c:'#00ff9c',sz:[0.5,1.5],spd:[.05,.14],drift:0},
      dark:{n:14,c:'#7c93b8',sz:[0.4,1.2],spd:[.03,.1],drift:0},
    },
    init(){
      if(this.cv) return;
      this.cv = els['vn-particles']; if(!this.cv) return;
      this.ctx = this.cv.getContext('2d');
      this.resize();
      window.addEventListener('resize', ()=>this.resize());
      this.loop();
    },
    resize(){
      if(!this.cv) return;
      const r = this.cv.getBoundingClientRect();
      this.cv.width = Math.max(1, r.width);
      this.cv.height = Math.max(1, r.height);
    },
    config(scene){
      this.init();
      const p = this.PRESETS[scene]||this.PRESETS.dark;
      this.cfg = p;
      this.parts = [];
      for(let i=0;i<p.n;i++) this.spawn(p);
    },
    spawn(p){
      if(!this.cv) return;
      const W=this.cv.width, H=this.cv.height;
      this.parts.push({
        x:Math.random()*W, y:Math.random()*H,
        r: p.sz[0]+Math.random()*(p.sz[1]-p.sz[0]),
        vy: -(p.spd[0]+Math.random()*(p.spd[1]-p.spd[0])),
        vx: (Math.random()-0.5)*0.3,
        a: 0.2+Math.random()*0.5,
        tw: Math.random()*Math.PI*2
      });
    },
    loop(){
      this.raf = requestAnimationFrame(()=>this.loop());
      if(!this.ctx||!this.cv) return;
      const W=this.cv.width, H=this.cv.height, ctx=this.ctx;
      ctx.clearRect(0,0,W,H);
      if(!this.cfg) return;
      const c=this.cfg.c, drift=this.cfg.drift;
      for(let i=0;i<this.parts.length;i++){
        const p=this.parts[i];
        p.y += p.vy; p.x += p.vx + drift; p.tw += 0.04;
        const tw = 0.6+0.4*Math.sin(p.tw);
        if(p.y < -4){ p.y = H+4; p.x = Math.random()*W; }
        if(p.x < -4) p.x = W+4; if(p.x > W+4) p.x = -4;
        ctx.globalAlpha = p.a*tw;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    stop(){ if(this.raf){ cancelAnimationFrame(this.raf); this.raf=null; } }
  }
};
