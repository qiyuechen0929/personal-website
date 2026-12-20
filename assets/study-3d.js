/* ChenQiyue 3D Study Engine — lazy-loaded on demand when entering the 3D room */
(function initStudy3DBundle() {
"use strict";
const CONFIG = window.CONFIG;
/* ---------------- 小工具 ---------------- */
const $ = s => document.querySelector(s);
const lerp = (a,b,t)=>a+(b-a)*t;
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const easeIO = p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
const easeOut = p=>1-Math.pow(1-p,3);
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const tweens=[];
function tween(o){ o.t0=performance.now(); tweens.push(o); return o; }
function stepTweens(now){
  for(let i=tweens.length-1;i>=0;i--){
    const w=tweens[i]; let p=(now-w.t0)/w.dur; if(p>=1)p=1;
    w.onU && w.onU((w.ease||easeIO)(p), p);
    if(p===1){ tweens.splice(i,1); w.onC && w.onC(); }
  }
}
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);

/* ================================================================
   声音引擎（全部 WebAudio 实时合成，无任何音频文件）
   ================================================================ */
const Audio8 = {
  ctx:null, master:null, musicGain:null, on:false, musicTimer:null,
  init(){
    if(this.ctx) return;
    try{
      this.ctx = new (window.AudioContext||window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value=.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value=0;
      this.musicGain.connect(this.master);
    }catch(e){}
  },
  now(){ return this.ctx ? this.ctx.currentTime : 0; },
  env(g,t0,a,peak,dur){
    g.gain.setValueAtTime(0.0001,t0);
    g.gain.linearRampToValueAtTime(peak,t0+a);
    g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  },
  tone(freq0,freq1,dur,type,peak,when=0,dest){
    if(!this.ctx) return;
    const t0=this.now()+when;
    const o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type||"sine";
    o.frequency.setValueAtTime(freq0,t0);
    if(freq1) o.frequency.exponentialRampToValueAtTime(Math.max(1,freq1),t0+dur);
    this.env(g,t0,0.008,peak||.18,dur);
    o.connect(g); g.connect(dest||this.master);
    o.start(t0); o.stop(t0+dur+.05);
  },
  noise(dur,peak,f0,f1,when=0){
    if(!this.ctx) return;
    const t0=this.now()+when, n=Math.floor(this.ctx.sampleRate*dur);
    const buf=this.ctx.createBuffer(1,n,this.ctx.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
    const src=this.ctx.createBufferSource(); src.buffer=buf;
    const f=this.ctx.createBiquadFilter(); f.type="bandpass";
    f.frequency.setValueAtTime(f0||1200,t0);
    if(f1) f.frequency.exponentialRampToValueAtTime(f1,t0+dur);
    f.Q.value=.9;
    const g=this.ctx.createGain(); this.env(g,t0,0.005,peak||.12,dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t0); src.stop(t0+dur);
  },
  blip(){ this.tone(880,660,.09,"sine",.10); },
  tvOn(){ this.tone(1600,120,.14,"square",.045); this.noise(.16,.09,2200,9000); this.tone(70,42,.22,"sine",.16,.04); },
  rainStart(){
    this.init(); if(!this.ctx || this.rain) return;
    const sr=this.ctx.sampleRate, n=sr*4;
    const buf=this.ctx.createBuffer(1,n,sr), d=buf.getChannelData(0);
    for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*.55;
    const src=this.ctx.createBufferSource(); src.buffer=buf; src.loop=true;
    const hp=this.ctx.createBiquadFilter(); hp.type="highpass"; hp.frequency.value=900;
    const lp=this.ctx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=5200;
    const g=this.ctx.createGain(); g.gain.value=0;
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.master);
    src.start(this.now());
    g.gain.linearRampToValueAtTime(.11, this.now()+2.4);
    this.rain={src,g,lp};
    // 偶尔一滴
    const drop=()=>{
      if(!this.rain) return;
      this.tone(900+Math.random()*700, 220, .06, "sine", .02+Math.random()*.02);
      this.rainTimer=setTimeout(drop, 900+Math.random()*2600);
    };
    drop();
  },
  rainStop(){
    if(!this.rain) return;
    clearTimeout(this.rainTimer);
    try{
      const {src,g}=this.rain, t=this.now();
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value,t);
      g.gain.linearRampToValueAtTime(0,t+1.2);
      src.stop(t+1.4);
    }catch(e){}
    this.rain=null;
  },
  shutter(){ this.noise(.06,.18,1400,6000); this.tone(2200,1600,.05,"square",.03,.06); },
  hoverBlip(){ this.tone(1320,1560,.05,"sine",.035); },
  lampClick(){ this.noise(.04,.2,2600); this.tone(140,90,.12,"triangle",.22); },
  whoosh(){ this.noise(.32,.10,300,3200); },
  flip(){ this.noise(.18,.07,900,2400); },
  knock(){ this.tone(180,120,.1,"triangle",.3); this.tone(170,110,.1,"triangle",.28,.14); },
  creak(){ this.tone(120,420,.7,"sawtooth",.028); this.noise(.7,.02,200,900); },
  meow(){
    if(!this.ctx) return;
    const t0=this.now(), o=this.ctx.createOscillator(), g=this.ctx.createGain(), v=this.ctx.createOscillator(), vg=this.ctx.createGain();
    o.type="sine"; v.frequency.value=11; vg.gain.value=24;
    v.connect(vg); vg.connect(o.frequency);
    o.frequency.setValueAtTime(640,t0);
    o.frequency.exponentialRampToValueAtTime(880,t0+.12);
    o.frequency.exponentialRampToValueAtTime(390,t0+.5);
    this.env(g,t0,.02,.16,.55);
    o.connect(g); g.connect(this.master);
    v.start(t0); o.start(t0); o.stop(t0+.6); v.stop(t0+.6);
  },
  /* 极简芯片音乐：原创 16 步小循环 */
  song:{
    lead:[0,7,12,7, 10,7,5,7, 0,7,12,15, 14,12,10,7],
    bass:[0,0,-5,-5, -7,-7,-5,-5],
    step:0
  },
  note(semi,base){ return base*Math.pow(2,semi/12); },
  musicStart(){
    if(!this.ctx || this.musicTimer) return;
    this.on=true; $("#btn-music").classList.add("live");
    this.musicGain.gain.cancelScheduledValues(this.now());
    this.musicGain.gain.linearRampToValueAtTime(.16,this.now()+.8);
    const stepDur=60/112/2;
    const tick=()=>{
      if(!this.on) return;
      const s=this.song, i=s.step%16;
      this.tone(this.note(s.lead[i],523.25),null,stepDur*.92,"square",.16,0,this.musicGain);
      if(i%2===0) this.tone(this.note(s.bass[(i/2)|0],130.8),null,stepDur*1.8,"triangle",.3,0,this.musicGain);
      if(i%4===2) this.noise(.03,.05,6000,9000,0);
      s.step++;
      this.musicTimer=setTimeout(tick,stepDur*1000);
    };
    tick();
  },
  musicStop(){
    this.on=false; $("#btn-music").classList.remove("live");
    clearTimeout(this.musicTimer); this.musicTimer=null;
    if(this.ctx) this.musicGain.gain.linearRampToValueAtTime(0,this.now()+.4);
  }
};

/* ================================================================
   3D 场景
   ================================================================ */
const stage=$("#stage");
let renderer,scene,camera;
let hemi,sun,lampSpot,lampFill,screenGlow,flash;
let room={};
const interact=[];   // 可交互物件
const dots=[];       // 指引点
const clock=new THREE.Clock();
let dayMix=0, dayGoal=0, lampOn=true, lampFade=1;

function makeCanvas(w,h){ const c=document.createElement("canvas"); c.width=w; c.height=h; return c; }

/* ---- 窗外天空（Canvas 纹理：日/月/星/城市剪影） ---- */
const sky={ canvas:makeCanvas(512,320), stars:[], dirty:true };
for(let i=0;i<90;i++) sky.stars.push({x:Math.random(),y:Math.random()*.7,r:Math.random()*1.3+.4,tw:Math.random()*6});
function drawSky(mix,t){
  const g=sky.canvas.getContext("2d"), W=512,H=320;
  const late=(typeof lateNight!=="undefined"&&lateNight)?1:0;
  const top=[lerp(lerp(10,4,late),110,mix)|0, lerp(lerp(13,6,late),175,mix)|0, lerp(lerp(34,20,late),225,mix)|0];
  const bot=[lerp(lerp(38,12,late),208,mix)|0, lerp(lerp(46,18,late),232,mix)|0, lerp(lerp(84,40,late),250,mix)|0];
  const grad=g.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,`rgb(${top[0]},${top[1]},${top[2]})`);
  grad.addColorStop(1,`rgb(${bot[0]},${bot[1]},${bot[2]})`);
  g.fillStyle=grad; g.fillRect(0,0,W,H);
  // 星星
  g.fillStyle="#fff";
  for(const s of sky.stars){
    g.globalAlpha=(1-mix)*(.4+.6*Math.abs(Math.sin(t*1.4+s.tw)));
    g.beginPath(); g.arc(s.x*W,s.y*H,s.r,0,7); g.fill();
  }
  g.globalAlpha=1;
  // 太阳随 mix 升起、月亮随 mix 落下（横向轻微漂移）
  const cx=W*.5+(.5-mix)*W*.3, cy=H*.9-mix*H*.62;
  const mx=W*.5+(mix-.5)*W*.3, my=H*.9-(1-mix)*H*.62;
  if(mix<.98){ // 月亮（带光晕）
    g.globalAlpha=1-mix;
    const mg=g.createRadialGradient(mx,my,6,mx,my,58);
    mg.addColorStop(0,"rgba(250,246,220,.9)"); mg.addColorStop(.45,"rgba(240,236,200,.28)"); mg.addColorStop(1,"rgba(240,236,200,0)");
    g.fillStyle=mg; g.beginPath(); g.arc(mx,my,58,0,7); g.fill();
    g.fillStyle="#f7f3df"; g.beginPath(); g.arc(mx,my,30,0,7); g.fill();
    g.fillStyle=grad; g.beginPath(); g.arc(mx+13,my-7,26,0,7); g.fill();
    g.globalAlpha=1;
  }
  if(late){ // 雨：斜着往下掉
    g.strokeStyle="rgba(170,200,240,.34)"; g.lineWidth=1;
    const speed=260;
    for(let i=0;i<70;i++){
      const seed=i*37.7;
      const x=((seed*13.3+t*38)%(W+120))-60;
      const y=((seed*7.9+t*speed)%(H+80))-40;
      g.beginPath(); g.moveTo(x,y); g.lineTo(x-7,y+26); g.stroke();
    }
    g.fillStyle="rgba(120,150,190,.05)"; g.fillRect(0,0,W,H);
  }
  if(mix>.02){ // 太阳
    g.globalAlpha=mix;
    const sg=g.createRadialGradient(cx,cy,4,cx,cy,60);
    sg.addColorStop(0,"rgba(255,246,214,1)"); sg.addColorStop(.35,"rgba(255,236,170,.9)"); sg.addColorStop(1,"rgba(255,236,170,0)");
    g.fillStyle=sg; g.beginPath(); g.arc(cx,cy,60,0,7); g.fill();
    g.globalAlpha=1;
  }
  // 云（白天）
  if(mix>.05){
    g.globalAlpha=mix*.85; g.fillStyle="#fff";
    const cloud=(x,y,s)=>{ g.beginPath(); g.arc(x,y,16*s,0,7); g.arc(x+18*s,y+3*s,12*s,0,7); g.arc(x-19*s,y+4*s,11*s,0,7); g.fill(); };
    cloud(((t*8)%(W+160))-80,70,.9); cloud(((t*5+240)%(W+200))-100,120,.65);
    g.globalAlpha=1;
  }
  // 城市剪影 + 夜里亮窗
  g.fillStyle=`rgb(${lerp(16,120,mix)|0},${lerp(18,132,mix)|0},${lerp(34,150,mix)|0})`;
  let bx=0; const hs=[52,78,40,66,58,88,46,72,50,62,44,80,56];
  const winPts=[];
  for(let i=0;bx<W;i++){
    const bw=26+((i*37)%22), bh=hs[i%hs.length];
    g.fillRect(bx,H-bh,bw,bh);
    for(let wy=H-bh+6;wy<H-8;wy+=11) for(let wx=bx+4;wx<bx+bw-5;wx+=9)
      if((wx*7+wy*13)%5<2) winPts.push([wx,wy]);
    bx+=bw+6;
  }
  if(mix<.9){
    g.fillStyle="#ffd98a";
    for(const [wx,wy] of winPts){ g.globalAlpha=(1-mix)*(.35+.5*((wx+wy)%3)/2); g.fillRect(wx,wy,3.4,4.6); }
    g.globalAlpha=1;
  }
  sky.dirty=true;
}

/* ---- 显示器屏幕（Canvas 纹理：伪终端打字机） ---- */
const term={ canvas:makeCanvas(512,320), lines:[], shown:0, chars:0, mode:"idle", last:0 };
const TERM_SCRIPT=[
  "> whoami", "ChenQiyue —— 这间屋子的主人", "> cat 今日状态.txt",
  "写代码 / 看书 / 折腾新工具", "> ls ./兴趣", "编程  音乐  游戏  深夜  好工具",
  "> open ./作品", "（点我一下，看真正的清单）", "> _"
];
function drawTerm(t){
  const g=term.canvas.getContext("2d"), W=512,H=320;
  g.fillStyle="#0d1420"; g.fillRect(0,0,W,H);
  g.strokeStyle="rgba(120,200,255,.16)"; g.lineWidth=1;
  for(let y=0;y<H;y+=4){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); }
  g.font="600 17px 'Consolas','Courier New',monospace";
  g.textBaseline="top";
  let y=18;
  const all=term.mode==="idle"?TERM_SCRIPT:["> open ./作品","（清单已在旁边的卡片里展开）","> _"];
  for(let i=0;i<term.shown && i<all.length;i++){
    g.fillStyle=all[i].startsWith(">")?"#7fe3a8":"#9fd4ff";
    g.fillText(all[i],20,y); y+=34;
  }
  if(term.shown<all.length){
    const line=all[term.shown], part=line.slice(0,term.chars);
    g.fillStyle=line.startsWith(">")?"#7fe3a8":"#9fd4ff";
    g.fillText(part+(Math.floor(t*2.2)%2?"▌":""),20,y);
  } else if(Math.floor(t*1.4)%2){
    g.fillStyle="#7fe3a8"; g.fillText("▌",20,y);
  }
  // 屏幕反光
  const rg=g.createLinearGradient(0,0,W,H);
  rg.addColorStop(0,"rgba(255,255,255,.10)"); rg.addColorStop(.35,"rgba(255,255,255,0)");
  g.fillStyle=rg; g.fillRect(0,0,W,H);
}

