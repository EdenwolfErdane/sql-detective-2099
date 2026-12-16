/* ============ ВИЗУАЛ: canvas-фон, зерно, частицы ============ */
const Visuals = {
  bg:null, bgx:0, grain:null, gctx:null, particles:[],
  init(){
    this.bg=document.getElementById('bg');
    this.grain=document.getElementById('grain');
    if(this.bg){
      const c=this.bg; const ctx=c.getContext('2d');
      const rsz=()=>{c.width=innerWidth*devicePixelRatio; c.height=innerHeight*devicePixelRatio;
        c.style.width=innerWidth+'px'; c.style.height=innerHeight+'px'};
      rsz(); addEventListener('resize',rsz);
      // частицы — дрейфующие пылинки серверной
      this.particles=[];
      const N = State.reduced?14:60;
      for(let i=0;i<N;i++) this.particles.push({
        x:Math.random(), y:Math.random(), vx:(Math.random()-.5)*0.00008,
        vy:(Math.random()-.5)*0.00008, r:Math.random()*1.6+.4, a:Math.random()*.4+.1
      });
      this.bctx=ctx;
      this.loop();
    }
    if(this.grain && State.fxOn){
      const g=this.grain; const gx=g.getContext('2d');
      const rsz2=()=>{g.width=160; g.height=160};
      rsz2();
      this.gctx=gx;
      this.drawGrain();
      setInterval(()=>{ if(State.fxOn&&!State.reduced) this.drawGrain() }, 120);
    }
  },
  drawGrain(){
    const gx=this.gctx; if(!gx) return;
    const img=gx.createImageData(160,160);
    for(let i=0;i<img.data.length;i+=4){
      const v=Math.random()*255;
      img.data[i]=v; img.data[i+1]=v; img.data[i+2]=v; img.data[i+3]=Math.random()*40;
    }
    gx.putImageData(img,0,0);
  },
  loop(){
    const ctx=this.bctx; if(!ctx) return;
    const W=this.bg.width, H=this.bg.height, DPR=devicePixelRatio;
    ctx.clearRect(0,0,W,H);
    // фон-градиент
    const grd=ctx.createRadialGradient(W*0.5,H*0.4,0,W*0.5,H*0.5,Math.max(W,H)*0.7);
    grd.addColorStop(0,'#0a1020'); grd.addColorStop(1,'#05070f');
    ctx.fillStyle=grd; ctx.fillRect(0,0,W,H);
    // движущаяся сетка-перспектива (дальний план)
    if(State.fxOn){
      ctx.save(); ctx.globalAlpha=0.12;
      ctx.strokeStyle='#00ff9c'; ctx.lineWidth=1*DPR;
      this.bgx=(this.bgx+0.15)%40;
      const step=40*DPR;
      for(let x=-step+this.bgx*DPR; x<W; x+=step){
        ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke();
      }
      for(let y=0;y<H;y+=step){
        ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke();
      }
      ctx.restore();
      // частицы
      ctx.save();
      for(const p of this.particles){
        p.x+=p.vx; p.y+=p.vy;
        if(p.x<0)p.x=1; if(p.x>1)p.x=0; if(p.y<0)p.y=1; if(p.y>1)p.y=0;
        ctx.globalAlpha=p.a;
        ctx.fillStyle='#19d3ff';
        ctx.beginPath();
        ctx.arc(p.x*W, p.y*H, p.r*DPR, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    }
    requestAnimationFrame(()=>this.loop());
  }
};

