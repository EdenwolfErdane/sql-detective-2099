'use strict';

/* ============================================================
 * ECHO://QUERY — audio.js
 * Процедурный Web Audio: эмбиент-дрон, эффекты, тайпинг, глитч.
 * Громкость (0..1) хранится в State.volume, mute — в State.muted.
 * ============================================================ */

const Audio = {
  ctx:null, master:null, musicBus:null, sfxBus:null,
  hum:null, pad:null,
  enabled:true,

  init(){
    if(this.ctx) return;
    try{
      const AC = window.AudioContext||window.webkitAudioContext;
      this.ctx = new AC();
      // две шины: музыка (эмбиент) и эффекты — у каждой своя громкость
      this.master = this.ctx.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.6;
      this.musicBus.connect(this.master);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.9;
      this.sfxBus.connect(this.master);

      this.applyVolume();
      this.startAmbient();
    }catch(e){ this.enabled=false }
  },

  resume(){ if(this.ctx&&this.ctx.state==='suspended') this.ctx.resume() },

  /* === громкость === */
  applyVolume(){
    if(!this.master) return;
    const v = State.muted ? 0 : (State.volume==null?0.7:State.volume);
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  },
  setVolume(v){
    State.volume = Math.max(0, Math.min(1, v));
    if(State.muted) State.muted = false; // движение слайдера включает звук
    this.applyVolume(); save();
  },
  setMuted(m){
    State.muted = m;
    this.applyVolume(); save();
    if(!m) this.resume();
  },
  toggleMute(){ this.setMuted(!State.muted); return State.muted; },

  /* === эмбиент: низкий гул серверной + тёплый пэд === */
  startAmbient(){
    if(!this.ctx) return;
    const ctx = this.ctx;
    // гул
    const o1=ctx.createOscillator(), o2=ctx.createOscillator(), g=ctx.createGain();
    o1.type='sine'; o1.frequency.value=55;
    o2.type='sine'; o2.frequency.value=82.4;
    g.gain.value=0.05;
    o1.connect(g); o2.connect(g); g.connect(this.musicBus);
    o1.start(); o2.start();
    this.hum=g;
    const lfo=ctx.createOscillator(), lg=ctx.createGain();
    lfo.frequency.value=0.07; lg.gain.value=0.02;
    lfo.connect(lg); lg.connect(g.gain); lfo.start();

    // мистический пэд: три расстроенных осциллятора через реверб
    const padGain = ctx.createGain(); padGain.gain.value=0.025;
    const filter = ctx.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=420; filter.Q.value=2;
    padGain.connect(filter); filter.connect(this.musicBus);
    const freqs=[110, 138.6, 164.8]; // A2, C#3, E3 — минорное трезвучие
    this.padOscs=[];
    for(const f of freqs){
      const o=ctx.createOscillator(); o.type='sawtooth';
      o.frequency.value=f;
      const det=ctx.createOscillator(); det.type='sine'; det.frequency.value=0.13+Math.random()*0.1;
      const detG=ctx.createGain(); detG.gain.value=1.5;
      det.connect(detG); detG.connect(o.detune); det.start();
      o.connect(padGain); o.start();
      this.padOscs.push(o);
    }
    this.pad=padGain;
    // медленный фильтр-свип
    const flfo=ctx.createOscillator(), flg=ctx.createGain();
    flfo.frequency.value=0.03; flg.gain.value=180;
    flfo.connect(flg); flg.connect(filter.frequency); flfo.start();
  },

  /* === базовый генератор тона === */
  tone(freq, dur, type='square', vol=0.12, dest){
    if(!this.ctx||State.muted) return;
    const ctx=this.ctx;
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(vol, ctx.currentTime+0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+dur);
    o.connect(g); g.connect(dest||this.sfxBus);
    o.start(); o.stop(ctx.currentTime+dur+0.02);
    return o;
  },

  /* === UI-звуки === */
  click(){ this.tone(220,0.03,'square',0.06) },
  blip(){ this.tone(660,0.025,'square',0.05) },
  type(){ this.tone(1800+Math.random()*200,0.012,'square',0.012) },
  softType(){ this.tone(900+Math.random()*120,0.01,'sine',0.008) },

  /* переход между делами / сменой экрана */
  whoosh(){
    if(!this.ctx||State.muted) return;
    const ctx=this.ctx;
    // шум через фильтр с движущейся частотой
    const bufferSize = ctx.sampleRate * 0.5;
    const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for(let i=0;i<bufferSize;i++) data[i] = (Math.random()*2-1) * (1 - i/bufferSize);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filt = ctx.createBiquadFilter(); filt.type='bandpass'; filt.Q.value=2;
    filt.frequency.setValueAtTime(200, ctx.currentTime);
    filt.frequency.exponentialRampToValueAtTime(3000, ctx.currentTime+0.4);
    const g = ctx.createGain(); g.gain.value=0.18;
    src.connect(filt); filt.connect(g); g.connect(this.sfxBus);
    src.start();
  },

  /* запуск SQL-запроса */
  run(){
    if(!this.ctx||State.muted) return;
    [330,440,550,660].forEach((f,i)=>setTimeout(()=>this.tone(f,0.06,'square',0.08), i*45));
  },

  /* успех дела */
  ok(){
    if(!this.ctx||State.muted) return;
    [523,659,784,1047].forEach((f,i)=>setTimeout(()=>this.tone(f,0.12,'triangle',0.1), i*70));
  },
  win(){
    if(!this.ctx||State.muted) return;
    const seq=[392,523,659,784,1047,1319];
    seq.forEach((f,i)=>setTimeout(()=>this.tone(f,0.18,'triangle',0.12), i*110));
  },

  /* мистическое раскрытие — нисходящий звон + хвост */
  reveal(){
    if(!this.ctx||State.muted) return;
    const ctx=this.ctx;
    [1568,1319,1047,880].forEach((f,i)=>setTimeout(()=>this.tone(f,0.5,'sine',0.06), i*60));
    // низкий «гул откровения»
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.type='sine'; o.frequency.value=220;
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.08, ctx.currentTime+0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+1.5);
    o.connect(g); g.connect(this.sfxBus);
    o.start(); o.stop(ctx.currentTime+1.6);
  },

  /* ошибка */
  err(){
    if(!this.ctx||State.muted) return;
    this.tone(140,0.18,'sawtooth',0.12);
    setTimeout(()=>this.tone(110,0.22,'sawtooth',0.12),90);
  },

  /* подсказка */
  hint(){
    this.tone(880,0.08,'sine',0.08);
    setTimeout(()=>this.tone(1175,0.1,'sine',0.08),60);
  },

  /* глитч-эффект */
  glitch(){
    if(!this.ctx||State.muted) return;
    for(let i=0;i<7;i++) setTimeout(()=>this.tone(180+Math.random()*1800,0.02,'square',0.05), i*18);
  },

  /* «призрак» — далёкий шёпот */
  ghost(){
    if(!this.ctx||State.muted) return;
    const ctx=this.ctx;
    const o=ctx.createOscillator(), g=ctx.createGain(), f=ctx.createBiquadFilter();
    o.type='sawtooth'; o.frequency.value=60+Math.random()*40;
    f.type='bandpass'; f.frequency.value=400+Math.random()*600; f.Q.value=6;
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.05, ctx.currentTime+0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+1.8);
    o.connect(f); f.connect(g); g.connect(this.musicBus);
    o.start(); o.stop(ctx.currentTime+2);
  }
};