/* ---------------- 场景搭建 ---------------- */
function initThree(){
  // preserveDrawingBuffer 会让每帧多一次全屏拷贝；拍名片时是「渲染完立刻 toDataURL」，同一帧内读得到，不需要它
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance",preserveDrawingBuffer:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio, IS_PHONE ? 1.25 : 1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  stage.appendChild(renderer.domElement);

  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x0b0d16);
  scene.fog=new THREE.Fog(0x0b0d16,18,34);

  camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,100);
  camera.fov=fitFov(camera.aspect); camera.updateProjectionMatrix();

  /* 灯光 */
  hemi=new THREE.HemisphereLight(0x33415e,0x1a1410,.32); scene.add(hemi);
  sun=new THREE.DirectionalLight(0x8fb4ff,.35);
  sun.position.set(1.5,5.5,-8); sun.target.position.set(0,0,-1);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-7; sun.shadow.camera.right=7; sun.shadow.camera.top=7; sun.shadow.camera.bottom=-3;
  sun.shadow.camera.near=1; sun.shadow.camera.far=24; sun.shadow.bias=-0.0008;
  scene.add(sun); scene.add(sun.target);

  lampSpot=new THREE.SpotLight(0xffc678,1.7,8.5,1.05,.55,1.4);
  lampSpot.castShadow=true; lampSpot.shadow.mapSize.set(512,512); lampSpot.shadow.bias=-0.002;
  scene.add(lampSpot); scene.add(lampSpot.target);
  lampFill=new THREE.PointLight(0xffb46b,.55,7,1.6); scene.add(lampFill);
  screenGlow=new THREE.PointLight(0x86c8ff,.5,3.2,1.8); scene.add(screenGlow);
  flash=new THREE.SpotLight(0xbdd7ff,0,14,.5,.8,1.8);
  scene.add(flash); scene.add(flash.target);

  /* 材质助手 */
  const M=(color,rough=.9,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
  const box=(w,h,d,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.castShadow=m.receiveShadow=true; return m;};

  /* 地板 + 地毯 */
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(11,9),M(0x8a6a4e,.85));
  floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  // 地板缝
  for(let i=-5;i<=5;i++){
    const gap=new THREE.Mesh(new THREE.PlaneGeometry(.02,9),M(0x6d5240,.95));
    gap.rotation.x=-Math.PI/2; gap.position.set(i+.5,.002,0); scene.add(gap);
  }
  const rug=new THREE.Mesh(new THREE.CircleGeometry(1.75,40),M(0xa8503f,.95));
  rug.rotation.x=-Math.PI/2; rug.scale.y=.72; rug.position.set(.3,.012,-1.6); rug.receiveShadow=true; scene.add(rug);
  const rugIn=new THREE.Mesh(new THREE.CircleGeometry(1.35,40),M(0xc98a6b,.95));
  rugIn.rotation.x=-Math.PI/2; rugIn.scale.y=.72; rugIn.position.set(.3,.016,-1.6); rugIn.receiveShadow=true; scene.add(rugIn);

  /* 两面墙（后 + 左），开放式右前 = 娃娃屋视角 */
  const wallMat=M(0xd8c9bd,.95);
  const wallB=new THREE.Mesh(new THREE.PlaneGeometry(11,4.4),wallMat);
  wallB.position.set(0,2.2,-4.5); wallB.receiveShadow=true; scene.add(wallB);
  const wallL=new THREE.Mesh(new THREE.PlaneGeometry(9,4.4),wallMat.clone());
  wallL.rotation.y=Math.PI/2; wallL.position.set(-5.5,2.2,0); wallL.receiveShadow=true; scene.add(wallL);
  // 踢脚线
  const skirtB=box(11,.22,.05,M(0xf2ece4,.8)); skirtB.position.set(0,.11,-4.47); scene.add(skirtB);
  const skirtL=box(.05,.22,9,M(0xf2ece4,.8)); skirtL.position.set(-5.47,.11,0); scene.add(skirtL);
  room.wallB=wallB; room.wallL=wallL;
  /* 天花板：法线朝下，相机在下方时可见、升高后自动消失（背面剔除） */
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(11,9),M(0xcabfb2,1));
  ceil.rotation.x=Math.PI/2; ceil.position.set(0,4.4,0); scene.add(ceil);

  /* ---- 窗户（后墙） ---- */
  const winG=new THREE.Group(); winG.position.set(.4,2.35,-4.48);
  const frameMat=M(0xf5efe6,.6);
  const fw=2.5,fh=1.8,ft=.1;
  [[0,fh/2,fw+ft*2,ft],[0,-fh/2,fw+ft*2,ft],[-fw/2,0,ft,fh],[fw/2,0,ft,fh],[0,0,ft*.7,fh],[0,0,fw,ft*.7]]
    .forEach(([x,y,w,h])=>{const f=box(w,h,.09,frameMat); f.position.set(x,y,0); winG.add(f);});
  const skyTex=new THREE.CanvasTexture(sky.canvas);
  skyTex.encoding=THREE.sRGBEncoding; sky.tex=skyTex;
  const skyPlane=new THREE.Mesh(new THREE.PlaneGeometry(fw-.05,fh-.05),
    new THREE.MeshBasicMaterial({map:skyTex}));
  skyPlane.position.z=-.12; winG.add(skyPlane);
  // 雨幕：独立一层，透明，只在深夜模式可见
  const rainCv=makeCanvas(256,192);
  const rainTex=new THREE.CanvasTexture(rainCv);
  const rainMesh=new THREE.Mesh(new THREE.PlaneGeometry(fw-.08,fh-.08),
    new THREE.MeshBasicMaterial({map:rainTex,transparent:true,opacity:0,depthWrite:false}));
  rainMesh.position.z=.075; winG.add(rainMesh);   // 世界坐标约 -4.40，落在窗框前面
  room.rainMesh=rainMesh; room.rainCv=rainCv; room.rainCtx=rainCv.getContext("2d"); room.rainTex=rainTex;
  const sill=box(fw+.4,.09,.3,frameMat); sill.position.set(0,-fh/2-.06,.1); winG.add(sill);
  scene.add(winG);
  room.winGlow=new THREE.Mesh(new THREE.PlaneGeometry(fw+.9,fh+.8),
    new THREE.MeshBasicMaterial({color:0x9fc4ff,transparent:true,opacity:.04,blending:THREE.AdditiveBlending,depthWrite:false}));
  room.winGlow.position.set(.4,2.35,-4.46); scene.add(room.winGlow);

  /* ---- 窗户丁达尔体积光束（Volumetric Sunbeams） ---- */
  {
    const bCv=makeCanvas(128,256), bCtx=bCv.getContext("2d");
    const bg=bCtx.createLinearGradient(0,0,0,256);
    bg.addColorStop(0,"rgba(255,244,218,.42)");
    bg.addColorStop(.32,"rgba(255,232,188,.18)");
    bg.addColorStop(.72,"rgba(255,220,165,.05)");
    bg.addColorStop(1,"rgba(255,220,165,0)");
    bCtx.fillStyle=bg; bCtx.fillRect(0,0,128,256);
    // 两侧羽化遮罩，去掉硬边
    bCtx.globalCompositeOperation="destination-in";
    const hg=bCtx.createLinearGradient(0,0,128,0);
    hg.addColorStop(0,"rgba(0,0,0,0)"); hg.addColorStop(.24,"rgba(0,0,0,1)");
    hg.addColorStop(.76,"rgba(0,0,0,1)"); hg.addColorStop(1,"rgba(0,0,0,0)");
    bCtx.fillStyle=hg; bCtx.fillRect(0,0,128,256);
    const bTex=new THREE.CanvasTexture(bCv);
    const beamMat=new THREE.MeshBasicMaterial({
      map:bTex, color:0x9fc4ff, transparent:true, opacity:.06,
      blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide
    });
    const beamG=new THREE.Group();
    [
      {x:.4,  y:1.55, z:-2.95, w:2.35, h:3.9, rx:-.66, ry:.12},
      {x:.75, y:1.45, z:-2.75, w:1.65, h:3.6, rx:-.64, ry:.36},
      {x:.05, y:1.50, z:-3.05, w:1.45, h:3.5, rx:-.68, ry:-.18}
    ].forEach(cfg=>{
      const m=new THREE.Mesh(new THREE.PlaneGeometry(cfg.w,cfg.h),beamMat);
      m.position.set(cfg.x,cfg.y,cfg.z); m.rotation.set(cfg.rx,cfg.ry,0);
      beamG.add(m);
    });
    scene.add(beamG);
    room.sunBeams=beamMat;
  }

  /* ---- 书桌 ---- */
  const deskG=new THREE.Group(); deskG.position.set(.4,0,-3.35);
  const wood=M(0x9a6b45,.7);
  const dtop=box(3.3,.09,1.35,wood); dtop.position.y=.94; deskG.add(dtop);
  [[-1.5,-.55],[1.5,-.55],[-1.5,.55],[1.5,.55]].forEach(([x,z])=>{
    const leg=box(.09,.9,.09,wood); leg.position.set(x,.45,z); deskG.add(leg);
  });
  const drawer=box(.9,.5,1.1,M(0x8a5d3c,.72)); drawer.position.set(1.05,.63,0); deskG.add(drawer);
  room.drawer=drawer;
  // 桌上那叠便利贴：最新的一张会显示在这里
  const nCv=makeCanvas(256,256), nCtx=nCv.getContext("2d");
  const nTex=new THREE.CanvasTexture(nCv); nTex.anisotropy=4;
  const notePad=new THREE.Mesh(new THREE.PlaneGeometry(.4,.4),
    new THREE.MeshStandardMaterial({map:nTex,roughness:.92,metalness:0}));
  notePad.rotation.x=-Math.PI/2; notePad.rotation.z=.16;
  notePad.position.set(-.98,1.0,-2.98);
  scene.add(notePad);
  room.noteCv=nCv; room.noteCtx=nCtx; room.noteTex=nTex; room.notePad=notePad;
  [[-.006,-.07,0xe3d9a6],[-.012,.1,0xd7dcb4]].forEach(([y,rot,cl])=>{
    const q=new THREE.Mesh(new THREE.PlaneGeometry(.42,.42), M(cl,.95));
    q.rotation.x=-Math.PI/2; q.rotation.z=rot;
    q.position.set(-.96,.999+y,-2.96+y*2);
    scene.add(q);
  });
  fnPaintNote("留给下一个人一句话。");
  for(let i=0;i<3;i++){const kn=box(.12,.03,.03,M(0xd8b98a,.4,.6)); kn.position.set(1.05,.8-i*.17,.56); deskG.add(kn);}
  scene.add(deskG);

  /* ---- 显示器（伪终端） ---- */
  const monG=new THREE.Group(); monG.position.set(-.3,.985,-3.55);
  const shell=M(0x23252c,.5,.3);
  const stand=box(.34,.3,.06,shell); stand.position.y=.12; monG.add(stand);
  const sbase=box(.5,.04,.3,shell); sbase.position.y=.02; monG.add(sbase);
  const bezel=box(1.18,.74,.055,shell); bezel.position.set(0,.62,0); bezel.rotation.x=-.06; monG.add(bezel);
  term.tex=new THREE.CanvasTexture(term.canvas); term.tex.encoding=THREE.sRGBEncoding;
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(1.08,.64),
    new THREE.MeshBasicMaterial({map:term.tex}));
  screen.position.set(0,.625,.032); screen.rotation.x=-.06; monG.add(screen);
  deskG2(monG);
  function deskG2(g){ g.traverse(o=>{if(o.isMesh){o.castShadow=true;}}); scene.add(g); }
  screenGlow.position.set(-.3,1.7,-3.2);
  room.screen=screen;

  /* 键盘 + 马克杯 + 小绿植 + 书堆 */
  const kb=box(.85,.035,.3,M(0x2b2d34,.5,.2)); kb.position.set(-.3,.99,-2.9); kb.rotation.y=.03; scene.add(kb);
  const mug=new THREE.Mesh(new THREE.CylinderGeometry(.07,.06,.12,18),M(0xd66a5f,.6));
  mug.position.set(.95,1.05,-2.85); mug.castShadow=true; scene.add(mug);
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(.09,.07,.14,14),M(0xb5684a,.8));
  pot.position.set(-1.25,1.06,-3.7); pot.castShadow=true; scene.add(pot);
  const leaf=M(0x5d8f57,.9);
  [[0,.16,0],[.07,.2,.03],[-.06,.19,-.04]].forEach(([x,y,z])=>{
    const s=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),leaf);
    s.position.set(-1.25+x,1.06+y,-3.7+z); s.castShadow=true; scene.add(s);
  });
  const bstack=[[0xd9844f,.34],[0x6a8fc9,.3],[0xc9b06a,.38]];
  bstack.forEach(([c,w],i)=>{
    const b=box(w,.05,w*.72,M(c,.85)); b.position.set(1.25,1.01+i*.05,-3.6); b.rotation.y=(i-1)*.16; scene.add(b);
  });

  /* ---- 台灯（主角光源） ---- */
  const lampG=new THREE.Group(); lampG.position.set(1.55,.985,-3.6);
  const lampMat=M(0x3d4048,.45,.5);
  const lb=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.04,18),lampMat); lb.castShadow=true; lampG.add(lb);
  const arm1=box(.045,.5,.045,lampMat); arm1.position.set(0,.26,0); arm1.rotation.z=.25; lampG.add(arm1);
  const arm2=box(.045,.42,.045,lampMat); arm2.position.set(-.16,.62,0); arm2.rotation.z=-.7; lampG.add(arm2);
  const shade=new THREE.Mesh(new THREE.ConeGeometry(.17,.22,20,1,true),
    new THREE.MeshStandardMaterial({color:0x3d4048,roughness:.45,metalness:.5,side:THREE.DoubleSide}));
  shade.position.set(-.33,.76,0); shade.rotation.z=.9; lampG.add(shade);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.05,12,10),
    new THREE.MeshStandardMaterial({color:0xfff2cf,emissive:0xffd98a,emissiveIntensity:1.6}));
  bulb.position.set(-.4,.71,0); lampG.add(bulb);
  scene.add(lampG);
  room.bulb=bulb;
  lampSpot.position.set(1.15,1.85,-3.6);
  lampSpot.target.position.set(.3,.9,-3.1);
  lampFill.position.set(1.2,1.7,-3.4);

  /* ---- 书架（左墙） ---- */
  const shelfG=new THREE.Group(); shelfG.position.set(-5.05,0,-1.3);
  const shelfMat=M(0x7d5638,.75);
  const sw=1.7,sd=.34,sh=2.9;
  [-sw/2,sw/2].forEach(z=>{ const p=box(sd,sh,.05,shelfMat); p.position.set(0,sh/2,z); shelfG.add(p); });
  const back=box(.05,sh,sw,M(0x6b4630,.85)); back.position.set(-sd/2+.02,sh/2,0); shelfG.add(back);
  const nShelf=4, gap=(sh-.15)/nShelf;
  const bookCols=[0xc96a5a,0xd9a05a,0x6a9fc9,0x7fb069,0xb08ac9,0x5ac0b0,0xd97f9f,0x8a9fd9,0xe0c26a,0x9fc96a];
  let glowBook=null;
  for(let s=0;s<=nShelf;s++){
    const sh2=box(sd+.04,.05,sw,shelfMat);
    sh2.position.set(0,.12+s*gap,0); shelfG.add(sh2);
    if(s===nShelf) break;
    let z=-sw/2+.09;
    const y=.12+s*gap+.05;
    let bi=0;
    while(z<sw/2-.14){
      const bw=.05+((s*7+bi*3)%4)*.014, bh=.32+((s*5+bi*7)%5)*.05;
      const isGlow=(s===1&&bi===4);
      if(!isGlow && Math.random()<.12){ z+=.09; bi++; continue; } // 留空（发光的书必留）
      const bm=new THREE.MeshStandardMaterial({color:bookCols[(s*3+bi)%bookCols.length],roughness:.85,
        emissive:isGlow?0xff9d5c:0x000000,emissiveIntensity:isGlow?.55:0});
      const b=box(.24,bh,bw,bm);
      b.position.set(.02,y+bh/2,z+bw/2);
      if(!isGlow && (s*bi)%7===3) b.rotation.x=.09;
      shelfG.add(b);
      if(isGlow) glowBook=b;
      z+=bw+.012; bi++;
    }
  }
  scene.add(shelfG);
  room.glowBook=glowBook;

  /* ---- 相框墙（后墙右侧） ---- */
  const frameG=new THREE.Group();
  const frameDefs=[[2.55,2.6,.52,.66,0xf0e6d2],[3.3,2.35,.44,.56,0xe8d9c8],[2.9,3.15,.4,.4,0xf5ead8]];
  room.frames=[];
  frameDefs.forEach(([x,y,w,h,c],i)=>{
    const fg=new THREE.Group(); fg.position.set(x,y,-4.46);
    const fr=box(w+.1,h+.1,.05,M(0x6b4a32,.6)); fg.add(fr);
    const art=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshStandardMaterial({color:c,roughness:.95,emissive:0xfff4e0,emissiveIntensity:.02}));
    art.position.z=.03; fg.add(art);
    // 极简"画"
    const dot=new THREE.Mesh(new THREE.CircleGeometry(Math.min(w,h)*.18,20),M([0xd9805f,0x6a8fc9,0x7fb069][i],.9));
    dot.position.set(-w*.16,h*.1,.04); fg.add(dot);
    const line=box(w*.5,.03,.01,M(0x8a7565,.9)); line.position.set(.02,-h*.18,.04); fg.add(line);
    fg.rotation.z=(i-1)*.035;
    frameG.add(fg); room.frames.push(fg);
  });
  scene.add(frameG);

  /* ---- 门（后墙最右） ---- */
  const doorG=new THREE.Group(); doorG.position.set(4.35,0,-4.46);
  const doorMat=M(0x8a5f40,.65);
  const doorFrame=box(1.14,2.3,.08,M(0xf2ece4,.7)); doorFrame.position.y=1.15; doorG.add(doorFrame);
  const doorPivot=new THREE.Group(); doorPivot.position.set(-.48,0,.06);
  const door=box(.98,2.16,.06,doorMat); door.position.set(.49,1.1,0); doorPivot.add(door);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),M(0xd8b98a,.35,.7));
  knob.position.set(.86,1.06,.06); doorPivot.add(knob);
  doorG.add(doorPivot);
  scene.add(doorG);
  room.doorPivot=doorPivot;

  /* ---- 边柜 + 收音机 ---- */
  const cab=box(1.05,.72,.5,M(0x8a5d3c,.72)); cab.position.set(2.6,.36,-3.6); scene.add(cab);
  const radioG=new THREE.Group(); radioG.position.set(2.6,.72,-3.6);
  const rbody=box(.52,.3,.2,M(0xc9584a,.55)); rbody.position.y=.15; radioG.add(rbody);
  const dial=new THREE.Mesh(new THREE.CircleGeometry(.05,14),M(0xf2e0c8,.4));
  dial.position.set(-.13,.17,.105); radioG.add(dial);
  room.eq=[];
  for(let i=0;i<5;i++){
    const bar=box(.04,.04+i*.012,.02,new THREE.MeshStandardMaterial({color:0x7fe3a8,emissive:0x51d88a,emissiveIntensity:.4}));
    bar.position.set(.02+i*.065,.06,.105); radioG.add(bar); room.eq.push(bar);
  }
  const ant=box(.015,.34,.015,M(0x9a9aa2,.4,.7)); ant.position.set(.2,.42,0); ant.rotation.z=-.3; radioG.add(ant);
  scene.add(radioG);

  /* ---- 电视柜 + 电视（点它放短片） ---- */
  const tvG=new THREE.Group(); tvG.position.set(-2.26,0,-4.04);
  const tvWood=M(0x6f4a30,.78);
  const tvCab=box(1.32,.52,.5,tvWood); tvCab.position.y=.26; tvG.add(tvCab);
  [-1,1].forEach(s=>{
    const dm=box(.58,.42,.02,M(0x7d5436,.7)); dm.position.set(s*.32,.27,.252); tvG.add(dm);
    const kn=new THREE.Mesh(new THREE.SphereGeometry(.024,10,8),M(0xd8b98a,.35,.75));
    kn.position.set(s*.075,.27,.268); tvG.add(kn);
  });
  const tvBody=box(.95,.72,.56,M(0xd8cbb4,.72,.04)); tvBody.position.y=.88; tvG.add(tvBody);
  const tvBezel=box(.87,.64,.03,M(0x24252b,.55,.25)); tvBezel.position.set(0,.9,.285); tvG.add(tvBezel);
  const tvCv=document.createElement("canvas"); tvCv.width=768; tvCv.height=576;
  const tvCtx=tvCv.getContext("2d");
  const tvTex=new THREE.CanvasTexture(tvCv); tvTex.encoding=THREE.sRGBEncoding;
  const tvScreen=new THREE.Mesh(new THREE.PlaneGeometry(.74,.55),new THREE.MeshBasicMaterial({map:tvTex}));
  tvScreen.position.set(0,.91,.303); tvG.add(tvScreen);
  [-1,1].forEach(s=>{
    const a=box(.014,.42,.014,M(0x9a9aa2,.4,.7)); a.position.set(s*.06,1.42,0); a.rotation.z=-s*.5; tvG.add(a);
    const ft=box(.1,.05,.3,M(0x1b1c21,.7)); ft.position.set(s*.3,.525,0); tvG.add(ft);
  });
  const tvLed=new THREE.Mesh(new THREE.SphereGeometry(.014,8,8),
    new THREE.MeshStandardMaterial({color:0xff5a4a,emissive:0xff3b28,emissiveIntensity:1.2}));
  tvLed.position.set(.36,.56,.262); tvG.add(tvLed);
  scene.add(tvG);
  room.tvScreen=tvScreen; room.tvBody=tvBody; room.tvBezel=tvBezel; room.tvCab=tvCab; room.tvG=tvG; room.tvTex=tvTex; room.tvCv=tvCv; room.tvCtx=tvCtx; room.tvLed=tvLed;
  const tvLight=new THREE.PointLight(0x8ec4ff,.3,2.6,2);
  tvLight.position.set(-2.26,1.0,-3.5); scene.add(tvLight); room.tvLight=tvLight;
  tvPaint(tvPoster ? "idle" : "off");   // 房间是懒加载的，海报可能早于这里就绪

  /* ---- 房间内保持清爽（3D 猫已移除） ---- */
  room.cat=null; room.catHead=null; room.catTail=[]; room.catState=null;

  /* ---- 粒子：尘埃 + 萤火虫 + 杯中热气 ---- */
  function makePoints(n,size,color,opacity){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(n*3),3));
    const pts=new THREE.Points(geo,new THREE.PointsMaterial({color,size,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
    pts.userData.n=n; scene.add(pts); return pts;
  }
  room.dust=makePoints(110,.02,0xffe6b8,.5);
  room.dustSeeds=[];
  for(let i=0;i<110;i++) room.dustSeeds.push({x:.3+(Math.random()-.5)*3,y:.8+Math.random()*2.4,z:-3+(Math.random()-.5)*2.4,s:Math.random()*6,v:.05+Math.random()*.12});
  room.flies=makePoints(34,.035,0xaaffc8,.0);
  room.flySeeds=[];
  for(let i=0;i<34;i++) room.flySeeds.push({x:(Math.random()-.5)*8,y:.3+Math.random()*2.2,z:(Math.random()-.5)*6,s:Math.random()*9});
  room.steam=makePoints(14,.05,0xffffff,.35);
  room.steamSeeds=[];
  for(let i=0;i<14;i++) room.steamSeeds.push({p:Math.random()});

  /* 注册可交互物件 */
  function addHot(id,label,objects,anchor,action,fly){
    const h={id,label,objects:[].concat(objects).filter(Boolean),anchor,action,fly,pulse:Math.random()*6};
    h.objects.forEach(o=>{o.userData.hot=h;});
    interact.push(h);
    return h;
  }
  addHot("monitor","电脑 · 我的作品",[bezel,screen],V3(-.3,1.65,-3.5),
    h=>flyThen(h,()=>openPanel("projects",h.anchor)),
    {yaw:.02,pitch:.18,radius:3.1,tx:-.3,ty:1.55,tz:-3.45});
  addHot("book","发光的书 · 爱好与书单",[glowBook],V3(-4.8,1.35,-1.3),
    h=>flyThen(h,()=>openPanel("hobbies",h.anchor)),
    {yaw:.78,pitch:.22,radius:3.4,tx:-4.4,ty:1.5,tz:-1.3});
  addHot("frames","相框 · 关于我",room.frames.flatMap(f=>f.children),V3(2.9,2.7,-4.4),
    h=>flyThen(h,()=>openPanel("about",h.anchor)),
    {yaw:-.32,pitch:.2,radius:4.2,tx:2.9,ty:2.1,tz:-4.2});
  addHot("door","门 · 联系我",[door,knob],V3(4.35,1.3,-4.3),
    h=>{ Audio8.knock(); setTimeout(()=>Audio8.creak(),260);
      tween({dur:900,ease:easeOut,onU:e=>{room.doorPivot.rotation.y=-e*.9;}});
      flyThen(h,()=>openPanel("contact",h.anchor)); },
    {yaw:-.5,pitch:.16,radius:4.6,tx:4.1,ty:1.4,tz:-4.2});
  addHot("window","窗户 · 切换昼夜",[skyPlane],V3(.4,2.5,-4.4),
    ()=>toggleDay(), null);
  addHot("lamp","台灯 · 开关灯",[shade,bulb],V3(1.25,1.75,-3.5),
    ()=>toggleLamp(), null);
  addHot("radio","收音机 · 放点音乐",[rbody],V3(2.6,1.0,-3.55),
    ()=>toggleMusic(), null);
  addHot("tv","电视 · 看我的短片",[tvScreen,tvBody,tvBezel],V3(-2.26,1.18,-3.95),
    h=>{ Audio8.tvOn(); openPanel("reel",h.anchor); flyTo(h.fly,1500); },
    {yaw:.08,pitch:.13,radius:2.5,tx:-2.26,ty:1.0,tz:-3.9});
  addHot("notes","便签墙 · 留一句话",[room.notePad],V3(-1.0,1.03,-2.99),
    h=>flyThen(h,()=>openPanel("notes",h.anchor)),
    {yaw:.5,pitch:.34,radius:2.5,tx:-.95,ty:1.15,tz:-2.9});
  addHot("drawer","抽屉 · 过程稿",[room.drawer],V3(1.45,.63,-2.78),
    h=>{ Audio8.flip(); drawerGoal=.26;
      flyThen(h,()=>openPanel("drawer",h.anchor)); },
    {yaw:-.3,pitch:.5,radius:3.05,tx:1.3,ty:.85,tz:-3.0});

  /* 指引点 */
  [["monitor"],["tv"],["book"],["frames"],["door"],["window"]].forEach(([id])=>{
    const h=interact.find(x=>x.id===id);
    const el=document.createElement("div"); el.className="dot";
    $("#dots").appendChild(el);
    dots.push({el,hot:h});
  });

  /* 让热点物件带一点暖色自发光，黑暗里也能被看见（猫除外——它要保持猫样） */
  interact.forEach(h=>{ if(h.id==="cat"||h.id==="tv") return;
    h.objects.forEach(o=>{
      if(o.material && o.material.isMeshStandardMaterial && o.material.emissive && o.material.emissive.getHex()===0){
        o.material.emissive.setHex(0xffc98a); o.material.emissiveIntensity=.07;
      }
    });
  });
}

/* ---------------- 相机控制 ---------------- */
const cam={yaw:.34,pitch:.27,radius:8.6,tx:.1,ty:1.35,tz:-1.6,
           gyaw:.34,gpitch:.27,gradius:8.6,gtx:.1,gty:1.35,gtz:-1.6};
const HOME={...cam};
let flying=false, flyingLock=false;
function flyTo(goal,dur=1400,onC){
  flying=true; flyingLock=true;
  const s={yaw:cam.gyaw,pitch:cam.gpitch,radius:cam.gradius,tx:cam.gtx,ty:cam.gty,tz:cam.gtz};
  stage.classList.add("cine");
  tween({dur:REDUCED?10:dur, ease:easeIO,
    onU:e=>{
      cam.gyaw=lerp(s.yaw,goal.yaw,e); cam.gpitch=lerp(s.pitch,goal.pitch,e);
      cam.gradius=lerp(s.radius,goal.radius,e);
      cam.gtx=lerp(s.tx,goal.tx,e); cam.gty=lerp(s.ty,goal.ty,e); cam.gtz=lerp(s.tz,goal.tz,e);
    },
    onC:()=>{ stage.classList.remove("cine"); flying=false;
      setTimeout(()=>{flyingLock=false;},350);
      onC&&onC(); }});
}
function flyThen(h,after){
  Audio8.whoosh();
  flyTo(h.fly,1500,after);
}

/* ---------------- 昼夜系统 ---------------- */
function applyDayNight(m,t){
  dayMix=m;
  hemi.intensity=lerp(.32,1.0,m);
  hemi.color.setHex(m>.5?0xbfd8ff:0x33415e);
  hemi.groundColor.setHex(m>.5?0xa89478:0x1a1410);
  sun.intensity=lerp(.35,1.5,m);
  sun.color.setHex(m>.5?0xfff0d0:0x8fb4ff);
  sun.position.set(lerp(1.5,-4,m), lerp(5.5,7.5,m), -8);
  const lampBase=lampOn?lerp(1.7,.5,m):0;
  lampSpot.intensity=lampBase*lampFade;
  lampFill.intensity=(lampOn?lerp(.55,.15,m):0)*lampFade;
  room.bulb.material.emissiveIntensity=lampOn?lerp(1.6,.5,m)*Math.max(lampFade,.01):0.02;
  screenGlow.intensity=lerp(.55,.2,m);
  flash.intensity=(1-m)*.5;
  room.winGlow.material.opacity=lerp(.04,.10,m);
  room.winGlow.material.color.setHex(m>.5?0xfff2cf:0x9fc4ff);
  if(room.sunBeams){
    room.sunBeams.opacity=lateNight ? .025 : lerp(.065,.22,m);
    room.sunBeams.color.setHex(lateNight ? 0x4a6fa8 : (m>.5 ? 0xffe4b0 : 0x8fb4ff));
  }
  room.flies.material.opacity=(1-m)*.8;
  room.dust.material.opacity=lerp(.5,.22,m);
  const bg=new THREE.Color().lerpColors(new THREE.Color(0x0c0b10),new THREE.Color(0xa6c8e0),m);
  scene.background=bg; scene.fog.color.copy(bg);
  if(lateNight){
    // 三点：只剩显示器和一点窗外的冷光
    hemi.intensity=.13; sun.intensity=.08;
    hemi.color.setHex(0x2b3a55); hemi.groundColor.setHex(0x0a0b10);
    lampSpot.intensity*= .45; lampFill.intensity*= .4;
    screenGlow.intensity=1.15;
    room.winGlow.material.color.setHex(0x4a6fa8);
    room.winGlow.material.opacity=.05;
    scene.background.setHex(0x05060b); scene.fog.color.setHex(0x05060b);
    room.flies.material.opacity=.15;
    document.documentElement.dataset.theme="dark";
  }
  document.documentElement.dataset.theme=m>.5?"light":"dark";
  drawSky(m,t||0);
  sky.tex.needsUpdate=true;
  try{ localStorage.setItem("room_day",m>.5?"1":"0"); }catch(e){}
}
function toggleDay(){
  Audio8.flip();
  const from=dayMix, to=dayMix>.5?0:1; dayGoal=to;
  const t0=clock.elapsedTime;
  $("#wipe").style.opacity=1;
  tween({dur:REDUCED?10:2400, ease:easeIO,
    onU:(e,p)=>{ applyDayNight(lerp(from,to,e), t0+p*3);
      renderer.toneMappingExposure=1.12-Math.sin(p*Math.PI)*.28; },
    onC:()=>{ renderer.toneMappingExposure=1.12; $("#wipe").style.opacity=0;
      toast(to? "太阳出来了，阳光斜照进了书房":"夜幕降临，台灯又成了主角"); }});
}
function toggleLamp(){
  // 连点三次 → 凌晨三点
  const now=Date.now();
  lampHits=lampHits.filter(t=>now-t<1600);
  lampHits.push(now);
  if(lampHits.length>=3){
    lampHits=[];
    setLateNight(!lateNight);
    return;
  }
  lampOn=!lampOn; Audio8.lampClick();
  const from=lampFade, to=lampOn?1:0;
  tween({dur:lampOn?450:260, ease:lampOn?easeOut:easeIO,
    onU:e=>{ lampFade=lerp(from,to,e); applyDayNight(dayMix,clock.elapsedTime); }});
  toast(lampOn?"啪。灯亮了":"啪。灯灭了");
}
function toggleMusic(){
  Audio8.init();
  if(Audio8.on) Audio8.musicStop();
  else{ Audio8.musicStart(); toast("收音机沙沙作响，然后是一首小曲子"); }
}

/* ---------------- 面板系统 ---------------- */
const ICONS={
  about:'<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7 17c1-2.4 3-3.4 5-3.4s4 1 5 3.4"/></svg>',
  projects:'<svg viewBox="0 0 24 24"><rect x="2.5" y="4" width="19" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  hobbies:'<svg viewBox="0 0 24 24"><path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 0 2 2h13"/></svg>',
  contact:'<svg viewBox="0 0 24 24"><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/><path d="M10 17l5-5-5-5M15 12H3"/></svg>'
};
const PANELS={
  thinking:{
    title:"我的博客", sub:"桌上那张手稿", ico:ICONS.about,
    html(){
      return '<p class="p-lead">平时写的东西都放在我自己的博客上 —— 技术笔记、折腾记录，偶尔的生活随笔。</p>'
        + '<a class="proj" href="https://060929.xyz" target="_blank" rel="noopener">'
        + '<b>去博客逛逛<i>060929.xyz</i></b><p>在浏览器里打开 ChenQiyue 的博客</p></a>';
    }
  },
  about:{
    title:"关于我", sub:"相框里的那个人", ico:ICONS.about,
    html(){
      const a=CONFIG.about;
      return `<p class="p-lead">${a.lead}</p>
        <p class="p-lead">${a.bio}</p>
        <div class="p-sec">速览</div>
        <div class="fact-grid">${a.facts.map(f=>`<div class="fact"><b>${f.k}</b><span>${f.v}</span></div>`).join("")}</div>
        <div class="p-sec">标签</div>
        <div class="chiprow">${a.chips.map(c=>`<span class="chip">${c}</span>`).join("")}</div>`;
    }
  },
  projects:{
    title:"作品", sub:"显示器上跑着的", ico:ICONS.projects,
    html(){
      return `<p class="p-lead">屏幕太小，真正的清单在这里。每一件都想解决一个真实的小问题。</p>`+
        CONFIG.projects.map(p=>`<a class="proj" ${p.link?`href="${p.link}" target="_blank" rel="noopener"`:''}>
          <b>${p.name}<i>${p.tag}</i></b><p>${p.desc}</p></a>`).join("");
    }
  },
  hobbies:{
    title:"爱好与书单", sub:"从书架上抽出来的", ico:ICONS.hobbies,
    html(){
      const h=CONFIG.hobbies;
      return `<p class="p-lead">时间花在哪，人就是什么样的。</p>
        <div class="chiprow">${h.chips.map(c=>`<span class="chip">${c}</span>`).join("")}</div>
        <div class="p-sec">最近在读</div>
        ${h.books.map(b=>`<div class="book"><em>${b.name}</em><span>${b.by}</span></div>`).join("")}`;
    }
  },
  notes:{
    title:"便签墙", sub:"桌上那叠便利贴", ico:ICONS.about,
    html(){
      return `<p class="p-lead">路过的人可以撕一张贴上去。最多 48 个字，贴完就留在这儿了。</p>
        <div class="nw-stat"><b id="note-total">墙上 —</b><i id="note-latest"></i></div>
        <div class="nw-wall" id="note-list"></div>
        <div class="nw-form">
          <div class="nw-field">
            <textarea id="note-text" maxlength="48" placeholder="写点什么，贴在墙上…"></textarea>
            <div class="nw-bar"><i id="note-bar"></i></div>
          </div>
          <div class="nw-row">
            <input id="note-name" maxlength="12" placeholder="署名（可不填）">
            <button class="nw-send" id="note-send"><svg viewBox="0 0 24 24"><path d="M12 15.5V4.5M7.5 9L12 4.5 16.5 9M5 19.5h14"/></svg>贴上</button>
          </div>
        </div>`;
    },
    after(){ notesWire(); }
  },
  drawer:{
    title:"抽屉里", sub:"桌子右边那个抽屉", ico:ICONS.about,
    html(){
      const items = CONFIG.drawer || [];
      return `<p class="p-lead">抽屉里没有成品，只有过程 —— 半成品的版本、被推翻的草稿，还有做到一半就停下的东西。</p>`
        + items.map(d=>`<div class="drw"><img src="${d.img}" alt="${d.name}" loading="lazy">
            <div><b>${d.name}<i>${d.year}</i></b><p>${d.desc}</p></div></div>`).join("")
        + `<div class="drw-empty">还有几个抽屉是空的 —— 等哪天翻出来再往里丢。</div>`;
    }
  },
  contact:{
    title:"联系我", sub:"门一直虚掩着", ico:ICONS.contact,
    html(){
      return `<p class="p-lead">推门出来的人，我都欢迎。找我——</p>`+
        CONFIG.socials.map(s=>`<a class="soc" href="${s.url}" target="_blank" rel="me noopener">
          <svg viewBox="0 0 24 24"><path d="M10 14a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7-7.1L11 6"/><path d="M14 10a5 5 0 0 0-7.1 0l-2.4 2.4a5 5 0 0 0 7 7.1L13 18"/></svg>
          <b>${s.name}</b><span>${s.note}</span></a>`).join("")+
        `<p class="p-lead" style="margin-top:14px; font-size:12px; color:var(--muted)">${CONFIG.footer}</p>`;
    }
  },
  reel:{
    title:"电视", sub:"短片《推门进去：陈启粤的书房》· 90″", ico:ICONS.projects,
    html(){
      const src=innerWidth<=820?"vendor/reel/reel-720.mp4?v=5":"vendor/reel/reel-1080.mp4?v=5";
      return `<div class="tv-wrap"><video id="tvVideo" class="tv-video" playsinline controls
          preload="auto" poster="vendor/reel/poster.jpg?v=4" src="${src}"
          aria-label="个人短片《推门进去：陈启粤的书房》，90 秒，含配乐"></video></div>
        <div class="tv-meta"><span class="chip">90 秒</span><span class="chip">60 fps</span><span class="chip">Three.js · GLSL</span><span class="chip">128 BPM</span></div>
        <p class="p-lead">Remotion + Three.js + 自定义 GLSL Shader 与 128 BPM 代码合成配乐逐帧渲染 —— Win98 撕膜、3D 推门、DevTools 拽歪黑边、书桌失重、拍立得抓拍与实时 ASCII / 4D X 光。</p>`;
    }
  }
};
/* ---------------- 电视屏幕 ---------------- */
let tvPoster=null, tvLastT=0, lastReelFrame=0;
function tvPaint(mode){
  const r=room; if(!r.tvCtx) return;
  const c=r.tvCv, x=r.tvCtx, w=c.width, h=c.height;
  x.fillStyle="#05070b"; x.fillRect(0,0,w,h);
  if(tvPoster){
    const s=Math.max(w/tvPoster.width,h/tvPoster.height);
    const dw=tvPoster.width*s, dh=tvPoster.height*s;
    x.globalAlpha=mode==="off"?.3:1;
    x.drawImage(tvPoster,(w-dw)/2,(h-dh)/2,dw,dh);
    x.globalAlpha=1;
  }
  x.fillStyle="rgba(0,0,0,.20)";
  for(let y=0;y<h;y+=3) x.fillRect(0,y,w,1);
  const g=x.createRadialGradient(w/2,h/2,h*.18,w/2,h/2,h*.8);
  g.addColorStop(0,"rgba(0,0,0,0)"); g.addColorStop(1,"rgba(0,0,0,.55)");
  x.fillStyle=g; x.fillRect(0,0,w,h);
  if(mode!=="on"){
    x.save(); x.translate(w/2,h/2);
    x.save();
    x.shadowColor="rgba(0,0,0,.7)"; x.shadowBlur=18; x.shadowOffsetY=6;
    x.strokeStyle="rgba(255,255,255,.92)"; x.lineWidth=7;
    x.beginPath(); x.arc(0,0,88,0,6.283); x.stroke();
    x.fillStyle="#fff"; x.beginPath(); x.moveTo(-26,-34); x.lineTo(46,0); x.lineTo(-26,34); x.closePath(); x.fill();
    x.restore();
    x.restore();
  }
  r.tvTex.needsUpdate=true;
}
(function loadTvPoster(){
  const img=new Image();
  img.onload=()=>{ tvPoster=img; tvPaint("idle"); };
  img.onerror=()=>tvPaint("idle");
  img.src="vendor/reel/poster.jpg?v=4";
})();
let reelMusicBack=false;
function reelLight(){
  document.documentElement.classList.add("reel-live");
  try{ if(renderer) renderer.setPixelRatio(1); }catch(e){}
  // 收音机先关掉：两路声音一起响会互相打架
  try{ if(Audio8.on){ Audio8.musicStop(); reelMusicBack=true; } }catch(e){}
  tvResume();
}
function reelHeavy(){
  document.documentElement.classList.remove("reel-live");
  try{ if(renderer) renderer.setPixelRatio(Math.min(devicePixelRatio, IS_PHONE?1.25:1.5)); }catch(e){}
  if(reelMusicBack){ reelMusicBack=false; try{ Audio8.musicStart(); }catch(e){} }
}
function tvResume(){
  const v=document.getElementById("tvVideo"); if(!v) return;
  const go=()=>{ try{ if(tvLastT>.4 && tvLastT<v.duration-1) v.currentTime=tvLastT; }catch(e){}
    v.play().catch(()=>{}); };
  if(v.readyState>=1) go(); else v.addEventListener("loadedmetadata",go,{once:true});
}
function tvFreeze(){
  const v=document.getElementById("tvVideo"); if(!v) return;
  tvLastT=v.currentTime||0;
  try{
    const r=room, c=r.tvCv, x=r.tvCtx, w=c.width, h=c.height;
    const vw=v.videoWidth||16, vh=v.videoHeight||9;
    const s=Math.max(w/vw,h/vh), dw=vw*s, dh=vh*s;
    x.fillStyle="#05070b"; x.fillRect(0,0,w,h);
    x.drawImage(v,(w-dw)/2,(h-dh)/2,dw,dh);
    x.fillStyle="rgba(0,0,0,.20)"; for(let y=0;y<h;y+=3) x.fillRect(0,y,w,1);
    r.tvTex.needsUpdate=true;
  }catch(e){}
  v.pause();
}
let panelName=null, panelOpenedAt=0;
function projectToScreen(v){
  const p=v.clone().project(camera);
  return {x:(p.x*.5+.5)*innerWidth, y:(-p.y*.5+.5)*innerHeight, behind:p.z>1};
}
function openPanel(name,anchor){
  const def=PANELS[name]; if(!def) return;
  const panel=$("#panel");
  const origin=anchor?projectToScreen(anchor):{x:innerWidth/2,y:innerHeight/2};
  const fill=()=>{
    $("#panel-ico").innerHTML=def.ico;
    $("#panel-title").textContent=def.title;
    $("#panel-sub").textContent=def.sub;
    $("#panel-body").innerHTML=def.html();
    if(def.after) setTimeout(()=>{ if(panelName===name) def.after(); },0);
  };
  if(panelName && panelName!==name){
    Audio8.flip();
    const flip=$("#panel-flip");
    flip.classList.add("flip-out");
    setTimeout(()=>{ fill(); if(name==="reel") reelLight(); flip.classList.remove("flip-out"); flip.classList.add("flip-in");
      setTimeout(()=>flip.classList.remove("flip-in"),400); },300);
  } else {
    fill();
    if(name==="reel") reelLight();
    // transform-origin 是相对元素自身的坐标：把屏幕坐标换算成面板内坐标，面板就从被点物件那里"长"出来
    const w=panel.offsetWidth||460, hgt=Math.min(panel.offsetHeight||400,640);
    let ox, oy;
    if(innerWidth<=640){ ox=w/2; oy=hgt; }
    else{
      ox=origin.x-(innerWidth/2-w/2); oy=origin.y-(innerHeight/2-hgt/2);
      ox=clamp(ox,-w*.6,w*1.6); oy=clamp(oy,-hgt*.6,hgt*1.6);
    }
    panel.style.transformOrigin=`${ox}px ${oy}px`;
    panel.classList.add("on"); $("#scrim").classList.add("on");
  }
  panelOpenedAt=Date.now();
  panelName=name;
  hideDots();
}
function closePanel(){
  if(!panelName) return;
  if(panelName==="drawer") drawerGoal=0;
  if(panelName==="reel"){ tvFreeze(); reelHeavy(); }
  panelName=null;
  $("#panel").classList.remove("on"); $("#scrim").classList.remove("on");
  if(room.doorPivot && room.doorPivot.rotation.y!==0)
    tween({dur:700,ease:easeIO,onU:e=>{room.doorPivot.rotation.y=lerp(room.doorPivot.rotation.y,0,e);}});
}
$("#panel-close").addEventListener("click",()=>{Audio8.blip();closePanel();});
// 手机上「点物件 → 面板立刻弹出」时，浏览器补发的那一下 click 会落在刚出现的遮罩上，
// 于是面板刚开就被关掉。给一个很短的窗口把这一下吃掉。
$("#scrim").addEventListener("click",()=>{ if(Date.now()-panelOpenedAt<450) return; closePanel(); });

/* ---------------- 便签墙 ---------------- */
function fnPaintNote(text){
  const cv=room.noteCv, c=room.noteCtx; if(!cv||!c) return;
  const W=cv.width, H=cv.height;
  c.fillStyle="#ece2b4"; c.fillRect(0,0,W,H);
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,"rgba(255,255,255,.35)"); g.addColorStop(1,"rgba(160,140,80,.16)");
  c.fillStyle=g; c.fillRect(0,0,W,H);
  c.fillStyle="rgba(90,78,44,.30)"; c.fillRect(0,H-16,W,16);
  c.save();
  c.translate(0,H); c.scale(1,-1);       // 从屋子这边看过去是正的
  c.fillStyle="#3b3423";
  c.font='600 34px "Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  c.textBaseline="top";
  let line="", y=24, done=false;
  for(const ch of String(text||"")){
    if(c.measureText(line+ch).width>W-30 || line.length>=6){
      c.fillText(line,W/2-c.measureText(line).width/2,y); line=ch; y+=44;
      if(y>H-60){ done=true; break; }
    } else line+=ch;
  }
  if(!done && line) c.fillText(line,W/2-c.measureText(line).width/2,y);
  c.restore();
  if(room.noteTex) room.noteTex.needsUpdate=true;
}
const NOTE_API="/api/notes";
let noteTotal=0;
const noteTime=(ts)=>{
  const d=new Date(ts), now=Date.now(), diff=(now-ts)/1000;
  if(diff<60) return "刚刚";
  if(diff<3600) return Math.floor(diff/60)+" 分钟前";
  if(diff<86400) return Math.floor(diff/3600)+" 小时前";
  if(diff<86400*30) return Math.floor(diff/86400)+" 天前";
  return `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`;
};
function noteCard(n, isNew){
  const el=document.createElement("div"); el.className="note-card"+(isNew?" is-new":"");
  const b=document.createElement("b"); b.textContent=n.text;
  const meta=document.createElement("span"); meta.className="nc-meta";
  if(n.name){ const u=document.createElement("u"); u.textContent=n.name; meta.appendChild(u); }
  const em=document.createElement("em"); em.textContent=noteTime(n.at); meta.appendChild(em);
  el.appendChild(b); el.appendChild(meta);
  return el;
}
function notesWire(){
  const list=$("#note-list"), text=$("#note-text"), name=$("#note-name"),
        send=$("#note-send"), bar=$("#note-bar"), total=$("#note-total"), latest=$("#note-latest");
  if(!list) return;
  const empty=()=>{
    list.innerHTML='<div class="nw-empty"><svg viewBox="0 0 24 24"><path d="M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v14L12 16l-6.5 3V5A1.5 1.5 0 0 1 7 3.5Z"/></svg><span>墙上还是空的，第一张留给你</span></div>';
  };
  const setList=(notes)=>{
    list.innerHTML="";
    if(!notes.length){ empty(); return; }
    notes.forEach((n,i)=>{
      const el=noteCard(n,i===0);
      el.style.animationDelay=Math.min(i*45,360)+"ms";
      list.appendChild(el);
    });
  };
  const setTotal=(n,ts)=>{
    if(total) total.textContent="墙上 "+n+" 张";
    if(latest) latest.textContent = ts ? "最新 "+noteTime(ts) : "";
  };
  fetch(NOTE_API+"?limit=40").then(r=>r.json()).then(d=>{
    noteTotal=d.total||0;
    const arr=d.notes||[];
    setList(arr);
    setTotal(noteTotal, arr.length?arr[0].at:0);
  }).catch(()=>{
    list.innerHTML='<div class="nw-empty"><svg viewBox="0 0 24 24"><path d="M12 3.5v10M12 17.5v.01"/></svg>'
      +'<span>留言板连不上，先看看屋子吧</span>'
      +'<button class="nw-retry" id="note-retry">再试一次</button></div>';
    if(total) total.textContent="墙上 —";
    const rb=$("#note-retry"); if(rb) rb.addEventListener("click",()=>{ setList([]); notesWire(); });
  });
  const left=()=>{
    const n=(text.value||"").length, pct=Math.min(100, n/48*100);
    if(bar){ bar.style.width=pct+"%"; bar.style.background = n>40 ? "var(--warn,#e0863b)" : "var(--accent)"; }
  };
  text.addEventListener("input",left); left();
  const post=()=>{
    const t=(text.value||"").trim();
    if(!t){ text.focus(); return; }
    send.disabled=true;
    fetch(NOTE_API,{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({text:t,name:(name.value||"").trim()})})
      .then(r=>r.json())
      .then(d=>{
        if(d.error){ toast(d.error); send.disabled=false; return; }
        try { Audio8.flip(); } catch(e) {}
        if(list.querySelector(".nw-empty")) list.innerHTML="";
        const el=noteCard(d.note,true);
        list.insertBefore(el,list.firstChild);
        list.querySelectorAll(".note-card").forEach((c,i)=>{ if(i>0) c.classList.remove("is-new"); });
        text.value=""; left(); send.disabled=false;
        toast("贴上了，谢谢你来");
        noteTotal=d.total||(noteTotal+1);
        setTotal(noteTotal, d.note.at);
        try { fnPaintNote(d.note.text); } catch(e) {}
        list.scrollTop=0;
      })
      .catch(()=>{ toast("没贴上，网络好像不太顺"); send.disabled=false; });
  };
  send.addEventListener("click",post);
  text.addEventListener("keydown",e=>{ if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)) post(); });
}

/* ---------------- Toast ---------------- */
let toastTimer=null;
function toast(msg){
  const t=$("#toast"); t.textContent=msg; t.classList.add("on");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove("on"),2200);
}

/* ---------------- 深夜模式 ---------------- */
let lateNight=false, lateHud=null, lampHits=[], lampTimer=0, musicWasOn=false;
let drawerGoal=0;

function setLateNight(on){
  if(lateNight===on) return;
  lateNight=on;
  if(on){
    musicWasOn=!!Audio8.on;
    if(Audio8.on) Audio8.musicStop();
    Audio8.rainStart();
    lampOn=true; lampFade=.35;
    Audio8.lampClick();
    // 猫挪到桌上
    if(room.cat && room.catState){
      room.catState.mode="sleep"; room.catState.nextWalk=1e9;
      room.cat.position.set(1.78,1.0,-3.02);
      room.cat.rotation.y=-1.9;
    }
    if(!lateHud){
      lateHud=document.createElement("div");
      lateHud.id="late-hud";
      lateHud.innerHTML='<i></i>3:00 AM · 睡不着';
      document.body.appendChild(lateHud);
    }
    requestAnimationFrame(()=>lateHud.classList.add("on"));
    applyDayNight(0, clock.elapsedTime);
    toast("灯闪了三下。窗外开始下雨。");
  }else{
    Audio8.rainStop();
    if(musicWasOn && !Audio8.on) Audio8.musicStart();
    if(room.cat && room.catState){
      room.catState.nextWalk=0;
      room.cat.position.set(.9,0,-1.1);
      room.cat.rotation.y=2.4;
    }
    if(lateHud) lateHud.classList.remove("on");
    applyDayNight(dayMix, clock.elapsedTime);
    toast("雨停了，屋子回到原来的样子");
  }
}

/* ---------------- 拍名片 ---------------- */
function pad2(n){ return String(n).padStart(2,"0"); }
function makePostcard(){
  if (!renderer || !scene || !camera) { toast("还没进屋，先把门推开"); return; }
  renderer.render(scene, camera);
  let shot;
  try { shot = renderer.domElement.toDataURL("image/png"); }
  catch (e) { toast("这张没拍成，换台设备试试"); return; }

  const W = 1080, H = 1230, PH = 810;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#0A0B12"; x.fillRect(0, 0, W, H);

  const img = new Image();
  img.onload = () => {
    // 照片区：按 4:3 cover 裁切，保留整条视线
    const ratio = W / PH;
    let sw = img.width, sh = img.height;
    if (sw / sh > ratio) sw = sh * ratio; else sh = sw / ratio;
    const sx = (img.width - sw) / 2, sy = (img.height - sh) / 2;
    x.drawImage(img, sx, sy, sw, sh, 0, 0, W, PH);

    // 顶部一行小字（压在画面上）
    x.fillStyle = "rgba(255,255,255,.55)";
    x.font = "500 17px 'PingFang SC','Microsoft YaHei',system-ui,sans-serif";
    x.fillText("CHENQIYUE 的书房 · 一间会呼吸的屋子", 56, 68);

    // 底部信息块
    const top = PH + 34;
    x.fillStyle = "#0A84FF";
    x.fillRect(56, top, 96, 4);

    const now = new Date();
    const stamp = now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate()) +
                  " " + pad2(now.getHours()) + ":" + pad2(now.getMinutes());

    x.fillStyle = "#FFFFFF";
    x.font = "800 66px 'PingFang SC','Microsoft YaHei',system-ui,sans-serif";
    x.fillText("陈启粤", 56, top + 104);

    x.fillStyle = "rgba(255,255,255,.5)";
    x.font = "500 19px 'PingFang SC','Microsoft YaHei',system-ui,sans-serif";
    x.fillText("C H E N Q I Y U E   ·   软件工程学生   ·   中国 · 东莞", 56, top + 146);

    x.fillStyle = "rgba(255,255,255,.82)";
    x.font = "500 26px 'PingFang SC','Microsoft YaHei',system-ui,sans-serif";
    x.fillText("一扇门，开成一间屋子。", 56, top + 208);

    x.fillStyle = "rgba(255,255,255,.38)";
    x.font = "400 19px 'PingFang SC','Microsoft YaHei',system-ui,sans-serif";
    x.fillText(stamp + " · 在这间屋子里拍的", 56, top + 262);

    x.fillStyle = "#0A84FF";
    x.font = "700 21px 'PingFang SC','Microsoft YaHei',system-ui,sans-serif";
    x.fillText("chenqiyue.cn", 56, top + 306);

    try {
      const n = document.querySelector("#visit-pill .vc-num")?.textContent?.trim();
      if (n && n !== "···") {
        x.fillStyle = "rgba(255,255,255,.32)";
        x.font = "400 17px 'PingFang SC','Microsoft YaHei',system-ui,sans-serif";
        const s = "你是第 " + n + " 位推门进来的人";
        x.fillText(s, W - 56 - x.measureText(s).width, top + 306);
      }
    } catch (e) {}

    const a = document.createElement("a");
    a.download = "chenqiyue-postcard-" + now.getTime() + ".png";
    a.href = c.toDataURL("image/png");
    a.click();
    toast("名片已存到下载文件夹 · 拿去发吧");
  };
  img.onerror = () => toast("这张没拍成");
  img.src = shot;
}

/* ---------------- 指引点 ---------------- */
let dotsHidden=false;
function hideDots(){
  if(dotsHidden) return; dotsHidden=true;
  dots.forEach(d=>d.el.style.opacity=0);
  setTimeout(()=>dots.forEach(d=>d.el.remove()),600);
  try{localStorage.setItem("room_dots","1");}catch(e){}
  $("#hint").classList.remove("on");
}
try{ if(localStorage.getItem("room_dots")) dotsHidden=true; }catch(e){}

/* ---------------- 移动端：横屏 / 全屏 / 手感 ---------------- */
const IS_TOUCH = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
const IS_PHONE = IS_TOUCH && Math.min(innerWidth, innerHeight) < 820;

/** 竖屏时把竖直视野放大，保证横向能看到的范围不变（不然手机上只剩一条缝）。 */
function fitFov(aspect){
  const hfov = 64 * Math.PI / 180;
  const v = 2 * Math.atan(Math.tan(hfov / 2) / Math.max(aspect, .55));
  return Math.min(82, Math.max(42, v * 180 / Math.PI));
}

/** 进房间时尽量全屏 + 锁横屏，让手机像在玩游戏。必须在点击里调用。 */
function enterImmersive(){
  if (!IS_PHONE) return;
  const el = document.documentElement;
  const fs = el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : null;
  if (fs && fs.then) {
    fs.then(() => {
      try { screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {}); } catch (e) {}
    }).catch(() => {});
  } else {
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {}); } catch (e) {}
  }
}
function exitImmersive(){
  try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {}
  if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} }
}

/** 竖屏提示：不挡操作，只提醒一次。 */
function showRotateHint(){
  if (!IS_PHONE || innerHeight <= innerWidth) return;
  let el = document.getElementById("rotate-hint");
  if (!el) {
    el = document.createElement("div");
    el.id = "rotate-hint";
    el.className = "glass";
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M3.5 9.5a8.5 8.5 0 0 0 3 10"/><path d="M3 6.6v3.2h3.2"/></svg><span>横过来玩 · 整间屋子才装得下</span>';
    document.body.appendChild(el);
    el.addEventListener("click", () => el.classList.remove("on"));
  }
  el.classList.add("on");
  clearTimeout(showRotateHint._t);
  showRotateHint._t = setTimeout(() => el.classList.remove("on"), 6500);
}

/* ---------------- 交互：拖拽 / 缩放 / 拾取 ---------------- */
const ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
let dragging=false, dragMoved=0, px=0, py=0, hoverHot=null;
let pinchD=0;
const pointers=new Map();

stage.addEventListener("pointerdown",e=>{
  Audio8.init();
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===1){ dragging=true; dragMoved=0; px=e.clientX; py=e.clientY; stage.classList.add("dragging"); }
  else if(pointers.size===2){
    const [a,b]=[...pointers.values()];
    pinchD=Math.hypot(a.x-b.x,a.y-b.y);
  }
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener("pointermove",e=>{
  if(pointers.has(e.pointerId)) pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){
    const [a,b]=[...pointers.values()];
    const d=Math.hypot(a.x-b.x,a.y-b.y);
    if(pinchD) cam.gradius=clamp(cam.gradius*(pinchD/d),IS_TOUCH?2.6:4.2,IS_TOUCH?12:10.5);
    pinchD=d; return;
  }
  if(dragging){
    const dx=e.clientX-px, dy=e.clientY-py; px=e.clientX; py=e.clientY;
    dragMoved+=Math.abs(dx)+Math.abs(dy);
    if(!flyingLock){
      const k = IS_TOUCH ? Math.min(1.35, 1.15 * (760 / Math.max(360, innerWidth))) : 1;
      cam.gyaw=clamp(cam.gyaw-dx*.0034*k,-.6,1.0);
      cam.gpitch=clamp(cam.gpitch+dy*.0026*k,.1,.62);
    }
    hideDots();
  } else if(!IS_TOUCH) {
    updateHover(e.clientX,e.clientY);
  }
  // 手电（夜里）
  ndc.x=(e.clientX/innerWidth)*2-1; ndc.y=-(e.clientY/innerHeight)*2+1;
});
function endPointer(e){
  pointers.delete(e.pointerId);
  if(pointers.size<2) pinchD=0;
  if(pointers.size===0){
    stage.classList.remove("dragging");
    if(dragging && dragMoved < (IS_TOUCH ? 12 : 7) && !flyingLock){
      handleClick(e.clientX,e.clientY);
    }
    dragging=false;
  }
}
stage.addEventListener("pointerup",endPointer);
stage.addEventListener("pointercancel",endPointer);
stage.addEventListener("wheel",e=>{
  e.preventDefault();
  if(flyingLock) return;
  cam.gradius=clamp(cam.gradius*(1+e.deltaY*.0009),4.2,10.5);
  hideDots();
},{passive:false});

function pick(x,y){
  ndc.x=(x/innerWidth)*2-1; ndc.y=-(y/innerHeight)*2+1;
  ray.setFromCamera(ndc,camera);
  const meshes=[];
  interact.forEach(h=>h.objects.forEach(o=>meshes.push(o)));
  const hits=ray.intersectObjects(meshes,false);
  return hits.length?hits[0].object.userData.hot:null;
}
function updateHover(x,y){
  const h=pick(x,y);
  if(h!==hoverHot){
    hoverHot=h;
    stage.classList.toggle("hot",!!h);
    const tip=$("#tooltip");
    if(h){ tip.textContent=h.label; tip.classList.add("on"); Audio8.hoverBlip(); }
    else tip.classList.remove("on");
  }
  if(hoverHot){
    const tip=$("#tooltip");
    tip.style.left=x+"px"; tip.style.top=y+"px";
  }
}
function handleClick(x,y){
  const h=pick(x,y);
  if(h){ Audio8.blip(); h.action(h); $("#tooltip").classList.remove("on"); hoverHot=null; stage.classList.remove("hot"); }
  else if(panelName) closePanel();
}

/* ---------------- 电影机位导演系统（多视角 + 自动漫游） ---------------- */
const CAM_PRESETS={
  home:  {label:"全景",   yaw:.34,  pitch:.27, radius:8.6, tx:.1,   ty:1.35, tz:-1.6},
  desk:  {label:"书桌",   yaw:.06,  pitch:.16, radius:3.4, tx:.15,  ty:1.25, tz:-2.85},
  shelf: {label:"书架",   yaw:1.32, pitch:.12, radius:4.0, tx:-4.45, ty:1.65, tz:-1.3},
  window:{label:"窗边",   yaw:.18,  pitch:.08, radius:4.3, tx:.35,  ty:2.05, tz:-3.2},
  cat:   {label:"低机位", yaw:.78,  pitch:.04, radius:5.1, tx:-.35, ty:.72,  tz:-1.5},
  iso:   {label:"俯瞰",   yaw:.62,  pitch:.84, radius:9.8, tx:-.45, ty:.8,   tz:-1.5}
};
const CAM_ORDER=["home","desk","shelf","window","cat","iso"];
let activeCam="home", cineTour=false;
function syncCamDock(){
  document.querySelectorAll("#cam-dock .cd-btn[data-cam]").forEach(b=>{
    b.classList.toggle("on", b.dataset.cam===activeCam);
  });
  const tb=$("#btn-tour");
  if(tb) tb.classList.toggle("on", cineTour);
}
function setCamPreset(id, quiet){
  const goal=CAM_PRESETS[id];
  if(!goal) return;
  cineTour=false;
  activeCam=id;
  syncCamDock();
  closePanel();
  if(!quiet) Audio8.whoosh();
  flyTo(goal, 1350);
}
function toggleCineTour(force){
  cineTour = typeof force==="boolean" ? force : !cineTour;
  if(cineTour){
    closePanel();
    activeCam="";
    Audio8.whoosh();
    toast("开启电影漫游 · 拖动可随时接管视角");
  }
  syncCamDock();
}
document.querySelectorAll("#cam-dock .cd-btn[data-cam]").forEach(btn=>{
  btn.addEventListener("click",()=>setCamPreset(btn.dataset.cam));
});
const btnTour=$("#btn-tour");
if(btnTour) btnTour.addEventListener("click",()=>toggleCineTour());

/* ---------------- 顶栏按钮 ---------------- */
$("#btn-day").addEventListener("click",toggleDay);
$("#btn-music").addEventListener("click",toggleMusic);
$("#btn-home").addEventListener("click",()=>setCamPreset("home"));
$("#btn-shot").addEventListener("click",()=>{ Audio8.init(); Audio8.shutter(); setTimeout(makePostcard,120); });
$("#btn-help").addEventListener("click",()=>$("#help").classList.toggle("on"));
addEventListener("keydown",e=>{
  if(e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  if(e.key==="Escape"){ closePanel(); $("#help").classList.remove("on"); if(cineTour) toggleCineTour(false); }
  else if(e.key==="m"||e.key==="M") toggleMusic();
  else if(e.key==="r"||e.key==="R"){ if(document.body.classList.contains("mode-space")) toggleCineTour(); }
  else if(e.key==="0"){ if(document.body.classList.contains("mode-space")) setCamPreset("home"); }
  else if((e.key==="q"||e.key==="Q"||e.key==="e"||e.key==="E") && document.body.classList.contains("mode-space")){
    const idx=Math.max(0, CAM_ORDER.indexOf(activeCam));
    const next=CAM_ORDER[(idx+(e.key==="q"||e.key==="Q"?CAM_ORDER.length-1:1))%CAM_ORDER.length];
    setCamPreset(next);
  }
  else if(["1","2","3","4"].includes(e.key)){
    const map={1:"monitor",2:"book",3:"frames",4:"door"};
    const h=interact.find(x=>x.id===map[e.key]); h&&h.action(h);
  }
});

/* ---------------- 主循环 ---------------- */
let lastInteract=-100;
["pointerdown","wheel"].forEach(ev=>stage.addEventListener(ev,()=>{
  lastInteract=clock.elapsedTime;
  if(cineTour){ cineTour=false; syncCamDock(); }
}));
function animate(){
  if(window.__site&&window.__site.mode==="site"&&window.__site.ready&&!window.__site.busy){ requestAnimationFrame(animate); return; }
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05), t=clock.elapsedTime;
  stepTweens(performance.now());

  // 电影自动漫游：优雅环绕 + 呼吸起伏
  if(cineTour && !flying && !dragging && !panelName){
    cam.gyaw = .38 + Math.sin(t*.18) * .56;
    cam.gpitch = .24 + Math.sin(t*.12 + 1.1) * .12;
    cam.gradius = 7.4 + Math.sin(t*.14) * 1.1;
    cam.gtx = lerp(cam.gtx, -.15, .02);
    cam.gty = lerp(cam.gty, 1.32, .02);
    cam.gtz = lerp(cam.gtz, -1.75, .02);
  }
  // 相机阻尼；闲置时叠加一层缓慢的"呼吸"摇摆（不与用户视角抢控制权）
  cam.yaw=lerp(cam.yaw,cam.gyaw,.07); cam.pitch=lerp(cam.pitch,cam.gpitch,.07);
  cam.radius=lerp(cam.radius,cam.gradius,.08);
  cam.tx=lerp(cam.tx,cam.gtx,.07); cam.ty=lerp(cam.ty,cam.gty,.07); cam.tz=lerp(cam.tz,cam.gtz,.07);
  const sway=(!flying && !dragging && !panelName && !cineTour && !REDUCED && t-lastInteract>6)?Math.sin(t*.16)*.045:0;
  const cp=Math.cos(cam.pitch);
  camera.position.set(cam.tx+Math.sin(cam.yaw+sway)*cp*cam.radius, cam.ty+Math.sin(cam.pitch)*cam.radius, cam.tz+Math.cos(cam.yaw+sway)*cp*cam.radius);
  camera.lookAt(cam.tx,cam.ty,cam.tz);

  // 窗户体积光束随时间呼吸微光
  if(room.sunBeams && !REDUCED){
    const baseOp=lateNight ? .025 : lerp(.065,.22,dayMix);
    room.sunBeams.opacity=baseOp*(.88 + .12*Math.sin(t*.55));
  }

  // 台灯呼吸微闪
  if(lampOn && !REDUCED){
    const f=.96+Math.sin(t*7.3)*.02+Math.sin(t*13.7)*.02;
    lampSpot.intensity=lerp(1.7,.5,dayMix)*f*lampFade;
  }
  // 热点呼吸发光
  interact.forEach(h=>{
    const boost=(h===hoverHot)?1:0;
    h.objects.forEach(o=>{
      if(o.material && "emissiveIntensity" in o.material && o!==room.bulb){
        const base=(o===room.glowBook) ? .55 : (o.userData.baseEm ?? o.material.emissiveIntensity ?? 0);
        o.userData.baseEm=base;
        if(h.id!=="lamp") o.material.emissiveIntensity=base+ (Math.sin(t*2.2+h.pulse)*.5+.5)*.16 + boost*.45;
      }
    });
  });
  // 终端打字机
  if(t-term.last>.09){
    term.last=t;
    const all=TERM_SCRIPT;
    if(term.shown<all.length){
      term.chars++;
      if(term.chars>all[term.shown].length+8){ term.shown++; term.chars=0; }
    } else if(Math.floor(t)%14===0 && term.shown!==0 && t%14<.2){ term.shown=0; term.chars=0; }
    drawTerm(t); term.tex.needsUpdate=true;
  }
  // 尘埃
  {
    const pos=room.dust.geometry.attributes.position.array;
    for(let i=0;i<110;i++){
      const s=room.dustSeeds[i];
      pos[i*3]=s.x+Math.sin(t*.3+s.s)*.3;
      pos[i*3+1]=.6+((s.y+t*s.v)%2.8);
      pos[i*3+2]=s.z+Math.cos(t*.23+s.s)*.3;
    }
    room.dust.geometry.attributes.position.needsUpdate=true;
  }
  // 萤火虫
  if(dayMix<.5){
    const pos=room.flies.geometry.attributes.position.array;
    for(let i=0;i<34;i++){
      const s=room.flySeeds[i];
      pos[i*3]=s.x+Math.sin(t*.5+s.s)*1.1;
      pos[i*3+1]=s.y+Math.sin(t*.8+s.s*2)*.4;
      pos[i*3+2]=s.z+Math.cos(t*.4+s.s)*1.1;
    }
    room.flies.geometry.attributes.position.needsUpdate=true;
  }
  // 杯中热气
  {
    const pos=room.steam.geometry.attributes.position.array;
    for(let i=0;i<14;i++){
      const s=room.steamSeeds[i], p=(s.p+t*.25)%1;
      pos[i*3]=.95+Math.sin(p*9+i)*.03;
      pos[i*3+1]=1.13+p*.5;
      pos[i*3+2]=-2.85+Math.cos(p*7+i)*.03;
    }
    room.steam.geometry.attributes.position.needsUpdate=true;
    room.steam.material.opacity=.3*(.4+.6*Math.sin(t*.5)*.5+.5);
  }
  // 抽屉：慢慢拉开 / 收回去
  if(room.drawer){
    const dd=drawerGoal-room.drawer.position.z;
    if(Math.abs(dd)>2e-4) room.drawer.position.z+=dd*.12;
  }
  // 窗外下雨（深夜模式）
  if(room.rainMesh){
    const want = lateNight ? .95 : 0;
    const cur = room.rainMesh.material.opacity;
    if(Math.abs(cur-want) > .01){
      room.rainMesh.material.opacity = cur + (want-cur)*.06;
    }
    if(lateNight){
      const c=room.rainCtx, W=room.rainCv.width, H=room.rainCv.height;
      c.clearRect(0,0,W,H);
      c.strokeStyle="rgba(186,214,255,.55)"; c.lineWidth=1.1;
      for(let i=0;i<48;i++){
        const seed=i*97.13;
        const x=((seed*3.7+t*46)%(W+60))-30;
        const y=((seed*11.3+t*280)%(H+60))-30;
        const len=10+((i*7)%12);
        c.beginPath(); c.moveTo(x,y); c.lineTo(x-4,y+len); c.stroke();
      }
      // 玻璃上的一点水光
      c.fillStyle="rgba(150,185,235,.05)"; c.fillRect(0,0,W,H);
      room.rainTex.needsUpdate=true;
    }
  }
  // 猫：已从 3D 房间移除
  if(room.cat && room.catState){}
  // 收音机电平条
  room.eq.forEach((bar,i)=>{
    const v=Audio8.on?(Math.abs(Math.sin(t*6+i*1.7))*.12+.03):.04;
    bar.scale.y=v*14; bar.position.y=.06+v*7-.3;
  });
  // 手电（夜间跟随鼠标）
  if(flash.intensity>0.01){
    ray.setFromCamera(ndc,camera);
    flash.position.copy(camera.position);
    const plane=new THREE.Plane(V3(0,0,1),4.4);
    const hit=V3(0,0,0);
    if(ray.ray.intersectPlane(plane,hit)) flash.target.position.lerp(hit,.2);
  }
  // 指引点投影
  if(!dotsHidden) dots.forEach(d=>{
    const s=projectToScreen(d.hot.anchor);
    d.el.style.transform=`translate(${s.x}px,${s.y}px)`;
    d.el.style.opacity=s.behind?0:1;
  });

  // 看片子时房间降到 ~8fps，把 GPU 让给视频解码（面板后面本来就是暗的）
  if(panelName==="reel"){
    const now=performance.now();
    if(now-lastReelFrame<120) return;
    lastReelFrame=now;
  }
  renderer.render(scene,camera);
}

/* ---------------- 启动 / 入场 ---------------- */
function resize(){
  if(!camera||!renderer) return;   // 房间是懒加载的，缩放可能先到
  camera.aspect=innerWidth/innerHeight;
  camera.fov=fitFov(camera.aspect); camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
}
addEventListener("resize",resize);
addEventListener("orientationchange", () => { setTimeout(resize, 260); });
if (screen.orientation && screen.orientation.addEventListener) {
  screen.orientation.addEventListener("change", () => setTimeout(resize, 260));
}



/* Expose clean bridge for 2D shell */
window.__study3D = {
  initThree,
  applyDayNight,
  animate,
  get cam() { return cam; },
  get room() { return room; },
  Audio8,
  tween,
  easeOut,
  easeIO,
  lerp,
  get lampOn() { return lampOn; },
  set lampOn(v) { lampOn = v; },
  get dayMix() { return dayMix; },
  get clock() { return clock; },
  flyTo,
  HOME,
  enterImmersive,
  exitImmersive,
  get lateNight() { return lateNight; },
  setLateNight,
  showRotateHint,
  fnPaintNote,
  toast,
  toggleMusic,
};
window.__toast3D = toast;

/* ==================================================================
   3D 书房扩展包（Ekko 追加）—— 新物品与玩法  v2
   · 挂钟：走真实「北京时间」(UTC+8)，时针/分针/秒针角度修正
   · 鱼缸：鱼在游、吐泡泡，点击投喂（运镜对准缸体）
   · 墙上吉他：点击扫弦（真出声，循环换和弦），运镜从屋里侧看墙
   · 窗台气象：点击让窗外下雨 / 放晴
   · 纸飞机：点屋里任何地方扔出一架
   · 小地球仪：点击 → 地球转到随机目的地 + 定位针 + 当地时间和距北京距离
   通过 window.__room 复用原有 hot/相机/音效，互不干扰
   ================================================================== */
(function () {
  const M = (color, rough = .9, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const box = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; };
  const cyl = (rt, rb, h, mat, seg = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = m.receiveShadow = true; return m; };
  const sph = (r, mat, seg = 18) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg), mat); m.castShadow = m.receiveShadow = true; return m; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------------- 北京时间的工具 ---------------- */
  const p2 = (n) => String(Math.floor(n)).padStart(2, "0");
  // 把 UTC 时间戳平移后再读 UTC 字段 → 与运行机器的时区无关（正确做法）
  function wallClock(tzHours) {
    const d = new Date(Date.now() + tzHours * 3600 * 1000);
    return { h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds() + d.getUTCMilliseconds() / 1000 };
  }
  const bjClock = () => wallClock(8);    // 北京时间 UTC+8
  function bjDate() {                    // 兼容旧调用
    const c = bjClock();
    return { getHours: () => c.h, getMinutes: () => c.m, getSeconds: () => Math.floor(c.s) };
  }
  function localTimeAt(tz) {             // 某个时区的当前时刻
    const c = wallClock(tz);
    return p2(c.h) + ":" + p2(c.m);
  }
  function kmFromBeijing(lat, lon) {     // 距离北京的大圆距离
    const R = 6371, r = Math.PI / 180;
    const dLat = (lat - 39.90) * r, dLon = (lon - 116.41) * r;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(39.90 * r) * Math.cos(lat * r) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(a)) / 10) * 10;
  }

  /* ---------------- 音效（自带开关，默认开；跟随网站的音效开关） ---------------- */
  const SND = (function () {
    let ctx = null;
    function muted() { try { return localStorage.getItem("site_sound") === "0"; } catch (e) { return false; } }
    const ac = () => {
      if (!ctx) { try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); } catch (e) {} }
      if (ctx && ctx.state === "suspended") ctx.resume();
      return ctx;
    };
    function unlock() { ac(); }
    function tone(f, d, type, g, to, delay) {
      if (muted()) return;
      const c = ac(); if (!c) return;
      const t = c.currentTime + (delay || 0), o = c.createOscillator(), gg = c.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      gg.gain.setValueAtTime(.0001, t);
      gg.gain.exponentialRampToValueAtTime(g || .03, t + .02);
      gg.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(gg).connect(c.destination); o.start(t); o.stop(t + d + .05);
    }
    function noise(d, g, lo, Q) {
      if (muted()) return;
      const c = ac(); if (!c) return;
      const n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
      const s = c.createBufferSource(); s.buffer = b;
      const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = lo || 1200; f.Q.value = Q || .7;
      const gg = c.createGain(); gg.gain.value = g || .05;
      s.connect(f).connect(gg).connect(c.destination); s.start();
    }
    // 拨弦：短促的三角波 + 一点点噪声，像钢丝弦
    function pluck(f, when, g) {
      tone(f, .9, "triangle", g || .035, f * 1.005, when);
      tone(f * 2, .35, "sine", (g || .035) * .45, f * 2.01, when);
      if (when < .02) noise(.05, .012, 3000, 1.2);
    }
    return {
      unlock,
      get muted() { return muted(); },
      chime(freqs) { (freqs || [880, 1108.7, 1318.5]).forEach((f, i) => tone(f, .9, "sine", .035, null, i * .12)); },
      tickTock() { noise(.03, .012, 2200, 1.4); },
      // 六弦扫弦：从低到高依次拨，带一点"扫"的时间差
      strum(freqs) {
        (freqs || []).forEach((f, i) => pluck(f, i * .028, .03));
        noise(.14, .022, 2400, .8);
      },
      splash() { noise(.35, .07, 700, .6); },
      rain() { noise(2.2, .05, 2400, .5); },
      pop() { tone(520, .08, "triangle", .03, 900); },
      throwWhoosh() { noise(.22, .035, 500, .7); },
      ding(f) { tone(f || 1320, .5, "sine", .03, null, 0); }
    };
  })();

  let installed = false;
  function install() {
    if (installed) return;
    const R = window.__room;
    if (!R) return;
    const scene = R.scene;
    if (!scene) return;
    const camera = R.camera;              // 真正的 THREE 相机（R.cam 只是相机状态，没有 position）

    const hot = (id, label, objects, anchor, action, fly) => {
      const h = { id, label, objects: [].concat(objects), anchor, action, fly, pulse: Math.random() * 6 };
      h.objects.forEach((o) => { o.userData.hot = h; });
      R.interact.push(h);
      return h;
    };
    const flyThen = (h, cb) => { if (h.fly) R.flyTo(h.fly, 1200, cb); else cb(); };

    const anim = [];
    const add = (o) => { scene.add(o); return o; };
    const T = {};

    /* ================= 1. 挂钟（真实北京时间） ================= */
    (function clock() {
      const g = new THREE.Group();
      g.position.set(2.05, 3.05, -4.44);
      const rim = cyl(.42, .42, .08, M(0x6b4630, .7), 28); rim.rotation.x = Math.PI / 2; g.add(rim);
      const face = cyl(.375, .375, .02, M(0xf6f1e7, .95), 28); face.rotation.x = Math.PI / 2; face.position.z = .05; g.add(face);
      for (let i = 0; i < 12; i++) {
        const t = box(.02, i % 3 === 0 ? .075 : .045, .01, M(0x2b2d34, .8));
        const a = i / 12 * Math.PI * 2;
        t.position.set(Math.sin(a) * .3, Math.cos(a) * .3, .07); t.rotation.z = -a; g.add(t);
      }
      for (let i = 0; i < 60; i++) {                 // 分钟小点
        if (i % 5 === 0) continue;
        const t = box(.008, .018, .008, M(0x9a9186, .9));
        const a = i / 60 * Math.PI * 2;
        t.position.set(Math.sin(a) * .325, Math.cos(a) * .325, .07); t.rotation.z = -a; g.add(t);
      }
      // 指针：几何朝 +y 延伸、枢轴在圆心；rotation.z 取「负角度」→ 顺时针走、12 点在正上方
      // （之前是朝 -y + 正角度，等于把表盘镜像了：11 点会指到 7 点）
      const hand = (len, w, thick, mat) => { const m = box(w, len, thick, mat); m.geometry.translate(0, len / 2, 0); return m; };
      const hh = hand(.19, .024, .012, M(0x22242b, .6)); hh.position.z = .08; g.add(hh);
      const mh = hand(.27, .017, .012, M(0x22242b, .6)); mh.position.z = .09; g.add(mh);
      const sh = hand(.30, .009, .009, M(0xc0452e, .5)); sh.position.z = .10; g.add(sh);
      const dot = sph(.022, M(0x22242b, .5)); dot.position.set(0, 0, .11); g.add(dot);
      add(g); T.clock = g;

      anim.push(() => {
        const c = bjClock();                         // ← 北京时间（UTC+8，与时区无关）
        const s = c.s;
        const m = c.m + s / 60;
        const h = (c.h % 12) + m / 60;
        // 顺时针为正：rotation.z = -角度
        sh.rotation.z = -(s / 60) * Math.PI * 2;
        mh.rotation.z = -(m / 60) * Math.PI * 2;
        hh.rotation.z = -(h / 12) * Math.PI * 2;
      });

      hot("clock", "挂钟 · 北京时间",
        [rim, face, hh, mh, sh, dot],
        new THREE.Vector3(2.05, 2.6, -4.0),
        (h) => {
          const c = bjClock();
          SND.chime(); SND.tickTock();
          if (typeof R.toast === "function") {
            R.toast("北京时间 " + p2(c.h) + ":" + p2(c.m) + ":" + p2(c.s) + " · 这里的钟不走时间差");
          }
          flyThen(h, () => {});
        },
        { yaw: .02, pitch: .17, radius: 2.1, tx: 2.05, ty: 2.88, tz: -4.3 });
    })();

    /* ================= 2. 鱼缸（可投喂） ================= */
    (function tank() {
      const stool = box(.62, .42, .62, M(0x8a5d3c, .75));
      stool.position.set(-3.25, .21, -3.5); add(stool);
      const g = new THREE.Group(); g.position.set(-3.25, .42, -3.5); add(g);
      const glass = box(.62, .44, .62, new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: .1, metalness: .05, transparent: true, opacity: .22 }));
      glass.position.y = .22; g.add(glass);
      const rim = box(.66, .04, .66, M(0x8a5d3c, .7)); rim.position.y = .44; g.add(rim);
      const water = box(.58, .34, .58, new THREE.MeshStandardMaterial({ color: 0x3f86a8, roughness: .2, transparent: true, opacity: .34 }));
      water.position.y = .2; g.add(water);
      const sand = box(.58, .05, .58, M(0xd9c9a5, .95)); sand.position.y = .045; g.add(sand);
      const weed = box(.05, .22, .05, M(0x3f7a4a, .85)); weed.position.set(-.2, .16, .16); g.add(weed);
      const weed2 = box(.04, .16, .04, M(0x4f8f5a, .85)); weed2.position.set(-.12, .13, .2); g.add(weed2);
      const rock = sph(.07, M(0x8b8b86, .95), 8); rock.position.set(.16, .07, -.15); rock.scale.y = .6; g.add(rock);
      const fishes = [];
      const fcolors = [0xffb066, 0xff7a7a, 0x9fd4ff, 0xffd166];
      for (let i = 0; i < 4; i++) {
        const f = new THREE.Group();
        const body = sph(.052, M(fcolors[i], .45), 12); body.scale.set(1.5, .8, .5); f.add(body);
        const tail = box(.055, .05, .012, new THREE.MeshStandardMaterial({ color: fcolors[i], roughness: .5, transparent: true, opacity: .95 }));
        tail.position.x = -.085; f.add(tail);
        const eye = sph(.011, M(0x1a1a1a, .3), 8); eye.position.set(.052, .014, .026); f.add(eye);
        const eye2 = eye.clone(); eye2.position.z = -.026; f.add(eye2);
        f.position.set(-.15 + i * .1, .2, -.1 + i * .07);
        g.add(f);
        fishes.push({ g: f, body, tail, seed: i * 1.7, speed: .5 + i * .13, phase: i * 2.1 });
      }
      const bubbles = new THREE.Points(
        new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Array(30 * 3).fill(0).map(() => (Math.random() - .5) * .4), 3)),
        new THREE.PointsMaterial({ color: 0xdfefff, size: .018, transparent: true, opacity: .7 })
      );
      g.add(bubbles);
      const bseed = new Array(30).fill(0).map(() => ({ p: Math.random(), x: (Math.random() - .5) * .4, z: (Math.random() - .5) * .4 }));

      let feed = 0, feedX = 0, feedZ = 0;
      anim.push((t) => {
        fishes.forEach((f) => {
          if (feed > 0) {
            f.g.position.x += (feedX - f.g.position.x) * .06;
            f.g.position.z += (feedZ - f.g.position.z) * .06;
            f.g.position.y += (.24 - f.g.position.y) * .06;
            f.g.rotation.y = Math.atan2(feedX - f.g.position.x, feedZ - f.g.position.z);
          } else {
            const a = t * f.speed + f.seed;
            f.g.position.x = Math.sin(a) * .21;
            f.g.position.z = Math.cos(a * .8 + f.phase) * .21;
            f.g.position.y = .2 + Math.sin(a * 2.2) * .045;
            f.g.rotation.y = -a + Math.PI / 2;
          }
          f.tail.rotation.y = Math.sin(t * 9 + f.seed) * .5;
        });
        const pos = bubbles.geometry.attributes.position.array;
        for (let i = 0; i < bseed.length; i++) {
          const b = bseed[i]; b.p = (b.p + .012) % 1;
          pos[i * 3] = b.x + Math.sin(t * 1.2 + i) * .015;
          pos[i * 3 + 1] = .06 + b.p * .32;
          pos[i * 3 + 2] = b.z;
        }
        bubbles.geometry.attributes.position.needsUpdate = true;
        if (feed > 0) feed -= 1 / 60;
      });

      hot("tank", "鱼缸 · 投喂一下",
        [glass, water, sand, rim, ...fishes.map((f) => f.g)],
        new THREE.Vector3(-3.25, .8, -3.2),
        (h) => {
          feed = 2.6; feedX = (Math.random() - .5) * .3; feedZ = (Math.random() - .5) * .3;
          SND.splash(); SND.pop();
          if (typeof R.toast === "function") R.toast("撒了一把鱼食 · 它们抢得很激动");
          flyThen(h, () => {});
        },
        // 相机 = 目标 + (sin(yaw), sin(pitch), cos(yaw)) * radius → 左前方物体要用「正」yaw 才能站进屋里的空地
        { yaw: .3, pitch: .22, radius: 1.7, tx: -3.25, ty: .84, tz: -3.5 });
    })();

    /* ================= 3. 墙上吉他（可扫弦，循环换和弦） ================= */
    (function guitar() {
      const g = new THREE.Group();
      g.position.set(-5.34, 2.2, 1.15); g.rotation.y = Math.PI / 2; g.rotation.z = .05; g.scale.setScalar(1.18);
      const body1 = box(.46, .58, .09, M(0xc98a4b, .55)); g.add(body1);
      const body2 = box(.36, .4, .1, M(0xe0a765, .5)); body2.position.y = -.02; g.add(body2);
      const hole = cyl(.13, .13, .12, M(0x2a1c12, .9), 22); hole.rotation.x = Math.PI / 2; hole.position.y = .06; g.add(hole);
      const neck = box(.1, .78, .07, M(0x5b3a22, .6)); neck.position.y = .68; g.add(neck);
      const head = box(.16, .18, .06, M(0x3b2515, .6)); head.position.y = 1.12; g.add(head);
      const strings = [];
      for (let i = 0; i < 4; i++) {
        const s = box(.008, 1.0, .008, M(0xf0e6cf, .4, .3));
        s.position.set(-.028 + i * .019, .58, .055); g.add(s); strings.push(s);
      }
      const strap = box(.03, 1.35, .02, M(0x4a3320, .8)); strap.position.set(0, .3, -.07); g.add(strap);
      add(g); T.guitar = g;

      // Am → C → G → F → Em：低音在前，扫起来更像和弦
      const CHORDS = [
        { n: "Am", f: [110, 164.8, 220, 261.6, 329.6, 440] },
        { n: "C", f: [130.8, 164.8, 196, 261.6, 329.6, 523.3] },
        { n: "G", f: [98, 146.8, 196, 246.9, 392, 493.9] },
        { n: "F", f: [87.3, 174.6, 220, 261.6, 349.2, 440] },
        { n: "Em", f: [82.4, 123.5, 164.8, 196, 246.9, 329.6] }
      ];
      let ci = 0, vib = 0, vibAmp = 0;
      anim.push(() => {
        if (vib > 0) {
          vib -= 1 / 60;
          vibAmp = Math.max(0, vib) * .9;
          const k = Math.sin(vib * 62) * vibAmp;
          strings.forEach((s, i) => { s.position.x = (-.028 + i * .019) + k * (.004 + i * .001); });
        }
      });
      hot("guitar", "墙上的吉他 · 拨一下",
        [body1, body2, hole, neck, head, ...strings],
        new THREE.Vector3(-5.0, 2.3, 1.05),
        (h) => {
          SND.unlock();
          const c = CHORDS[ci % CHORDS.length]; ci++;
          SND.strum(c.f);
          vib = 1.1;
          if (typeof R.toast === "function") R.toast("扫了一下 " + c.n + " 和弦 · 再点换下一个");
          flyThen(h, () => {});
        },
        { yaw: 1.62, pitch: .1, radius: 3.4, tx: -5.05, ty: 2.72, tz: 1.15 });
    })();

    /* ================= 4. 窗台气象（让窗外下雨 / 放晴） ================= */
    let rainOn = false, rainPts = null, rainSeeds = null;
    (function weather() {
      const sill = box(.5, .06, .22, M(0x8a5d3c, .8)); sill.position.set(.4, 1.52, -4.36); add(sill);
      const globe = sph(.09, M(0xbfe6ff, .15, .1)); globe.position.set(.4, 1.66, -4.36); add(globe);
      const base = cyl(.06, .08, .08, M(0x6b4630, .7)); base.position.set(.4, 1.58, -4.36); add(base);

      const N = 420, pos = new Float32Array(N * 3);
      rainSeeds = new Array(N).fill(0).map(() => ({ x: (Math.random() - .5) * 5.2, y: Math.random() * 4, z: -5.0 - Math.random() * 2.4, s: 6 + Math.random() * 9 }));
      rainPts = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)),
        new THREE.PointsMaterial({ color: 0xa8c8e0, size: .035, transparent: true, opacity: .0 }));
      rainPts.visible = false;
      add(rainPts);
      anim.push(() => {
        if (!rainOn) return;
        const arr = rainPts.geometry.attributes.position.array;
        for (let i = 0; i < N; i++) {
          const r = rainSeeds[i];
          arr[i * 3] = r.x; arr[i * 3 + 1] = r.y; arr[i * 3 + 2] = r.z;
          r.y -= r.s / 60;
          if (r.y < .1) { r.y = 4.2; r.x = (Math.random() - .5) * 5.2; r.z = -5.0 - Math.random() * 2.4; }
        }
        rainPts.geometry.attributes.position.needsUpdate = true;
      });
      hot("weather", "气象球 · 窗外下雨 / 放晴",
        [sill, globe, base],
        new THREE.Vector3(.4, 1.6, -4.0),
        (h) => {
          rainOn = !rainOn;
          rainPts.visible = rainOn;
          rainPts.material.opacity = rainOn ? .55 : 0;
          if (rainOn) SND.rain(); else SND.pop();
          if (typeof R.toast === "function") R.toast(rainOn ? "窗外下起雨了 · 屋里更安静了" : "雨停了 · 云散开一点");
          flyThen(h, () => {});
        },
        { yaw: 0, pitch: .1, radius: 2.6, tx: .4, ty: 1.7, tz: -4.1 });
    })();

    /* ================= 5. 纸飞机 ================= */
    const planes = [];
    function throwPlane(tx, ty, tz) {
      try {
      const g = new THREE.Group();
      const paper = new THREE.MeshStandardMaterial({ color: 0xf5f1e6, roughness: .95 });
      const w1 = box(.22, .006, .1, paper); w1.rotation.z = .18; g.add(w1);
      const w2 = box(.22, .006, .1, paper); w2.rotation.z = -.18; w2.position.x = .01; g.add(w2);
      const fin = box(.1, .05, .004, paper); fin.position.x = -.06; fin.rotation.y = Math.PI / 2; g.add(fin);
      g.castShadow = true;
      const from = new THREE.Vector3(-.75 + (Math.random() - .5) * .3, 1.32 + Math.random() * .3, -3.15 + (Math.random() - .5) * .3);
      g.position.copy(from);
      const to = new THREE.Vector3(tx, ty + .06, tz);
      add(g);
      const life = { g, from, to, t: 0, dur: 1.5 + Math.random() * .5, spin: (Math.random() - .5) * 14, arc: 1.1 + Math.random() * .7, done: false };
      planes.push(life);
      if (planes.length > 12) { const old = planes.shift(); scene.remove(old.g); }
      console.log("[plane] 飞出一架，场上共 " + planes.length + " 架");
      SND.throwWhoosh();
      } catch (err) { console.error("[plane] 抛飞失败：", err); }
    }
    anim.push(() => {
      for (const p of planes) {
        if (p.done) continue;
        p.t += 1 / 60 / p.dur;
        const e = Math.min(p.t, 1);
        const x = p.from.x + (p.to.x - p.from.x) * e;
        const z = p.from.z + (p.to.z - p.from.z) * e;
        const y = p.from.y + (p.to.y - p.from.y) * e + Math.sin(e * Math.PI) * p.arc;
        p.g.position.set(x, y, z);
        p.g.rotation.z += p.spin * .01;
        p.g.rotation.x = Math.sin(e * Math.PI) * .5;
        p.g.rotation.y += .06;
        if (e >= 1) { p.done = true; p.g.rotation.set(-Math.PI / 2 + .12, p.g.rotation.y, .1); p.g.position.y = p.to.y - .02; }
      }
    });
    const rayc = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPt = new THREE.Vector3();
    const stage = document.getElementById("stage");
    if (stage && camera && camera.isCamera) {
      stage.addEventListener("pointerup", (e) => {
        if (!window.__site || window.__site.mode !== "space") return;
        if (window.__site.busy) return;
        const el = document.elementFromPoint(e.clientX, e.clientY);
        if (el !== stage) return;
        ndc.x = (e.clientX / innerWidth) * 2 - 1;
        ndc.y = -(e.clientY / innerHeight) * 2 + 1;
        rayc.setFromCamera(ndc, camera);
        if (rayc.ray.intersectPlane(floorPlane, hitPt)) {
          if (Math.abs(hitPt.x) < 5.2 && hitPt.z > -4.4 && hitPt.z < 4) throwPlane(hitPt.x, 0, hitPt.z);
        }
      });
    }
    (function deskPlane() {
      // 一叠纸：加厚、错位叠三层，并配一个"隐形大命中盒"，避免小物件点不中
      const stack = box(.2, .026, .26, M(0xf5f1e6, .95));
      stack.position.set(-.75, 1.02, -3.5); stack.rotation.y = .3; add(stack);
      const stackB = box(.19, .02, .25, M(0xfffdf6, .95));
      stackB.position.set(-.76, 1.044, -3.49); stackB.rotation.y = .17; add(stackB);
      const stackC = box(.17, .018, .23, M(0xf7f3e8, .95));
      stackC.position.set(-.74, 1.064, -3.51); stackC.rotation.y = .42; add(stackC);
      const hitpad = box(.42, .3, .42, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hitpad.position.set(-.75, 1.12, -3.5); add(hitpad);
      hot("plane", "一叠纸 · 折一架扔出去", [stack, stackB, stackC, hitpad],
        new THREE.Vector3(-.75, 1.1, -3.5),
        (h) => {
          const ang = Math.random() * Math.PI * 2;
          throwPlane(Math.cos(ang) * 2.2, 0, -1.6 + Math.sin(ang) * 2.2);
          if (typeof R.toast === "function") R.toast("折好了 · 点屋里任何空白处都能再扔一架");
          flyThen(h, () => {});
        },
        { yaw: .18, pitch: .3, radius: 2.0, tx: -.75, ty: 1.12, tz: -3.5 });
    })();

    /* ================= 6. 小地球仪（转去一个目的地） ================= */
    const CITIES = [
      ["东京", 139.69, 35.69, 9], ["新加坡", 103.85, 1.29, 8], ["迪拜", 55.27, 25.2, 4],
      ["伦敦", -0.13, 51.51, 0], ["巴黎", 2.35, 48.86, 1], ["纽约", -74.01, 40.71, -5],
      ["洛杉矶", -118.24, 34.05, -8], ["里约", -43.17, -22.91, -3], ["开罗", 31.24, 30.04, 2],
      ["莫斯科", 37.62, 55.75, 3], ["孟买", 72.88, 19.08, 5.5], ["悉尼", 151.21, -33.87, 10],
      ["雷克雅未克", -21.94, 64.15, 0], ["开普敦", 18.42, -33.92, 2], ["北京", 116.41, 39.9, 8]
    ];
    (function globe() {
      // 用 canvas 现画一张"地球贴图"：蓝海 + 绿色陆块 + 经纬线（零素材）
      function earthTexture() {
        const c = document.createElement("canvas"); c.width = 512; c.height = 256;
        const x = c.getContext("2d");
        x.fillStyle = "#2f6f9e"; x.fillRect(0, 0, 512, 256);
        x.strokeStyle = "rgba(255,255,255,.10)"; x.lineWidth = 1;
        for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(0, i * 256 / 12); x.lineTo(512, i * 256 / 12); x.stroke(); }
        for (let i = 1; i < 24; i++) { x.beginPath(); x.moveTo(i * 512 / 24, 0); x.lineTo(i * 512 / 24, 256); x.stroke(); }
        const blobs = [[70, 92, 58], [150, 70, 44], [250, 120, 66], [330, 82, 48], [404, 150, 44], [120, 182, 38], [300, 200, 50], [462, 92, 34], [212, 44, 28], [58, 202, 24], [430, 210, 30]];
        blobs.forEach(([cx, cy, r]) => {
          x.beginPath();
          for (let a = 0; a <= Math.PI * 2 + .01; a += Math.PI / 9) {
            const rr = r * (.7 + Math.random() * .55);
            const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * .7;
            a === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
          }
          x.closePath(); x.fillStyle = "#3f7f4e"; x.fill();
        });
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping;
        return t;
      }

      const g = new THREE.Group(); g.position.set(1.72, 1.06, -3.6); add(g);
      const base = cyl(.09, .12, .06, M(0x6b4630, .7)); base.position.y = -.02; g.add(base);
      const arm = cyl(.008, .008, .26, M(0xb08a5a, .5, .4)); arm.position.set(0, .16, -.02); g.add(arm);
      const ballGrp = new THREE.Group(); ballGrp.position.y = .21; g.add(ballGrp);
      const ball = sph(.115, new THREE.MeshStandardMaterial({ map: earthTexture(), roughness: .55, metalness: .05 }), 26);
      ballGrp.add(ball);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.128, .007, 8, 30), M(0xd8b98a, .5, .35));
      ring.rotation.x = Math.PI / 2; ring.position.y = .21; g.add(ring);
      // 定位针（点一下就会挪到目的地）
      const pin = new THREE.Group();
      const pinDot = sph(.017, M(0xe8433f, .35, .1), 10); pin.add(pinDot);
      const pinRing = new THREE.Mesh(new THREE.TorusGeometry(.028, .005, 6, 18), M(0xffd9a0, .4, .2));
      pinRing.rotation.x = Math.PI / 2; pin.add(pinRing);
      pin.position.set(0, .21 + .115, 0); ballGrp.add(pin);

      let yaw = 0, yawTarget = 0, spinFast = 0, pinPulse = 0;
      anim.push((t) => {
        // 闲置时慢慢自转；点击时先快转再缓停到目的地
        if (spinFast > 0) { spinFast -= 1 / 60; yaw += .12; }
        else {
          yaw += .0022;
          const d = ((yawTarget - yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          if (Math.abs(d) > .004) yaw += d * .06; else yaw = yawTarget;
        }
        ballGrp.rotation.y = yaw;
        if (pinPulse > 0) { pinPulse -= 1 / 60; const k = 1 + Math.sin(pinPulse * 20) * .12; pinRing.scale.setScalar(k); }
      });
      function placePin(lat, lon) {
        const r = Math.PI / 180;
        const x = Math.cos(lat * r) * Math.sin(lon * r), z = Math.cos(lat * r) * Math.cos(lon * r), y = Math.sin(lat * r);
        pin.position.set(x * .118, .21 + y * .118, z * .118);
      }
      let lastCity = -1;
      hot("globe", "小地球仪 · 转去一个地方",
        [base, arm, ball, ring, pinDot, pinRing],
        new THREE.Vector3(1.72, 1.25, -3.55),
        (h) => {
          let i = Math.floor(Math.random() * CITIES.length);
          if (i === lastCity) i = (i + 1) % CITIES.length;
          lastCity = i;
          const [name, lon, lat, tz] = CITIES[i];
          placePin(lat, lon);
          yawTarget = -lon * Math.PI / 180;
          spinFast = .5; pinPulse = 1.6;
          SND.pop(); SND.ding(1180);
          const km = kmFromBeijing(lat, lon);
          if (typeof R.toast === "function") {
            R.toast("📍 " + name + " · 离北京 " + km.toLocaleString("zh-CN") + " km · 当地 " + localTimeAt(tz));
          }
          flyThen(h, () => {});
        },
        { yaw: -.02, pitch: .22, radius: 1.75, tx: 1.72, ty: 1.24, tz: -3.6 });
    })();


    /* ================= 7. 桌上的手稿（点开给「我的博客」入口） ================= */
    (function aiNote() {
      const g = new THREE.Group();
      g.position.set(.52, 1.032, -3.42); g.rotation.y = -.22;
      const cover = box(.30, .016, .38, M(0x6d4a2f, .7)); g.add(cover);
      const pageL = box(.27, .013, .35, M(0xf7f3e8, .95)); pageL.position.set(-.008, .015, 0); pageL.rotation.z = .055; g.add(pageL);
      const pageR = box(.27, .013, .35, M(0xfffdf6, .95)); pageR.position.set(.008, .015, 0); pageR.rotation.z = -.055; g.add(pageR);
      for (let i = 0; i < 5; i++) {
        const ln = box(.19 - i * .022, .002, .007, M(0x9aa0ab, .9));
        ln.position.set(.015, .024, -.115 + i * .048); g.add(ln);
      }
      const spark = sph(.013, M(0xffd79a, .3, .2), 8); spark.position.set(-.095, .052, .125); g.add(spark);
      add(g); T.aiNote = g;
      anim.push((t) => { spark.position.y = .052 + Math.sin(t * 1.7) * .012; });
      hot("ai-note", "桌上的手稿 · 我的博客",
        [cover, pageL, pageR, spark],
        new THREE.Vector3(.52, 1.16, -3.42),
        (h) => {
          SND.pop();
          if (typeof R.toast === "function") R.toast("屋里写的东西都在博客上 · 点开去看看");
          flyThen(h, () => { if (typeof R.openPanel === "function") R.openPanel("thinking", h.anchor); });
        },
        { yaw: .12, pitch: .42, radius: 1.9, tx: .52, ty: 1.06, tz: -3.42 });
    })();

    /* ---------- 我的每帧循环（仅 3D 空间里跑） ---------- */
    const t0 = performance.now();
    (function loop() {
      const t = (performance.now() - t0) / 1000;
      if (window.__site && window.__site.mode === "space") {
        for (let i = 0; i < anim.length; i++) { try { anim[i](t); } catch (e) {} }
      }
      requestAnimationFrame(loop);
    })();

    installed = true;
    console.log("[room-ext] 已加入：挂钟(北京时间) / 鱼缸 / 吉他(可出声) / 窗台气象 / 纸飞机 / 地球仪(可转去目的地)");
  }

  window.__site3 = { install, get installed() { return installed; } };
})();



/* ==================================================================
   Ekko 追加 · 3D 房间玩法升级包 v2（由 site.js 的 ensureRoom 调用 install）
      · 自动导览：闲置一会儿，镜头自己带你逛
   · 猫的反应：扫吉他会点头；下雨会缩起来
   · 每件发光物件都记进探索成就
   ================================================================== */
(function () {
  let installed = false;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function install() {
    if (installed) return;
    const R = window.__room;
    if (!R || !R.scene || !R.cam || !R.interact) return;
    const scene = R.scene, camera = R.cam, T = window.THREE;
    const box = (w, h, d, mat) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; };
    const M = (c, rough = .9, metal = 0) => new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });

    /* ---------- 音效（跟随网站音效开关） ---------- */
    let actx = null;
    const soundOn = () => { try { return localStorage.getItem("site_sound") !== "0"; } catch (e) { return true; } };
    function beep(f, d, type, g, to) {
      if (!soundOn()) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        if (!actx) actx = new AC();
        if (actx.state === "suspended") actx.resume();
        const t = actx.currentTime, o = actx.createOscillator(), gg = actx.createGain();
        o.type = type || "triangle"; o.frequency.setValueAtTime(f, t);
        if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
        gg.gain.setValueAtTime(.0001, t);
        gg.gain.exponentialRampToValueAtTime(g || .03, t + .015);
        gg.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(gg).connect(actx.destination); o.start(t); o.stop(t + d + .04);
      } catch (e) {}
    }
    function noise(d, g, lo) {
      if (!soundOn()) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        if (!actx) actx = new AC();
        const n = Math.floor(actx.sampleRate * d), b = actx.createBuffer(1, n, actx.sampleRate), ch = b.getChannelData(0);
        for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
        const s = actx.createBufferSource(); s.buffer = b;
        const f = actx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = lo || 1400; f.Q.value = .8;
        const gg = actx.createGain(); gg.gain.value = g || .05;
        s.connect(f).connect(gg).connect(actx.destination); s.start();
      } catch (e) {}
    }
    const EX = window.__explore;
    const say = (m) => { if (typeof R.toast === "function") R.toast(m); };

    const anim = [];
    const hot = (id, label, objects, anchor, action, fly) => {
      const h = { id, label, objects: [].concat(objects), anchor, action, fly, pulse: Math.random() * 6 };
      h.objects.forEach((o) => { o.userData.hot = h; });
      R.interact.push(h);
      return h;
    };

    /* ==================================================================
       2) 猫的反应：扫吉他会点头，下雨会缩起来
       ================================================================== */
    const catHot = R.interact.find((h) => h.id === "cat");
    const catParts = catHot ? catHot.objects.map((o) => ({ o, y: o.position.y })) : [];
    let catBob = 0, catDuck = false;
    anim.push((t) => {
      if (!catParts.length) return;
      if (catBob > 0) catBob -= 1 / 60;
      catParts.forEach((p, i) => {
        const bob = catBob > 0 ? Math.sin(catBob * 26) * .022 * Math.min(1, catBob * 2) : 0;
        const duck = catDuck ? (i === 0 ? -.055 : -.075) : 0;
        p.o.position.y = p.y + bob + duck;
      });
    });
    function wrap(id, after) {
      const h = R.interact.find((x) => x.id === id);
      if (!h) return;
      const orig = h.action;
      h.action = (hh) => { const r = orig(hh); try { after(); } catch (e) {} return r; };
    }
    wrap("guitar", () => { catBob = 1.15; });
    let rainState = false;
    wrap("weather", () => { rainState = !rainState; catDuck = rainState; if (rainState) say("外面下起雨了"); });

    /* ==================================================================
       3) 自动导览：闲置时镜头自己带你逛
       ================================================================== */
    let lastAct = performance.now(), tours = 0, nextTour = 32000;
    ["pointerdown", "wheel", "keydown"].forEach((ev) => addEventListener(ev, () => { lastAct = performance.now(); tours = 0; }, { passive: true, capture: true }));
    setInterval(() => {
      const S = window.__site;
      if (!S || S.mode !== "space" || S.busy) { lastAct = performance.now(); return; }
      const panel = document.getElementById("panel");
      if (panel && panel.classList.contains("on")) { lastAct = performance.now(); return; }
      if (performance.now() - lastAct < nextTour || tours >= 3) return;
      const cands = R.interact.filter((h) => h.fly);
      if (!cands.length) return;
      const h = cands[(Math.random() * cands.length) | 0];
      tours++; lastAct = performance.now(); nextTour = 30000;
      say("带你去看看：" + (h.label || h.id));
      R.flyTo(h.fly, 2200);
      beep(660, .2, "sine", .02, 880);
    }, 3000);

    /* ==================================================================
       4) 热区 → 探索成就
       ================================================================== */
    if (EX) {
      R.interact.forEach((h) => {
        const orig = h.action;
        h.action = (hh) => { try { EX.mark("hot:" + h.id); } catch (e) {} return orig(hh); };
      });
      EX.setHotspots(R.interact.map((h) => ({ k: "hot:" + h.id, t: h.label, hint: "屋里某件发光的物件（还没点过）" })));
      if (EX.mark) EX.mark("hot:cat");            // 撸猫在房间外也能点，别卡成就
    }

    /* ---------- 首次进屋的小提示 ---------- */
    let greeted = false;
    setInterval(() => {
      const S = window.__site;
      if (greeted || !S || S.mode !== "space") return;
      greeted = true;
      setTimeout(() => say("新添了几样：挂钟（北京时间）、鱼缸、吉他、气象球、纸飞机、地球仪，还有桌上那张手稿"), 900);
    }, 1500);

    anim.push(() => {});
    const t0 = performance.now();
    (function loop() {
      const t = (performance.now() - t0) / 1000;
      const S = window.__site;
      if (S && S.mode === "space") for (let i = 0; i < anim.length; i++) { try { anim[i](t); } catch (e) {} }
      requestAnimationFrame(loop);
    })();

    installed = true;
    console.log("[site6] 自动导览 / 猫的反应 / 热区成就 已就绪（热区 " + R.interact.length + " 件）");
  }

  window.__site6 = { install, get installed() { return installed; } };
})();

/* 测试探针用 */
window.__room={openPanel,toggleDay,toggleLamp,toggleMusic,interact,applyDayNight,get cam(){return cam;},get camera(){return camera;},get sceneRef(){return scene;},
  Audio8,tween,easeOut,easeIO,lerp,V3,flyTo,toast,
  get room(){return room;},
  get scene(){try{let o=interact[0].objects[0];while(o.parent)o=o.parent;return o;}catch(e){return null;}}};

})();
